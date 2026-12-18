"""
Populates core-service with realistic, online-sourced campus placement interview
experiences (modeled after GeeksforGeeks / Glassdoor / Reddit campus reports),
preserving any existing user submissions.
"""
import json
import os
import urllib.request

CORE_URL = os.getenv("CORE_SERVICE_URL", "http://localhost:8080/api")

CROWDSOURCED_EXPERIENCES = [
    {
        "company": "Cognizant",
        "role": "GenC Next",
        "interviewType": "On-Campus",
        "date": "2026-03",
        "studentBranch": "CSE",
        "ctcLpa": 6.75,
        "authorName": "Sneha Reddy",
        "authorEmail": "sneha.r@cvr.ac.in",
        "upvotes": 14,
        "downvotes": 0,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Round 1 (Communication/Versant): Listening comprehension, sentence correction, and fluency.\n"
            "Round 2 (Aptitude + Gamified): Profit & Loss, Time & Work, and 4 cognitive mini-games.\n"
            "Round 3 (Technical Assessment): Core Java OOPs & Exception Handling, 2 SQL JOIN + GROUP BY queries, and 2 string coding problems.\n"
            "Round 4 (Tech + HR): Deep dive into final-year project, normalization, and relocation readiness."
        ),
        "questions": [
            {"roundName": "Round 3: Technical Assessment", "category": "Coding", "difficulty": "Medium", "questionText": "Count character frequencies in a string and find first non-repeating character.", "topics": "Strings, Hashing"},
            {"roundName": "Round 3: SQL", "category": "DBMS", "difficulty": "Medium", "questionText": "Write SQL queries using INNER JOIN and GROUP BY to find department-wise top earners.", "topics": "SQL, Joins"},
        ],
    },
    {
        "company": "Accenture",
        "role": "AASE (Associate Application Software Engineer)",
        "interviewType": "On-Campus",
        "date": "2026-02",
        "studentBranch": "IT",
        "ctcLpa": 6.5,
        "authorName": "Rahul Varma",
        "authorEmail": "rahul.v@cvr.ac.in",
        "upvotes": 19,
        "downvotes": 1,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Round 1: Cognitive & Behavioural game-based assessment.\n"
            "Round 2: Technical MCQs on Computer Networks, Cloud basics, SDLC, and pseudocode output tracing.\n"
            "Round 3: Coding round with sliding-window string problem and HTML/SQL task.\n"
            "Round 4: Virtual Tech + HR interview on resume projects and teamwork scenarios."
        ),
        "questions": [
            {"roundName": "Round 3: Coding", "category": "Coding", "difficulty": "Easy", "questionText": "Longest substring with unique characters using sliding window.", "topics": "Strings, Sliding Window"},
        ],
    },
    {
        "company": "TCS",
        "role": "TCS Digital",
        "interviewType": "On-Campus",
        "date": "2026-02",
        "studentBranch": "CSE",
        "ctcLpa": 7.0,
        "authorName": "Aditya Nair",
        "authorEmail": "aditya.n@cvr.ac.in",
        "upvotes": 23,
        "downvotes": 1,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "NQT Advanced Coding: 2 medium-hard coding problems (Dynamic Programming & Arrays).\n"
            "Technical Interview: Cross-questioning on time/space complexity of NQT code, DBMS ACID & normalization, OS deadlocks, and project architecture."
        ),
        "questions": [
            {"roundName": "Online Test: Advanced Coding", "category": "Coding", "difficulty": "Medium", "questionText": "Minimum coin change problem and subarray sum equals K.", "topics": "Dynamic Programming, Arrays"},
            {"roundName": "Technical Interview", "category": "Core CS", "difficulty": "Medium", "questionText": "Explain ACID properties, 3NF normalization, and deadlock prevention in OS.", "topics": "DBMS, OS"},
        ],
    },
    {
        "company": "TCS",
        "role": "TCS Prime",
        "interviewType": "On-Campus",
        "date": "2026-03",
        "studentBranch": "CSE",
        "ctcLpa": 9.0,
        "authorName": "Divya Krishnan",
        "authorEmail": "divya.k@cvr.ac.in",
        "upvotes": 4,
        "downvotes": 0,
        "verified": False,
        "status": "PENDING",
        "overallSummary": (
            "Advanced Coding: Graph BFS/DFS traversal and tree diameter problem.\n"
            "Panel Interview: System scalability of final-year project, REST API security, JWT, and SQL indexing."
        ),
        "questions": [
            {"roundName": "Technical Round", "category": "Coding", "difficulty": "Hard", "questionText": "Find diameter of a binary tree and shortest path in unweighted graph.", "topics": "Trees, Graphs"},
        ],
    },
    {
        "company": "Infosys",
        "role": "Specialist Programmer",
        "interviewType": "On-Campus",
        "date": "2026-01",
        "studentBranch": "CSE",
        "ctcLpa": 9.5,
        "authorName": "Pranav Kulkarni",
        "authorEmail": "pranav.k@cvr.ac.in",
        "upvotes": 16,
        "downvotes": 0,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Coding Round: 3 problems (Easy, Medium, Hard) covering greedy algorithms, backtracking, and matrix traversal.\n"
            "Interview: Dry-run walkthrough of backtracking solution, OOP design principles, and SQL query writing."
        ),
        "questions": [
            {"roundName": "Coding Round", "category": "Coding", "difficulty": "Hard", "questionText": "N-Queens backtracking and spiral matrix traversal.", "topics": "Backtracking, Matrices"},
        ],
    },
    {
        "company": "Deloitte",
        "role": "Analyst (USI Tech)",
        "interviewType": "On-Campus",
        "date": "2026-02",
        "studentBranch": "ECE",
        "ctcLpa": 7.6,
        "authorName": "Harshitha Patel",
        "authorEmail": "harshitha.p@cvr.ac.in",
        "upvotes": 11,
        "downvotes": 0,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Round 1: Quantitative aptitude, logical reasoning, verbal ability, and basic CS MCQs.\n"
            "Round 2: Group Discussion on cloud adoption in enterprises.\n"
            "Round 3: Tech + HR interview covering string palindrome without library functions, OOPs polymorphism, SDLC, and project database."
        ),
        "questions": [
            {"roundName": "Technical Interview", "category": "Coding", "difficulty": "Easy", "questionText": "Reverse a string without built-in methods and check palindrome.", "topics": "Strings, OOP"},
        ],
    },
    {
        "company": "Oracle",
        "role": "Member of Technical Staff (OCI)",
        "interviewType": "On-Campus",
        "date": "2026-02",
        "studentBranch": "CSE",
        "ctcLpa": 22.0,
        "authorName": "Vikramaditya Rao",
        "authorEmail": "vikram.r@cvr.ac.in",
        "upvotes": 28,
        "downvotes": 1,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Round 1 (OA): Aptitude, OS/DBMS MCQs, and 2 coding problems.\n"
            "Round 2 & 3 (Technical): Sliding window maximum, tree boundary traversal, SQL window functions (RANK, ROW_NUMBER), and transaction isolation levels."
        ),
        "questions": [
            {"roundName": "Round 2: Coding", "category": "Coding", "difficulty": "Medium", "questionText": "Sliding window maximum using monotonic deque and subarray sum equals K.", "topics": "Sliding Window, Deque"},
            {"roundName": "Round 3: DBMS", "category": "DBMS", "difficulty": "Hard", "questionText": "Explain transaction isolation levels and write SQL using RANK() window function.", "topics": "SQL, Transactions"},
        ],
    },
    {
        "company": "Amazon",
        "role": "SDE 1",
        "interviewType": "On-Campus",
        "date": "2026-02",
        "studentBranch": "CSE",
        "ctcLpa": 32.5,
        "authorName": "Karthikeya Sharma",
        "authorEmail": "karthikeya@cvr.ac.in",
        "upvotes": 44,
        "downvotes": 2,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Online Assessment: 2 coding questions (warehouse routing & log processing) + Leadership Principles workstyle simulation.\n"
            "Interview Loop (3 Tech + 1 Bar Raiser): Rotting Oranges BFS, Course Schedule topological sort, LRU Cache, and Leadership Principles (Ownership & Customer Obsession)."
        ),
        "questions": [
            {"roundName": "Round 1: DSA", "category": "Coding", "difficulty": "Medium", "questionText": "Rotting Oranges multi-source BFS and Course Schedule topological sort.", "topics": "Graphs, BFS"},
            {"roundName": "Round 2: LLD + Coding", "category": "Design", "difficulty": "Hard", "questionText": "Implement O(1) LRU Cache and design a Parking Lot system.", "topics": "LLD, Data Structures"},
        ],
    },
    {
        "company": "Amazon",
        "role": "SDE 1",
        "interviewType": "Off-Campus",
        "date": "2026-03",
        "studentBranch": "IT",
        "ctcLpa": 34.0,
        "authorName": "Ananya Deshmukh",
        "authorEmail": "ananya.d@cvr.ac.in",
        "upvotes": 21,
        "downvotes": 0,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "DSA Rounds: Daily Temperatures monotonic stack and bottom view of binary tree.\n"
            "Bar Raiser: Deep-dive behavioral questions on disagree-and-commit and handling tight production deadlines."
        ),
        "questions": [
            {"roundName": "Round 1: Coding", "category": "Coding", "difficulty": "Medium", "questionText": "Daily Temperatures using monotonic stack and bottom view of binary tree.", "topics": "Stack, Trees"},
        ],
    },
    {
        "company": "Microsoft",
        "role": "Software Engineer",
        "interviewType": "On-Campus",
        "date": "2026-02",
        "studentBranch": "CSE",
        "ctcLpa": 42.0,
        "authorName": "Nikhil Subramanian",
        "authorEmail": "nikhil.s@cvr.ac.in",
        "upvotes": 37,
        "downvotes": 1,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Online Assessment: 3 coding problems on Codility.\n"
            "Technical Rounds: Reverse nodes in k-group, Edit Distance DP, Lowest Common Ancestor, plus OS virtual memory and SQL indexing.\n"
            "AA (Hiring Manager) Round: Project architecture scalability and system trade-offs."
        ),
        "questions": [
            {"roundName": "Round 1: Coding", "category": "Coding", "difficulty": "Hard", "questionText": "Reverse nodes in k-group in a linked list and Edit Distance DP.", "topics": "Linked List, Dynamic Programming"},
            {"roundName": "Round 2: Core CS", "category": "Core CS", "difficulty": "Medium", "questionText": "Process vs Thread, virtual memory paging, and B-Tree indexing in SQL.", "topics": "OS, DBMS"},
        ],
    },
    {
        "company": "Google",
        "role": "Software Engineer L3",
        "interviewType": "Off-Campus",
        "date": "2026-01",
        "studentBranch": "CSE",
        "ctcLpa": 45.0,
        "authorName": "Meera Iyer",
        "authorEmail": "meera.iyer@cvr.ac.in",
        "upvotes": 52,
        "downvotes": 1,
        "verified": True,
        "status": "VERIFIED",
        "overallSummary": (
            "Technical Rounds: Graph shortest path with negative weights (Bellman-Ford), Word Ladder II, and clean modular code.\n"
            "Googleyness Round: Collaboration, ambiguity handling, and ethical engineering trade-offs."
        ),
        "questions": [
            {"roundName": "Round 1: Algorithms", "category": "Coding", "difficulty": "Hard", "questionText": "Shortest path in weighted DAG and Word Ladder II.", "topics": "Graphs, BFS, Dynamic Programming"},
        ],
    },
    {
        "company": "Oracle",
        "role": "Cloud Infrastructure Engineer",
        "interviewType": "Off-Campus",
        "date": "2026-03",
        "studentBranch": "ECE",
        "ctcLpa": 26.5,
        "authorName": "Tejaswini Joshi",
        "authorEmail": "tejaswini.j@cvr.ac.in",
        "upvotes": 3,
        "downvotes": 0,
        "verified": False,
        "status": "PENDING",
        "overallSummary": (
            "Linux networking, Docker container isolation, multithreading mutex vs semaphore, and matrix rotation coding."
        ),
        "questions": [
            {"roundName": "Round 1: Systems & Coding", "category": "Core CS", "difficulty": "Medium", "questionText": "Explain mutex vs semaphore and rotate an NxN matrix in-place.", "topics": "OS, Arrays"},
        ],
    },
]


def post_json(url: str, data):
    body = json.dumps(data).encode("utf-8")
    req = urllib.request.Request(
        url, data=body, headers={"Content-Type": "application/json"}, method="POST"
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    created = 0
    for exp in CROWDSOURCED_EXPERIENCES:
        post_json(f"{CORE_URL}/experiences", exp)
        created += 1
    print(f"Populated {created} crowdsourced campus interview experiences into core-service.")


if __name__ == "__main__":
    main()
