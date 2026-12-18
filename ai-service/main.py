from contextlib import asynccontextmanager
from typing import List, Optional, Dict, Any
import csv
import difflib
import hashlib
import json
import logging
import os
import re
from urllib.parse import quote_plus
import urllib.request
from collections import Counter

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import psycopg2
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("placementiq-ai")

EMBEDDING_DIM = 384
RAW_DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:password@localhost:5432/placementiq",
)
# Normalize SQLAlchemy-style URLs (postgresql+psycopg2://) for psycopg2.connect
PG_DSN = RAW_DATABASE_URL.replace("postgresql+psycopg2://", "postgresql://")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
CORE_SERVICE_URL = os.getenv("CORE_SERVICE_URL", "http://localhost:8080/api")


class QuestionSubmit(BaseModel):
    question_id: int
    experience_id: Optional[int] = None
    content: str
    company: str
    role: str
    category: Optional[str] = None
    topics: Optional[str] = None


class ChatQuery(BaseModel):
    query: str
    company_filter: Optional[str] = None
    role_filter: Optional[str] = None
    category_filter: Optional[str] = None
    previous_company: Optional[str] = None
    pending_query: Optional[str] = None


CSV_DATASET_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "askedbefore_cs_interview_questions.csv")
)
COMPANY_COLUMNS = [
    "TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Capgemini",
    "HCLTech", "Deloitte", "ZS Associates", "ION Group", "Oracle",
    "Adobe", "Blinkit", "Google", "Microsoft", "Amazon", "Meta", "Apple", "Netflix",
]

# In-memory vector store fallback when PostgreSQL/pgvector is not running
IN_MEMORY_VECTOR_STORE: List[Dict[str, Any]] = []
PGVECTOR_ENABLED = False


def _l2_normalize(vec: np.ndarray) -> List[float]:
    norm = float(np.linalg.norm(vec))
    if norm == 0.0:
        return vec.tolist()
    return (vec / norm).tolist()


STOPWORDS = {
    "what", "how", "why", "when", "where", "which", "who", "does", "did", "are", "the",
    "and", "for", "with", "from", "that", "this", "into", "about", "your", "you", "can",
    "interview", "interviews", "question", "questions", "round", "rounds", "focus",
    "topics", "summary", "aggregated", "reported", "candidates", "programming", "fundamentals",
    "technical", "software", "engineer", "sde", "core", "frequent", "occasional",
}


def _local_hash_embedding(text: str, dim: int = EMBEDDING_DIM) -> List[float]:
    """
    Deterministic 384-d unit-normalized feature-hashed embedding combining filtered
    technical tokens, bigrams, and character 3-grams for accurate local cosine similarity.
    """
    vec = np.zeros(dim, dtype=np.float32)
    cleaned = re.sub(r"[^a-z0-9\s]+", " ", text.lower()).strip()
    raw_tokens = cleaned.split()
    tokens = [t for t in raw_tokens if len(t) > 1 and t not in STOPWORDS] or raw_tokens
    if not tokens:
        vec[0] = 1.0
        return vec.tolist()

    for idx, tok in enumerate(tokens):
        h = int(hashlib.blake2b(tok.encode("utf-8"), digest_size=8).hexdigest(), 16)
        vec[h % dim] += 3.0
        if idx + 1 < len(tokens):
            bigram = f"{tok}_{tokens[idx + 1]}"
            bh = int(hashlib.blake2b(bigram.encode("utf-8"), digest_size=8).hexdigest(), 16)
            vec[bh % dim] += 2.5
        if len(tok) >= 3:
            for i in range(len(tok) - 2):
                gram = tok[i : i + 3]
                gh = int(hashlib.blake2b(gram.encode("utf-8"), digest_size=8).hexdigest(), 16)
                vec[gh % dim] += 0.4

    return _l2_normalize(vec)


def generate_embedding(text: str) -> tuple[List[float], str]:
    """
    Generate a 384-d unit vector using Gemini, OpenAI, or local feature hashing.
    Returns (embedding_vector, provider_name).
    """
    if GEMINI_API_KEY:
        try:
            import google.generativeai as genai

            genai.configure(api_key=GEMINI_API_KEY)
            res = genai.embed_content(
                model="models/text-embedding-004",
                content=text,
                output_dimensionality=EMBEDDING_DIM,
            )
            arr = np.array(res["embedding"][:EMBEDDING_DIM], dtype=np.float32)
            return _l2_normalize(arr), "gemini-text-embedding-004"
        except Exception as exc:
            logger.warning("Gemini embedding failed, falling back: %s", exc)

    if OPENAI_API_KEY:
        try:
            from langchain_openai import OpenAIEmbeddings

            embedder = OpenAIEmbeddings(
                model="text-embedding-3-small",
                api_key=OPENAI_API_KEY,
                dimensions=EMBEDDING_DIM,
            )
            arr = np.array(embedder.embed_query(text)[:EMBEDDING_DIM], dtype=np.float32)
            return _l2_normalize(arr), "openai-text-embedding-3-small"
        except Exception as exc:
            logger.warning("OpenAI embedding failed, falling back: %s", exc)

    return _local_hash_embedding(text, EMBEDDING_DIM), "local-384d-hash"


def _vector_literal(vec: List[float]) -> str:
    return "[" + ",".join(f"{x:.6f}" for x in vec) + "]"


def _get_pg_conn():
    return psycopg2.connect(PG_DSN, connect_timeout=3)


def _derive_tags(company: str, role: str, category: Optional[str], topics: Optional[str]) -> List[str]:
    tags: List[str] = []
    if category:
        tags.append(category)
    if topics:
        for part in topics.split(","):
            t = part.strip()
            if t and t not in tags:
                tags.append(t)
    if not tags:
        tags = [role, company]
    return tags[:5]


def init_vector_store() -> None:
    global PGVECTOR_ENABLED
    try:
        with _get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
                cur.execute(
                    f"""
                    CREATE TABLE IF NOT EXISTS question_embeddings (
                        id SERIAL PRIMARY KEY,
                        question_id BIGINT UNIQUE NOT NULL,
                        experience_id BIGINT,
                        company TEXT NOT NULL,
                        role TEXT NOT NULL,
                        category TEXT,
                        topics TEXT,
                        content TEXT NOT NULL,
                        tags TEXT[] DEFAULT ARRAY[]::TEXT[],
                        embedding vector({EMBEDDING_DIM}) NOT NULL,
                        created_at TIMESTAMP DEFAULT NOW()
                    );
                    """
                )
                cur.execute(
                    """
                    CREATE INDEX IF NOT EXISTS idx_question_embeddings_hnsw
                    ON question_embeddings USING hnsw (embedding vector_cosine_ops);
                    """
                )
            conn.commit()
        PGVECTOR_ENABLED = True
        logger.info("Connected to PostgreSQL + pgvector successfully (synced exclusively from core-service DB).")
    except Exception as exc:
        PGVECTOR_ENABLED = False
        logger.warning("PostgreSQL/pgvector unavailable (%s). Using in-memory numpy vector store.", exc)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_vector_store()
    yield


