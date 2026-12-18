"""
Bulk-imports `askedbefore_cs_interview_questions.csv` into:
1. ai-service (all 1,770 questions indexed as 384-d vectors via /embed-batch)
2. core-service (grouped company interview experiences via /api/experiences)
"""
import csv
import json
import os
import urllib.request
from collections import defaultdict

CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "askedbefore_cs_interview_questions.csv")
AI_URL = os.getenv("AI_SERVICE_URL", "http://localhost:8000")
CORE_URL = os.getenv("CORE_SERVICE_URL", "http://localhost:8080/api")

COMPANY_COLS = [
    "TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Capgemini",
    "HCLTech", "Deloitte", "ZS Associates", "ION Group", "Oracle",
    "Adobe", "Blinkit", "Google", "Microsoft", "Amazon", "Meta", "Apple", "Netflix",
]

CTC_BY_COMPANY = {
    "Google": 45.0, "Netflix": 48.0, "Meta": 44.0, "Apple": 43.0,
    "Microsoft": 41.0, "Amazon": 33.0, "Adobe": 36.0, "Oracle": 28.0,
    "Blinkit": 24.0, "ION Group": 20.0, "ZS Associates": 14.5,
    "Deloitte": 9.5, "TCS": 7.5, "Infosys": 8.0, "Wipro": 7.0,
    "Accenture": 6.5, "Cognizant": 6.5, "Capgemini": 6.0, "HCLTech": 6.5,
}


def post_json(url: str, data):
    body = json.dumps(data).encode("utf-8")
    req = urllib.request.Request(
        url, data=body, headers={"Content-Type": "application/json"}, method="POST"
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    if not os.path.exists(CSV_PATH):
        raise FileNotFoundError(f"Dataset not found at {CSV_PATH}")

    with open(CSV_PATH, "r", encoding="utf-8", errors="replace") as f:
        rows = list(csv.DictReader(f))

    print(f"Loaded {len(rows)} rows from CSV.")

    # 1. Batch-embed all 1,770 questions into ai-service
    batch = []
    by_company_subject = defaultdict(list)

    for idx, row in enumerate(rows, start=1000):
        q_text = (row.get("question") or "").strip()
        if not q_text:
            continue
        subject = (row.get("subject") or "CS").strip()
        difficulty = (row.get("difficulty") or "medium").strip().capitalize()
        rec_for = (row.get("recommended_for") or "").strip()

        matched_companies = [c for c in COMPANY_COLS if (row.get(c) or "").strip()]
        company_label = ", ".join(matched_companies) if matched_companies else (rec_for.replace(";", ",") or "General Tech")

        batch.append({
            "question_id": idx,
            "experience_id": idx,
            "company": company_label,
            "role": "Software Engineer",
            "category": subject,
            "topics": f"{subject}, {difficulty}",
            "content": q_text,
        })

        for comp in matched_companies:
            freq = (row.get(comp) or "").strip()
            if freq in ("core", "frequent") and len(by_company_subject[(comp, subject)]) < 5:
                by_company_subject[(comp, subject)].append({
                    "roundName": f"Technical ({subject})",
                    "category": subject,
                    "difficulty": difficulty,
                    "questionText": q_text,
                    "topics": f"{subject}, {freq}",
                })

    chunk_size = 300
    total_indexed = 0
    for i in range(0, len(batch), chunk_size):
        res = post_json(f"{AI_URL}/embed-batch", batch[i : i + chunk_size])
        total_indexed += res.get("indexed_count", 0)
    print(f"Indexed {total_indexed} vectors into ai-service.")

    # 2. Push grouped verified experiences into core-service (1 per company+subject)
    created_count = 0
    for (comp, subject), q_list in by_company_subject.items():
        exp_payload = {
            "company": comp,
            "role": "SDE 1" if comp in ("Amazon", "Flipkart", "Microsoft", "Google") else "Software Engineer",
            "interviewType": "On-Campus" if comp in ("TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Deloitte", "Amazon") else "Off-Campus",
            "date": "2026-03",
            "studentBranch": "CSE",
            "ctcLpa": CTC_BY_COMPANY.get(comp, 12.0),
            "authorName": "Crowdsourced Dataset",
            "authorEmail": "dataset@placementiq.in",
            "upvotes": 15,
            "downvotes": 0,
            "verified": True,
            "status": "VERIFIED",
            "overallSummary": f"Aggregated {subject} interview round questions reported by candidates at {comp}.",
            "questions": q_list,
        }
        try:
            post_json(f"{CORE_URL}/experiences", exp_payload)
            created_count += 1
        except Exception as exc:
            print(f"Warning: failed to create {comp} ({subject}): {exc}")

    print(f"Created {created_count} grouped company experiences in core-service.")


if __name__ == "__main__":
    main()
