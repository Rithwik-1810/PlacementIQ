# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React (Vite), Java Spring Boot (Core Microservice), Python FastAPI (RAG Vector Engine), PostgreSQL with pgvector, and Tailwind CSS + DaisyUI (with custom glassmorphism utilities in `src/index.css`).

## Users

Campus placement candidates, software engineering students, job seekers preparing for technical rounds (System Design, DSA, Concurrency), and community student verifiers.

## Product Purpose

PlacementIQ is a full-stack Placement Intelligence platform designed to help students crack campus interviews through verified candidate round logs, RAG-powered adaptive mock practice, and market-wide salary and hiring trends.

## Positioning

Dual-RAG Architecture:
1. **Platform-Exclusive RAG Prep Engine**: Mock interview drills and questions are generated strictly from candidate interview experiences shared directly on PlacementIQ (with exact platform citations).
2. **Web-Wide Industry Analytics Engine**: Trends & Analytics aggregate internet-wide recruiter statistics, CTC benchmarks, and tech stack demand shifts.

## Operating Context

Responsive web application UI operating with real-time REST API integration to Spring Boot core backend (`http://localhost:8080`) and FastAPI AI service (`http://localhost:8000`). Includes standalone fallback persistence for offline client execution.

## Capabilities and Constraints

- **Unified Global Search**: Single Navbar search bar executing pgvector semantic similarity search with real-time match scores and direct action links.
- **Community Verification**: Standard peer validation with upvotes/downvotes (+5 net threshold for vector indexing), issue reporting, and reputation scoring.
- **Multi-Round Experience Submission**: 3-step interactive form for candidates to share company, role, package (CTC), and detailed round questions.

## Brand Commitments

Name: PlacementIQ
Aesthetic: Modern, high-performance dark theme with glassmorphism panels, vibrant purple/indigo gradients, and responsive layouts.

## Evidence on Hand

- Verified candidate round datasets for Amazon, Google, Microsoft, Atlassian, Goldman Sachs, Nvidia, Meta, and TCS Digital.
- Real-time API service fallback store (`src/services/apiService.js`).

## Product Principles

1. **Authenticity First**: Practice questions in the AI Prep Hub must come strictly from real candidate submissions.
2. **Zero-Lag Search**: Search operates via instant semantic vector matching directly in the global navigation bar.
3. **Transparent Verification**: Submissions are subject to standard community validation before vector indexing.