app = FastAPI(
    title="PlacementIQ AI Service Engine",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health_check():
    llm_provider = (
        "gemini" if GEMINI_API_KEY else ("openai" if OPENAI_API_KEY else "extractive-rag")
    )
    return {
        "status": "healthy",
        "service": "PlacementIQ AI Engine",
        "vector_backend": "pgvector (PostgreSQL)" if PGVECTOR_ENABLED else "in-memory numpy fallback",
        "embedding_dim": EMBEDDING_DIM,
        "llm_provider": llm_provider,
    }


def _upsert_vector_record(payload: QuestionSubmit) -> tuple[str, str]:
    doc_text = f"{payload.content} {payload.topics or ''} {payload.category or ''}"
    vec, provider = generate_embedding(doc_text)
    tags = _derive_tags(payload.company, payload.role, payload.category, payload.topics)

    if PGVECTOR_ENABLED:
        with _get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO question_embeddings
                        (question_id, experience_id, company, role, category, topics, content, tags, embedding)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s::vector)
                    ON CONFLICT (question_id) DO UPDATE SET
                        experience_id = EXCLUDED.experience_id,
                        company = EXCLUDED.company,
                        role = EXCLUDED.role,
                        category = EXCLUDED.category,
                        topics = EXCLUDED.topics,
                        content = EXCLUDED.content,
                        tags = EXCLUDED.tags,
                        embedding = EXCLUDED.embedding;
                    """,
                    (
                        payload.question_id,
                        payload.experience_id,
                        payload.company,
                        payload.role,
                        payload.category,
                        payload.topics,
                        payload.content,
                        tags,
                        _vector_literal(vec),
                    ),
                )
            conn.commit()
    else:
        entry = {
            "question_id": payload.question_id,
            "experience_id": payload.experience_id,
            "company": payload.company,
            "role": payload.role,
            "category": payload.category,
            "topics": payload.topics,
            "content": payload.content,
            "tags": tags,
            "embedding": np.array(vec, dtype=np.float32),
        }
        existing_idx = next(
            (i for i, item in enumerate(IN_MEMORY_VECTOR_STORE) if item["question_id"] == payload.question_id),
            None,
        )
        if existing_idx is not None:
            IN_MEMORY_VECTOR_STORE[existing_idx] = entry
        else:
            IN_MEMORY_VECTOR_STORE.append(entry)

    return provider, ("pgvector" if PGVECTOR_ENABLED else "in-memory")


SYNCED_DB_SIGNATURES: Dict[int, str] = {}
EXPERIENCE_CACHE: List[Dict[str, Any]] = []


def sync_from_core_service() -> int:
    """
    Pull all user-submitted experiences from core-service, refresh EXPERIENCE_CACHE
    for structured queries (CTC/package/company filtering), and index any new or
    updated questions into the vector store.
    """
    synced = 0
    try:
        req = urllib.request.Request(f"{CORE_SERVICE_URL}/experiences", method="GET")
        with urllib.request.urlopen(req, timeout=2.0) as resp:
            experiences = json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        logger.debug("Core-service sync skipped (%s)", exc)
        return 0

    EXPERIENCE_CACHE.clear()
    EXPERIENCE_CACHE.extend(experiences)

    active_ids = set()
    for exp in experiences:
        exp_id = exp.get("id")
        company = exp.get("company") or "Unknown"
        role = exp.get("role") or "Software Engineer"
        summary = exp.get("overallSummary") or ""
        status_label = "Verified" if (exp.get("verified") or str(exp.get("status", "")).upper() == "VERIFIED") else "Community Submission"
        questions = exp.get("questions") or []
        if questions:
            for q in questions:
                raw_id = q.get("id") or exp_id or 0
                namespaced_id = 10_000_000 + int(raw_id)
                active_ids.add(namespaced_id)
                round_name = q.get("roundName") or ""
                q_text = q.get("questionText") or ""
                topics = q.get("topics") or ""
                content = f"{round_name}: {q_text}".strip(": ")
                if summary:
                    content = f"{content} | Summary: {summary}"
                sig = f"{company}|{role}|{status_label}|{content}"
                if SYNCED_DB_SIGNATURES.get(namespaced_id) == sig:
                    continue
                _upsert_vector_record(
                    QuestionSubmit(
                        question_id=namespaced_id,
                        experience_id=int(exp_id) if exp_id is not None else None,
                        content=content,
                        company=company,
                        role=role,
                        category=q.get("category") or status_label,
                        topics=topics,
                    )
                )
                SYNCED_DB_SIGNATURES[namespaced_id] = sig
                synced += 1
        elif summary:
            namespaced_id = 10_000_000 + int(exp_id or 0)
            active_ids.add(namespaced_id)
            sig = f"{company}|{role}|{status_label}|{summary}"
            if SYNCED_DB_SIGNATURES.get(namespaced_id) == sig:
                continue
            _upsert_vector_record(
                QuestionSubmit(
                    question_id=namespaced_id,
                    experience_id=int(exp_id) if exp_id is not None else None,
                    content=summary,
                    company=company,
                    role=role,
                    category=exp.get("interviewType") or status_label,
                    topics=exp.get("interviewType"),
                )
            )
            SYNCED_DB_SIGNATURES[namespaced_id] = sig
            synced += 1

    # Remove any vectors that no longer exist in core-service DB
    stale_ids = [qid for qid in list(SYNCED_DB_SIGNATURES.keys()) if qid not in active_ids]
    if stale_ids or (not active_ids and (IN_MEMORY_VECTOR_STORE or PGVECTOR_ENABLED)):
        for qid in stale_ids:
            SYNCED_DB_SIGNATURES.pop(qid, None)
        if PGVECTOR_ENABLED:
            try:
                with _get_pg_conn() as conn:
                    with conn.cursor() as cur:
                        if active_ids:
                            cur.execute(
                                "DELETE FROM question_embeddings WHERE question_id >= 10000000 AND NOT (question_id = ANY(%s));",
                                (list(active_ids),),
                            )
                        else:
                            cur.execute("DELETE FROM question_embeddings;")
                    conn.commit()
            except Exception as exc:
                logger.warning("Failed to prune stale pgvector rows: %s", exc)
        else:
            if active_ids:
                IN_MEMORY_VECTOR_STORE[:] = [
                    item for item in IN_MEMORY_VECTOR_STORE
                    if item["question_id"] in active_ids
                ]
            else:
                IN_MEMORY_VECTOR_STORE.clear()
    return synced


@app.post("/embed")
def embed_question(payload: QuestionSubmit):
    """
    Generate a 384-d embedding for a verified interview question and upsert into pgvector.
    """
    try:
        provider, storage = _upsert_vector_record(payload)
    except Exception as exc:
        logger.error("Vector upsert failed: %s", exc)
        raise HTTPException(status_code=500, detail="Failed to store vector embedding")

    return {
        "status": "success",
        "question_id": payload.question_id,
        "company": payload.company,
        "role": payload.role,
        "vector_dim": EMBEDDING_DIM,
        "embedding_provider": provider,
        "storage": storage,
        "message": f"Indexed vector embedding for {payload.company} - {payload.role}",
    }


@app.post("/embed-batch")
def embed_batch(items: List[QuestionSubmit]):
    """
    Bulk-index multiple interview questions into the vector store in one request.
    """
    indexed = 0
    storage = "pgvector" if PGVECTOR_ENABLED else "in-memory"
    for item in items:
        try:
            _, storage = _upsert_vector_record(item)
            indexed += 1
        except Exception as exc:
            logger.warning("Failed batch item %s: %s", item.question_id, exc)
    return {"status": "success", "indexed_count": indexed, "storage": storage}


@app.post("/sync")
def trigger_sync():
    count = sync_from_core_service()
    return {"status": "success", "synced_records": count}


def _cosine_to_display_pct(cosine_sim: float) -> float:
    # Map cosine similarity [-1, 1] cleanly into [50.0, 99.5] for UI match badges
    clamped = max(0.0, min(1.0, cosine_sim))
    return round(55.0 + clamped * 44.5, 1)


def _search_vectors(payload: ChatQuery, limit: int = 10) -> Dict[str, Any]:
    """
    Cosine similarity vector search across verified interview experiences.
    """
    query = payload.query.strip()
    query_vec, provider = generate_embedding(query or "software engineering interview")
    results: List[Dict[str, Any]] = []

    if PGVECTOR_ENABLED:
        vec_str = _vector_literal(query_vec)
        conditions = []
        params: List[Any] = [vec_str]

        if payload.company_filter and payload.company_filter.lower() != "all":
            conditions.append("LOWER(company) LIKE %s")
            params.append(f"%{payload.company_filter.lower()}%")
        if payload.role_filter and payload.role_filter.lower() != "all":
            conditions.append("LOWER(role) LIKE %s")
            params.append(f"%{payload.role_filter.lower()}%")
        if payload.category_filter and payload.category_filter.lower() != "all":
            conditions.append("LOWER(COALESCE(category, '')) LIKE %s")
            params.append(f"%{payload.category_filter.lower()}%")

        where_clause = ("WHERE " + " AND ".join(conditions)) if conditions else ""
        params.append(vec_str)
        params.append(limit)

        sql = f"""
            SELECT question_id, company, role, content, tags,
                   1 - (embedding <=> %s::vector) AS cosine_sim
            FROM question_embeddings
            {where_clause}
            ORDER BY embedding <=> %s::vector
            LIMIT %s;
        """
        with _get_pg_conn() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql, params)
                rows = cur.fetchall()

        for row in rows:
            score = _cosine_to_display_pct(float(row["cosine_sim"] or 0.0))
            results.append(
                {
                    "id": row["question_id"],
                    "company": row["company"],
                    "role": row["role"],
                    "similarity": f"{score}%",
                    "similarity_score": score,
                    "snippet": row["content"],
                    "tags": row["tags"] or [],
                }
            )
    else:
        q_arr = np.array(query_vec, dtype=np.float32)
        for item in IN_MEMORY_VECTOR_STORE:
            if payload.company_filter and payload.company_filter.lower() != "all":
                if payload.company_filter.lower() not in item["company"].lower():
                    continue
            if payload.role_filter and payload.role_filter.lower() != "all":
                if payload.role_filter.lower() not in item["role"].lower():
                    continue
            if payload.category_filter and payload.category_filter.lower() != "all":
                if payload.category_filter.lower() not in (item.get("category") or "").lower():
                    continue

            cosine_sim = float(np.dot(q_arr, item["embedding"]))
            # Hybrid boost for exact query technical terms appearing in the question text
            q_terms = [t for t in re.sub(r"[^a-z0-9\s]+", " ", query.lower()).split() if len(t) > 2 and t not in STOPWORDS]
            content_lower = item["content"].lower()
            term_hits = sum(1 for t in q_terms if t in content_lower)
            term_boost = (term_hits / max(1, len(q_terms))) * 0.35 if q_terms else 0.0
            score = _cosine_to_display_pct(min(1.0, cosine_sim + term_boost))
            results.append(
                {
                    "id": item["question_id"],
                    "company": item["company"],
                    "role": item["role"],
                    "similarity": f"{score}%",
                    "similarity_score": score,
                    "snippet": item["content"],
                    "tags": item.get("tags") or [],
                }
            )
        results.sort(key=lambda x: x["similarity_score"], reverse=True)
        results = results[:limit]

    return {
        "query": query,
        "total_matches": len(results),
        "vector_backend": "pgvector" if PGVECTOR_ENABLED else "in-memory",
        "embedding_provider": provider,
        "results": results,
    }


@app.post("/search")
def semantic_search(payload: ChatQuery):
    sync_from_core_service()
    return _search_vectors(payload, limit=10)


def _answer_package_query(query: str, company_filter: Optional[str]) -> Optional[tuple[str, List[str]]]:
    q_lower = query.lower()
    is_package_q = any(k in q_lower for k in ["lpa", "lakh", "lakhs", "package", "salary", "ctc", "pay", "compensation", "highest", "lowest", "average"])
    if not is_package_q:
        return None

    records = [
        e for e in EXPERIENCE_CACHE
        if e.get("ctcLpa") is not None and (not company_filter or company_filter.lower() in (e.get("company") or "").lower())
    ]
    if not EXPERIENCE_CACHE:
        return ("No interview experiences have been recorded yet, so package data is not available yet.", [])
    if not records:
        label = f" for {company_filter}" if company_filter else ""
        return (f"No package (LPA) details are recorded{label} yet.", [])

    above_match = re.search(r"(?:above|more than|greater than|over|>=|>|at least)\s*(\d+(?:\.\d+)?)", q_lower)
    below_match = re.search(r"(?:below|less than|under|<=|<|at most)\s*(\d+(?:\.\d+)?)", q_lower)

    if above_match:
        threshold = float(above_match.group(1))
        matched = sorted([e for e in records if float(e["ctcLpa"]) >= threshold], key=lambda x: float(x["ctcLpa"]), reverse=True)
        if not matched:
            return (
                f"No companies with a package of ₹{threshold:g} LPA or above are recorded yet.\n\n"
                "Currently recorded packages:\n• " + "\n• ".join(f"{e.get('company')} ({e.get('role')}) — ₹{e.get('ctcLpa')} LPA" for e in records[:6]),
                list(dict.fromkeys(f"{e.get('company')} ({e.get('role')})" for e in records)),
            )
        lines = [f"• {e.get('company')} — {e.get('role')} ({e.get('interviewType') or 'Interview'}): ₹{e.get('ctcLpa')} LPA" for e in matched]
        return (
            f"Companies offering ₹{threshold:g} LPA or above ({len(matched)} recorded):\n" + "\n".join(lines),
            list(dict.fromkeys(f"{e.get('company')} ({e.get('role')})" for e in matched)),
        )

    if below_match:
        threshold = float(below_match.group(1))
        matched = sorted([e for e in records if float(e["ctcLpa"]) <= threshold], key=lambda x: float(x["ctcLpa"]))
        if not matched:
            return (f"No companies with a package of ₹{threshold:g} LPA or below are recorded yet.", [])
        lines = [f"• {e.get('company')} — {e.get('role')}: ₹{e.get('ctcLpa')} LPA" for e in matched]
        return (
            f"Companies offering ₹{threshold:g} LPA or below ({len(matched)} recorded):\n" + "\n".join(lines),
            list(dict.fromkeys(f"{e.get('company')} ({e.get('role')})" for e in matched)),
        )

    if "average" in q_lower or "avg" in q_lower:
        avg_val = sum(float(e["ctcLpa"]) for e in records) / len(records)
        return (
            f"Average recorded package across {len(records)} experience(s): ₹{avg_val:.1f} LPA.",
            list(dict.fromkeys(f"{e.get('company')} ({e.get('role')})" for e in records)),
        )

    sorted_recs = sorted(records, key=lambda x: float(x["ctcLpa"]), reverse=("lowest" not in q_lower))
    lines = [f"• {e.get('company')} — {e.get('role')}: ₹{e.get('ctcLpa')} LPA" for e in sorted_recs[:10]]
    return (
        f"Recorded compensation packages ({len(sorted_recs)} experience(s)):\n" + "\n".join(lines),
        list(dict.fromkeys(f"{e.get('company')} ({e.get('role')})" for e in sorted_recs[:10])),
    )


def _answer_company_list_query(query: str) -> Optional[tuple[str, List[str], List[Dict[str, Any]]]]:
    q_lower = query.lower()
    if "(across " in q_lower:
        return None
    is_list_q = (
        any(p in q_lower for p in [
            "which companies", "what companies", "list companies", "list of companies",
            "list all companies", "name companies", "companies available", "available companies",
            "how many experiences", "how many companies",
        ])
        or ("companies" in q_lower and any(w in q_lower for w in ["list", "available", "all", "present", "have"]))
    )
    if not is_list_q:
        return None
    if not EXPERIENCE_CACHE:
        return ("No interview experiences have been recorded yet.", [], [])
    by_company = Counter((e.get("company") or "Unknown") for e in EXPERIENCE_CACHE)
    lines = [
        f"• {comp}: {cnt} interview experience{'s' if cnt != 1 else ''} available"
        for comp, cnt in by_company.most_common()
    ]
    refs = [
        {
            "id": e.get("id"),
            "company": e.get("company"),
            "role": e.get("role"),
            "interviewType": e.get("interviewType"),
            "ctcLpa": e.get("ctcLpa"),
            "verified": bool(e.get("verified") or str(e.get("status", "")).upper() == "VERIFIED"),
            "overallSummary": e.get("overallSummary"),
            "questions": e.get("questions") or [],
            "count": by_company[e.get("company") or "Unknown"],
        }
        for e in EXPERIENCE_CACHE
    ]
    return (
        f"Available companies ({len(by_company)}):\n" + "\n".join(lines),
        list(dict.fromkeys(f"{e.get('company')} ({e.get('role')})" for e in EXPERIENCE_CACHE)),
        refs,
    )


def _detect_role_from_query(query: str, company_filter: Optional[str] = None) -> Optional[str]:
    q_lower = query.lower()
    known_roles = list({
        e.get("role") for e in EXPERIENCE_CACHE
        if e.get("role") and (not company_filter or company_filter.lower() in (e.get("company") or "").lower())
    })
    known_roles.sort(key=len, reverse=True)
    for role in known_roles:
        if role.lower() in q_lower:
            return role
    return None


CURATED_RESOURCE_CATALOG: List[Dict[str, Any]] = [
    {
        "keywords": ["tree", "diameter", "binary tree", "lca"],
        "topic": "Trees & Binary Tree Diameter",
        "title": "LeetCode: Diameter of Binary Tree + Tree Patterns",
        "url": "https://leetcode.com/problems/diameter-of-binary-tree/",
    },
    {
        "keywords": ["bfs", "dfs", "graph", "shortest path", "rotting oranges", "topological"],
        "topic": "Graphs (BFS / DFS / Shortest Path)",
        "title": "GeeksforGeeks: Graph Traversal & Shortest Path Algorithms",
        "url": "https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/",
    },
    {
        "keywords": ["jwt", "rest", "api", "security"],
        "topic": "REST API Security & JWT",
        "title": "JWT.io: Introduction to JSON Web Tokens",
        "url": "https://jwt.io/introduction",
    },
    {
        "keywords": ["scalability", "system design", "caching", "rate limit", "lru"],
        "topic": "System Scalability & Design",
        "title": "GitHub: System Design Primer",
        "url": "https://github.com/donnemartin/system-design-primer",
    },
    {
        "keywords": ["sql", "index", "indexing", "join", "group by", "window", "rank"],
        "topic": "SQL Queries & Indexing",
        "title": "Use The Index, Luke: Guide to Database Performance",
        "url": "https://use-the-index-luke.com/",
    },
    {
        "keywords": ["acid", "normalization", "3nf", "dbms", "isolation"],
        "topic": "DBMS (ACID & Normalization)",
        "title": "GeeksforGeeks: ACID Properties & Normalization in DBMS",
        "url": "https://www.geeksforgeeks.org/acid-properties-in-dbms/",
    },
    {
        "keywords": ["dp", "dynamic programming", "coin", "edit distance", "knapsack", "subarray"],
        "topic": "Dynamic Programming & Subarrays",
        "title": "LeetCode: Dynamic Programming Study Plan",
        "url": "https://leetcode.com/studyplan/dynamic-programming/",
    },
    {
        "keywords": ["sliding window", "string", "palindrome", "fibonacci", "array", "stack", "deque"],
        "topic": "Arrays, Strings & Sliding Window",
        "title": "NeetCode: Core DSA Patterns (Arrays, Sliding Window, Stack)",
        "url": "https://neetcode.io/practice",
    },
    {
        "keywords": ["java", "constructor", "overloading", "exception", "collection", "arraylist", "linkedlist", "oop"],
        "topic": "Core Java & Collections",
        "title": "GeeksforGeeks: Java OOPs, Exceptions & Collections Framework",
        "url": "https://www.geeksforgeeks.org/collections-in-java-2/",
    },
    {
        "keywords": ["react", "props", "component", "dom"],
        "topic": "React Fundamentals (Props, Components, DOM)",
        "title": "React Official Docs: Describing the UI",
        "url": "https://react.dev/learn/describing-the-ui",
    },
    {
        "keywords": ["os", "deadlock", "virtual memory", "mutex", "semaphore", "thread", "process"],
        "topic": "Operating Systems & Concurrency",
        "title": "OSTEP: Operating Systems Three Easy Pieces",
        "url": "https://pages.cs.wisc.edu/~remzi/OSTEP/",
    },
    {
        "keywords": ["leadership principles", "bar raiser", "behavioral", "star", "ownership", "customer obsession"],
        "topic": "Behavioral & Leadership Principles (STAR)",
        "title": "Amazon Leadership Principles & STAR Method Guide",
        "url": "https://www.amazon.jobs/content/en/our-workplace/leadership-principles",
    },
    {
        "keywords": ["parking lot", "lld", "low-level design", "oop", "design pattern"],
        "topic": "Low-Level Design (LLD) & OOP",
        "title": "GitHub: Awesome Low-Level Design",
        "url": "https://github.com/ashishps1/awesome-low-level-design",
    },
]


GENERIC_NOISE_WORDS = STOPWORDS | {
    "round", "summary", "technical", "coding", "design", "behavioral", "asked", "ask",
    "explain", "implement", "write", "find", "using", "based", "problem", "problems",
    "system", "data", "easy", "medium", "hard", "campus", "off", "on", "experience",
    "experiences", "candidate", "candidates", "interviewers", "mostly", "about",
    "difference", "between", "example", "examples", "usage", "types", "different",
}


def _extract_dynamic_topics(text: str, max_topics: int = 4) -> List[str]:
    """
    Extract meaningful technical concepts dynamically from any new user-submitted
    experience text, even for topics never seen before.
    """
    tokens = re.findall(r"[A-Za-z0-9+#._/-]{2,}", text)
    seen = set()
    extracted: List[str] = []
    for raw in tokens:
        clean = raw.strip(".,:;()[]{}\"'")
        low = clean.lower()
        if len(clean) < 2 or low in GENERIC_NOISE_WORDS or low.isdigit():
            continue
        if low not in seen:
            seen.add(low)
            extracted.append(clean)
        if len(extracted) >= max_topics:
            break
    return extracted


def _curate_study_resources(reported_items: List[str], tags: List[str]) -> List[Dict[str, str]]:
    """
    Analyze the exact questions/topics from the matched experiences and return
    curated online study resources, plus dynamic topic-specific study links for
    any new/unseen topics submitted by users.
    """
    combined = (" ".join(reported_items) + " " + " ".join(tags)).lower()
    selected: List[Dict[str, str]] = []
    seen_urls = set()
    covered_keywords = set()

    for res in CURATED_RESOURCE_CATALOG:
        if any(kw in combined for kw in res["keywords"]):
            covered_keywords.update(res["keywords"])
            if res["url"] not in seen_urls:
                seen_urls.add(res["url"])
                selected.append({
                    "topic": res["topic"],
                    "title": res["title"],
                    "url": res["url"],
                })

    # Dynamically generate study links for any new/unseen topics not in the static catalog
    dynamic_candidates = [t.strip() for t in tags if t and len(t.strip()) > 1]
    if not dynamic_candidates:
        dynamic_candidates = _extract_dynamic_topics(" ".join(reported_items), max_topics=4)
    else:
        dynamic_candidates.extend(_extract_dynamic_topics(" ".join(reported_items), max_topics=3))

    for topic in dynamic_candidates:
        if len(selected) >= 6:
            break
        t_low = topic.lower()
        if t_low in GENERIC_NOISE_WORDS or any(kw in t_low or t_low in kw for kw in covered_keywords):
            continue
        covered_keywords.add(t_low)
        q = quote_plus(f"{topic} interview concepts tutorial")
        url = f"https://www.google.com/search?q={q}"
        if url not in seen_urls:
            seen_urls.add(url)
            selected.append({
                "topic": topic,
                "title": f"Study Guide & Practice: {topic}",
                "url": url,
            })

    return selected[:6]


def _topic_prep_hint(text: str) -> str:
    t = text.lower()
    hints = []
    if any(k in t for k in ["communication", "versant", "aptitude", "gamified", "cognitive", "group discussion"]):
        hints.append("Practice timed quantitative aptitude (Profit & Loss, Time & Work), cognitive puzzles, and clear spoken English.")
    if any(k in t for k in ["leadership principles", "bar raiser", "behavioral", "hr ", "disagree", "ownership", "customer obsession", "relocation"]):
        hints.append("Prepare 3–4 STAR-method stories (Situation, Task, Action, Result) showing Ownership, Dive Deep, and resolving disagreements.")
    if any(k in t for k in ["lru", "parking lot", "lld", "rate limit", "scalability", "design"]):
        hints.append("For LRU Cache use Doubly Linked List + HashMap (O(1) get/put); for LLD/System Design clarify requirements, classes/APIs, and caching.")
    if any(k in t for k in ["tree", "diameter", "bfs", "dfs", "graph", "shortest path", "topological", "rotting oranges", "word ladder", "bottom view"]):
        hints.append("Master multi-source BFS (O(R·C)), Kahn's Topological Sort (in-degree queue), and DFS/BFS tree traversals (O(N)) with edge-case checks.")
    if any(k in t for k in ["stack", "daily temperatures", "sliding window", "deque", "string", "substring", "palindrome", "frequency", "non-repeating"]):
        hints.append("Use monotonic stack/deque or two-pointer sliding window + frequency map for O(N) single-pass solutions.")
    if any(k in t for k in ["jwt", "rest", "api", "security"]):
        hints.append("Cover stateless JWT auth (header.payload.signature, expiry/refresh), rate limiting, and secure endpoints.")
    if any(k in t for k in ["sql", "index", "join", "group by", "acid", "normalization", "dbms", "window", "rank"]):
        hints.append("Practice INNER/LEFT JOINs, GROUP BY, RANK()/ROW_NUMBER(), B-Tree indexes, 1NF–3NF, and ACID isolation levels.")
    if any(k in t for k in ["dp", "dynamic programming", "coin", "knapsack", "subarray", "edit distance", "backtracking", "n-queens"]):
        hints.append("Define state & recurrence relation clearly, optimize space with 1D array, or use prefix-sum + HashMap for O(N) subarrays.")
    if any(k in t for k in ["java", "oop", "collection", "react", "spring", "exception", "constructor"]):
        hints.append("Give concrete code examples, compare ArrayList O(1) get vs LinkedList O(1) insert, and explain OOP pillars & React lifecycle.")
    if any(k in t for k in ["os", "deadlock", "virtual memory", "mutex", "semaphore", "thread", "process"]):
        hints.append("Review Process vs Thread, deadlock conditions, virtual memory paging, and mutex vs semaphore synchronization.")
    if hints:
        return " ".join(hints)

    # Dynamic fallback for any unseen topic submitted by users
    key_topics = _extract_dynamic_topics(text, max_topics=4)
    if key_topics:
        topic_str = ", ".join(key_topics)
        return (
            f"Break down the core mechanics of {topic_str} — be ready to explain how it works under the hood, "
            "common bottlenecks or trade-offs, and a real-world or project example."
        )
    return "Walk through brute-force first, optimize time/space complexity, and test edge cases."


def _is_prep_intent(query: str) -> bool:
    q_lower = query.lower()
    if any(w in q_lower for w in [
        "prepare", "prep", "study", "roadmap", "crack", "guide",
        "practice for", "help me for", "how to clear", "tips for", "coach",
    ]):
        return True
    words = re.sub(r"[^a-z\s]+", " ", q_lower).split()
    for w in words:
        if len(w) >= 4 and difflib.get_close_matches(w, ["prepare", "preparation", "practice", "roadmap"], n=1, cutoff=0.72):
            return True
    return False


def _answer_prep_query(
    query: str,
    matches: List[Dict[str, Any]],
    company_filter: Optional[str],
    role_filter: Optional[str],
) -> Optional[tuple[str, List[str], List[Dict[str, str]]]]:
    q_lower = query.lower()
    if not _is_prep_intent(query) or not matches:
        return None

    if company_filter and role_filter:
        if company_filter.lower() in role_filter.lower():
            target_name = role_filter
        else:
            target_name = f"{company_filter} — {role_filter}"
    else:
        target_name = company_filter or role_filter or ("All Companies" if "(across " in q_lower or "all companies" in q_lower else "All Recorded Experiences")
    # Collect all unique questions & summary points from the matched experiences
    reported_items: List[str] = []
    seen_lines = set()
    all_tags: List[str] = []

    for m in matches:
        for tag in m.get("tags") or []:
            if tag not in all_tags:
                all_tags.append(tag)
        for ln in re.split(r"[\n|]+", m["snippet"]):
            clean = ln.strip()
            if clean and clean.lower() not in seen_lines:
                seen_lines.add(clean.lower())
                reported_items.append(clean)

    # Filter reported items to the requested sub-topic if the user asked about a specific focus (e.g. behavioral/HR, coding, system design)
    focus_keywords = {
        "behavioral": ["behavioral", "behavioural", "hr", "bar raiser", "leadership", "star", "relocation", "teamwork", "googleyness"],
        "hr": ["behavioral", "behavioural", "hr", "relocation", "teamwork", "why ", "strength", "weakness"],
        "system design": ["system design", "scalability", "caching", "rate limit", "lld", "parking lot", "architecture"],
        "coding": ["coding", "dsa", "array", "string", "tree", "graph", "dp", "dynamic programming", "stack", "sliding window"],
        "sql": ["sql", "dbms", "acid", "normalization", "join", "index"],
    }
    matched_focus_kws: List[str] = []
    for fk, kws in focus_keywords.items():
        if fk in q_lower:
            matched_focus_kws.extend(kws)
    if matched_focus_kws:
        focused = [it for it in reported_items if any(kw in it.lower() for kw in matched_focus_kws)]
        if focused:
            reported_items = focused
    related_query = ChatQuery(query=" ".join(all_tags[:5]) or query, company_filter=None, role_filter=None)
    broader = _search_vectors(related_query, limit=12)["results"]
    related_items: List[str] = []
    for b in broader:
        if company_filter and company_filter.lower() in b["company"].lower() and (
            not role_filter or role_filter.lower() in b["role"].lower()
        ):
            continue
        first_line = b["snippet"].split("\n")[0].split("|")[0].strip()
        entry = f"• [{b['company']} · {b['role']}] {first_line}"
        if entry not in related_items:
            related_items.append(entry)
        if len(related_items) >= 4:
            break

    prep_sections = []
    for item in reported_items[:6]:
        hint = _topic_prep_hint(item)
        prep_sections.append(f"• **{item}**\n  ↳ **How to prepare:** {hint}")

    related_block = (
        "\n\n### 2. Related Practice Questions (Similar Topics)\n" + "\n".join(related_items)
        if related_items
        else ""
    )

    study_resources = _curate_study_resources(reported_items, all_tags)
    resources_block = (
        "\n\n### 3. Targeted Online Study Resources\n"
        + "\n".join(f"• **{r['topic']}:** {r['title']} — {r['url']}" for r in study_resources)
        if study_resources
        else ""
    )

    checklist_num = "4" if (related_block and resources_block) else ("3" if (related_block or resources_block) else "2")
    answer = (
        f"## Preparation Guide for {target_name}\n"
        f"Based on {len(matches)} recorded candidate experience(s).\n\n"
        f"### 1. Questions & Topics Reported\n"
        + "\n".join(prep_sections)
        + related_block
        + resources_block
        + f"\n\n### {checklist_num}. Readiness Checklist\n"
        "• Dry-run each coding problem on edge cases (empty/null, single node, cycles) and state O(V+E) / O(N) complexity.\n"
        "• Be ready to defend your project architecture, database schema/indexing, and API security choices."
    )
    return answer, all_tags, study_resources


def _extract_relevant_lines(snippet: str, query: str, company_filter: Optional[str] = None) -> str:
    company_tokens = set(re.sub(r"[^a-z0-9\s]+", " ", (company_filter or "").lower()).split())
    overview_words = STOPWORDS | company_tokens | {
        "asked", "ask", "all", "everything", "details", "detail", "tell", "give",
        "show", "list", "share", "there", "were", "was", "that", "those", "them",
        "mostly", "any", "some", "more", "full", "complete", "far", "yet", "till",
        "now", "here", "available", "recorded", "experience", "experiences",
    }
    q_terms = [
        t for t in re.sub(r"[^a-z0-9\s]+", " ", query.lower()).split()
        if len(t) > 2 and t not in overview_words
    ]
    lines = [ln.strip() for ln in re.split(r"[\n|]+", snippet) if ln.strip()]
    if not lines:
        return snippet
    # If the user is asking generally for the interview questions (no narrow topic filter),
    # return all lines from the experience so nothing is truncated.
    if len(lines) <= 1 or not q_terms:
        return "\n  - " + "\n  - ".join(lines) if len(lines) > 1 else snippet

    scored = []
    for ln in lines:
        ln_low = ln.lower()
        hits = sum(1 for t in q_terms if t in ln_low)
        if hits > 0:
            scored.append((hits, ln))
    if scored:
        scored.sort(key=lambda x: x[0], reverse=True)
        return "\n  - " + "\n  - ".join(ln for _, ln in scored[:6]) if len(scored) > 1 else scored[0][1]
    return "\n  - " + "\n  - ".join(lines) if len(lines) > 1 else snippet


def _generate_rag_answer(
    query: str,
    matches: List[Dict[str, Any]],
    company_filter: Optional[str],
    role_filter: Optional[str] = None,
) -> tuple[str, str, List[str], List[Dict[str, str]]]:
    topic_counts = Counter()
    for m in matches:
        for tag in m.get("tags") or []:
            topic_counts[tag] += 1

    top_themes = [f"{topic} ({count}x)" for topic, count in topic_counts.most_common(5)]
    structured_pkg = _answer_package_query(query, company_filter)
    structured_list = _answer_company_list_query(query)
    structured_prep = _answer_prep_query(query, matches, company_filter, role_filter)

    if GEMINI_API_KEY and (matches or EXPERIENCE_CACHE):
        try:
            import google.generativeai as genai

            genai.configure(api_key=GEMINI_API_KEY)
            model = genai.GenerativeModel("gemini-2.0-flash")
            exp_context = "\n".join(
                f"- {e.get('company')} | {e.get('role')} | CTC: ₹{e.get('ctcLpa')} LPA | Type: {e.get('interviewType')} | {e.get('overallSummary')}"
                for e in EXPERIENCE_CACHE[:20]
            )
            prompt = (
                "You are PlacementIQ's Interview Coach. Answer the user's specific question directly and concisely "
                "using ONLY the recorded candidate experiences below. Do not invent data.\n\n"
                f"Recorded Experiences:\n{exp_context}\n\nUser Question: {query}"
            )
            resp = model.generate_content(prompt)
            if resp and resp.text:
                return resp.text.strip(), "gemini-2.0-flash", top_themes, []
        except Exception as exc:
            logger.warning("Gemini chat failed, using structured RAG: %s", exc)

    if OPENAI_API_KEY and (matches or EXPERIENCE_CACHE):
        try:
            from langchain_openai import ChatOpenAI

            llm = ChatOpenAI(model="gpt-4o-mini", api_key=OPENAI_API_KEY, temperature=0.2)
            exp_context = "\n".join(
                f"- {e.get('company')} | {e.get('role')} | CTC: ₹{e.get('ctcLpa')} LPA | Type: {e.get('interviewType')} | {e.get('overallSummary')}"
                for e in EXPERIENCE_CACHE[:20]
            )
            prompt = (
                "You are PlacementIQ's Interview Coach. Answer the user's specific question directly and concisely "
                "using ONLY the recorded candidate experiences below. Do not invent data.\n\n"
                f"Recorded Experiences:\n{exp_context}\n\nUser Question: {query}"
            )
            resp = llm.invoke(prompt)
            if resp and resp.content:
                return str(resp.content).strip(), "openai-gpt-4o-mini", top_themes, []
        except Exception as exc:
            logger.warning("OpenAI chat failed, using structured RAG: %s", exc)

    if structured_pkg is not None:
        return structured_pkg[0], "structured-rag", top_themes, []

    if structured_prep is not None:
        return structured_prep[0], "prep-coach-rag", top_themes, structured_prep[2]

    if structured_list is not None:
        return structured_list[0], "structured-rag", top_themes, []

    if matches:
        target_label = company_filter if (company_filter and company_filter.lower() != "all") else "Candidate Community"
        focused_bullets = "\n".join(
            f"• [{m['company']} · {m['role']}] {_extract_relevant_lines(m['snippet'], query, company_filter)}"
            for m in matches[:6]
        )
        top_topic = topic_counts.most_common(1)[0][0] if topic_counts else "core concepts"
        answer = (
            f"Based on {len(matches)} recorded {target_label} experience(s):\n\n"
            f"{focused_bullets}\n\n"
            f"Tip: Focus on {top_topic} and be ready to explain practical examples clearly."
        )
        return answer, "query-aware-rag", top_themes, []

    return (
        f"I don't have any candidate experiences matching \"{query}\" yet. "
        "Try asking about another company or topic, or share an interview experience to help build the community!",
        "query-aware-rag",
        [],
        [],
    )


def _detect_company_from_query(query: str) -> Optional[str]:
    """
    Automatically detect if the user mentioned a known company name in their query.
    """
    q_lower = query.lower()
    known_companies: List[str] = []
    if PGVECTOR_ENABLED:
        try:
            with _get_pg_conn() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT DISTINCT company FROM question_embeddings;")
                    known_companies = [row[0] for row in cur.fetchall() if row[0]]
        except Exception:
            known_companies = []
    else:
        known_companies = list({item["company"] for item in IN_MEMORY_VECTOR_STORE if item.get("company")})

    # Prefer longer/more specific company names first
    known_companies.sort(key=len, reverse=True)
    for comp in known_companies:
        for part in [p.strip() for p in comp.split(",") if p.strip()]:
            if re.search(r"\b" + re.escape(part.lower()) + r"\b", q_lower):
                return part
    return None


def _extract_unlisted_company(query: str) -> Optional[str]:
    """
    If the user explicitly asks about a company (e.g. 'prepare me for SpaceX' or
    'what does Netflix ask?'), extract the company token if it's not a generic topic word.
    """
    m = re.search(
        r"\b(?:prepare(?:\s+me)?\s+for|prep\s+for|interview(?:s)?\s+(?:at|in|for)|questions\s+(?:at|in|for)|does)\s+([A-Z][A-Za-z0-9.&-]{1,25}|[a-z][a-z0-9.&-]{2,25})\b",
        query.strip(),
        flags=re.IGNORECASE,
    )
    if not m:
        return None
    candidate = m.group(1).strip()
    non_company_words = STOPWORDS | GENERIC_NOISE_WORDS | {
        "coding", "behavioral", "behavioural", "system", "technical", "hr", "dsa",
        "sql", "dbms", "java", "react", "all", "any", "role", "roles", "sde", "swe",
        "analyst", "intern", "interview", "interviews", "round", "rounds", "me", "my",
    }
    if candidate.lower() in non_company_words:
        return None
    return candidate


@app.post("/chat")
def rag_chat(payload: ChatQuery):
    """
    Reddit-style Retrieval-Augmented Generation (RAG) synthesizing ALL matching
    candidate interviews for the requested company/topic (auto-detecting company
    from the user's input when company_filter is omitted).
    """
    sync_from_core_service()
    raw_query = payload.query.strip()
    q_low = raw_query.lower()

    # If the user is replying to an earlier clarification prompt, combine the
    # original question with their clarification choice so they get the exact answer.
    effective_text = raw_query
    if payload.pending_query and len(raw_query.split()) <= 6:
        if any(p in q_low for p in ["all companies", "all roles", "both", "everything"]):
            effective_text = f"{payload.pending_query} (across {raw_query})"
        else:
            effective_text = f"{payload.pending_query} for {raw_query}"
        q_low = effective_text.lower()

    asks_broad = any(p in q_low for p in [
        "all companies", "every company", "compare companies", "other companies",
        "all experiences", "list of companies", "companies available", "available companies",
        "which companies", "what companies", "all roles", "both",
    ])
    detected_company = payload.company_filter or _detect_company_from_query(effective_text)
    detected_role = payload.role_filter or _detect_role_from_query(effective_text, detected_company)

    # 1) Very vague/short greeting or open-ended prompt -> ask what they want to explore
    if not payload.pending_query and q_low in {"hi", "hello", "hey", "help", "tips", "interview", "start", "guide"}:
        top_cos = [c for c, _ in Counter((e.get("company") or "") for e in EXPERIENCE_CACHE if e.get("company")).most_common(3)]
        options = ["List available companies", "Top coding questions", "Behavioral & HR tips"]
        if top_cos:
            options.append(f"Prepare me for {top_cos[0]}")
        return {
            "query": raw_query,
            "response": (
                "## How Can I Help You Prepare?\n"
                "I can tailor answers from real candidate experiences in the database. What would you like to focus on?\n\n"
                "• **A specific company or role** (e.g., *\"Prepare me for Amazon SDE 1\"*)\n"
                "• **A round or topic** (e.g., *\"Behavioral & HR tips\"*, *\"System Design\"*, *\"SQL\"*)\n"
                "• **Salary / package insights** (e.g., *\"Companies above 8 LPA\"*)"
            ),
            "llm_provider": "clarification",
            "vector_backend": "pgvector" if PGVECTOR_ENABLED else "in-memory",
            "active_company": None,
            "sources_analyzed": 0,
            "themes": [],
            "retrieved_sources": [],
            "references": [],
            "study_resources": [],
            "clarification_options": options,
            "needs_clarification": False,
        }

    # 2) General topic/round question without specifying a company (when multiple companies exist)
    distinct_companies = [c for c, _ in Counter((e.get("company") or "") for e in EXPERIENCE_CACHE if e.get("company")).most_common()]
    unlisted_company = None
    if not detected_company and not asks_broad:
        unlisted_company = _extract_unlisted_company(effective_text)

    if unlisted_company and not payload.pending_query:
        avail_opts = distinct_companies[:4] + ["All Companies"]
        return {
            "query": raw_query,
            "response": (
                f"## No Recorded Experiences for {unlisted_company} Yet\n"
                f"I don't have any candidate interview experiences recorded for **{unlisted_company}** in the database yet.\n\n"
                f"You can pick one of the available companies below, explore **All Companies**, or submit a **{unlisted_company}** experience on the Share page!"
            ),
            "llm_provider": "no-data",
            "vector_backend": "pgvector" if PGVECTOR_ENABLED else "in-memory",
            "active_company": None,
            "sources_analyzed": 0,
            "themes": [],
            "retrieved_sources": [],
            "references": [],
            "study_resources": [],
            "clarification_options": avail_opts,
            "needs_clarification": False,
        }

    is_generic_topic_q = (
        not payload.pending_query
        and not detected_company
        and not asks_broad
        and len(distinct_companies) > 1
        and any(t in q_low for t in [
            "behavioral", "behavioural", "hr ", "hr?", "coding question", "coding round",
            "system design", "technical round", "interview round", "top coding",
        ])
    )
    if is_generic_topic_q:
        prev = payload.previous_company
        options = []
        if prev:
            options.append(prev)
        options.append("All Companies")
        for c in distinct_companies:
            if c not in options and len(options) < 5:
                options.append(c)
        lead = (
            f"Would you like this specifically for **{prev}** (from your previous question), another company, or across **all companies**?"
            if prev
            else "Which company would you like me to tailor this for, or should I summarize across **all companies**?"
        )
        return {
            "query": raw_query,
            "response": f"## Quick Clarification\n{lead}\n\nPick an option below or type a company name so I can give you the exact answer.",
            "llm_provider": "clarification",
            "vector_backend": "pgvector" if PGVECTOR_ENABLED else "in-memory",
            "active_company": prev,
            "sources_analyzed": 0,
            "themes": [],
            "retrieved_sources": [],
            "references": [],
            "study_resources": [],
            "clarification_options": options,
            "needs_clarification": True,
        }

    # 3) Company mentioned has multiple distinct roles and user didn't specify which role
    if not payload.pending_query and detected_company and not detected_role and not asks_broad and _is_prep_intent(effective_text):
        roles_for_co = list(dict.fromkeys(
            e.get("role") for e in EXPERIENCE_CACHE
            if e.get("role") and detected_company.lower() in (e.get("company") or "").lower()
        ))
        if len(roles_for_co) > 1:
            options = [f"{r}" for r in roles_for_co[:4]] + ["All Roles"]
            role_bullets = "\n".join(f"• **{r}**" for r in roles_for_co[:4])
            return {
                "query": raw_query,
                "response": (
                    f"## Quick Clarification — {detected_company}\n"
                    f"We have recorded experiences for multiple roles at **{detected_company}**:\n\n"
                    f"{role_bullets}\n\n"
                    f"Which role are you preparing for (or choose **All Roles**)?"
                ),
                "llm_provider": "clarification",
                "vector_backend": "pgvector" if PGVECTOR_ENABLED else "in-memory",
                "active_company": detected_company,
                "sources_analyzed": 0,
                "themes": [],
                "retrieved_sources": [],
                "references": [],
                "study_resources": [],
                "clarification_options": options,
                "needs_clarification": True,
            }

    if not detected_company and not asks_broad and payload.previous_company:
        detected_company = payload.previous_company
        if not detected_role:
            detected_role = _detect_role_from_query(effective_text, detected_company)

    effective_query = ChatQuery(
        query=effective_text,
        company_filter=detected_company,
        role_filter=detected_role,
        category_filter=payload.category_filter,
    )

    all_matches = _search_vectors(effective_query, limit=25)["results"]
    if not all_matches and detected_role:
        broadened = ChatQuery(
            query=effective_text,
            company_filter=detected_company,
            role_filter=None,
            category_filter=payload.category_filter,
        )
        all_matches = _search_vectors(broadened, limit=25)["results"]

    ai_response, llm_provider, themes, study_resources = _generate_rag_answer(
        effective_text,
        all_matches,
        detected_company,
        detected_role,
    )
    unique_sources = list(dict.fromkeys(f"{m['company']} ({m['role']})" for m in all_matches))

    # Build clickable reference objects for the UI
    matched_companies = {m["company"].lower() for m in all_matches if m.get("company")}
    references = [
        {
            "id": e.get("id"),
            "company": e.get("company"),
            "role": e.get("role"),
            "interviewType": e.get("interviewType"),
            "ctcLpa": e.get("ctcLpa"),
            "verified": bool(e.get("verified") or str(e.get("status", "")).upper() == "VERIFIED"),
            "overallSummary": e.get("overallSummary"),
            "questions": e.get("questions") or [],
        }
        for e in EXPERIENCE_CACHE
        if (not detected_company and not matched_companies)
        or (detected_company and detected_company.lower() in (e.get("company") or "").lower())
        or ((e.get("company") or "").lower() in matched_companies)
    ][:8]

    return {
        "query": payload.query,
        "response": ai_response,
        "llm_provider": llm_provider,
        "vector_backend": "pgvector" if PGVECTOR_ENABLED else "in-memory",
        "active_company": detected_company,
        "sources_analyzed": len(all_matches),
        "themes": themes,
        "retrieved_sources": unique_sources,
        "references": references,
        "study_resources": study_resources,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
