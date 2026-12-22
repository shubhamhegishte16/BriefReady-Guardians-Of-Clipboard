# BriefReady

> **Turn vague client messages into verified, actionable, and editable project briefs in seconds.**

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-3.5_Flash--Lite-4285F4?style=flat-square&logo=google&logoColor=white)
![Dexie.js](https://img.shields.io/badge/IndexedDB-Dexie.js-orange?style=flat-square)

---

## What is BriefReady?

**BriefReady** is an AI-powered project requirement clarification platform built for freelance developers, designers, and small agencies.

Clients often describe project ideas through unstructured WhatsApp messages, emails, or chat threads—for example:

> *"Build a modern website for my clothing brand. I need it quickly and my budget is tight."*

This ambiguity leads to misunderstandings, scope creep, delays, and rework. **BriefReady** solves this with a fast **paste-to-brief workflow** that converts raw client conversations into a structured, source-verified, and editable project brief—with zero login required.

---

## Core Capabilities

- **Four-Way Requirement Classification**
  - **Confirmed:** Explicitly stated by the client.
  - **Unclear:** Mentioned, but lacking concrete definition.
  - **Missing:** Critical project details not yet provided.
  - **Unverified:** AI-generated claims that cannot be grounded in the original client message.
- **Source-Quote Traceability:** Every extracted requirement is paired with original client quotes verified via Python-based source-span verification.
- **Editable Scope Ledger:** Edit requirement text, delete items, or update statuses directly in the browser.
- **Deliverables Checklist:** Auto-generated deliverables that clearly distinguish confirmed deliverables from AI suggestions, with inline editing and completion toggles.
- **Clarification Centre (`P0` / `P1` / `P2`):** Prioritized follow-up questions with one-click copy for individual questions or a complete, send-ready WhatsApp/email message.
- **Local Session History:** Save, reopen, and delete past analyses locally in the browser using **IndexedDB** via **Dexie.js**.

---

## Website Pages

| # | Page Title | Purpose | Priority |
|---|---|---|---|
| 1 | **BriefReady — Workspace** | Paste single/multiple client messages, choose domain (`Website`, `Mobile App`, `UI/UX`, `General Software`), load sample input, and run AI analysis | Essential |
| 2 | **Brief Analysis — Scope Review** | Inspect Confirmed, Unclear, Missing, and Unverified requirements with original quotes and an editable Scope Ledger | Essential |
| 3 | **Clarification Centre** | Review `P0`, `P1`, and `P2` questions, manage the deliverables checklist, and copy WhatsApp/email-ready follow-ups | Essential |
| 4 | **Saved Briefs — History** | Browse, reopen, and delete locally persisted analyses (IndexedDB + Dexie.js) | Secondary |

---

## Architecture & Tech Stack

```mermaid
flowchart LR
    U["User (Browser)"] --> FE["Frontend (React 19 + TypeScript + Tailwind CSS)"]
    FE <-->|"Local Persistence"| IDB["IndexedDB (Dexie.js)"]
    FE -->|"REST API (Axios)"| BE["Backend (FastAPI + Pydantic v2)"]
    BE -->|"Structured JSON Outputs"| AI["Gemini API (Gemini 3.5 Flash-Lite)"]
    AI -->|"Extracted Brief"| VER["Python Source-Span Verification"]
    VER --> BE
```

| Layer | Technology | Role |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router DOM, Lucide React, Axios | Interactive workspace, Scope Ledger editor, Clarification Centre |
| **Client Storage** | Native `window.indexedDB` + `localStorage` + Backend SQLite | Local session-scoped history and offline cache without login |
| **Backend** | Python, FastAPI, Uvicorn, Pydantic v2, SQLite | API orchestration, strict schema validation, deterministic verification, session-scoped persistence |
| **AI Integration** | `google-genai` (`gemini-3.5-flash-lite`) | Structured JSON requirement extraction and question generation |
| **Dev & Testing** | ESLint, Prettier, pytest, TypeScript types | Code quality, formatting, and backend testing |
| **Target Hosting** | Vercel (Frontend) + Google Cloud Run / Railway (Backend) | Production deployment |

> **Security:** The Gemini API key must remain strictly on the backend (`.env` is gitignored).

---

## Project Structure

```text
BriefReady/
├── Frontend/               # React 19 + TypeScript + Vite + Tailwind CSS workspace
│   ├── package.json
│   └── package-lock.json
├── Backend/                # Python + FastAPI + google-genai workspace
│   └── .venv/              # Local Python virtual environment (gitignored)
├── .gitignore              # Ignores .env, node_modules, .venv, build artifacts, logs
└── README.md               # Project overview and documentation
```

---

## Environment Setup

Dependencies are already installed in `Frontend/` and `Backend/.venv`.

### Backend

Activate the virtual environment:

```powershell
# Windows PowerShell
.\Backend\.venv\Scripts\Activate.ps1
```

Create a `Backend/.env` file (never commit it) with your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
REQUEST_TIMEOUT_SECONDS=45
ANALYZE_RATE_LIMIT_PER_MIN=15
```

### Deployment

- **Backend (Google Cloud Run / Railway):** Configured via [Backend/Dockerfile](file:///c:/Users/SHUBHAM/Desktop/BriefReady/Backend/Dockerfile) (runs `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`). Set `GEMINI_API_KEY` and `FRONTEND_ORIGINS` in your cloud service environment.
- **Frontend (Vercel):** Configured via [Frontend/vercel.json](file:///c:/Users/SHUBHAM/Desktop/BriefReady/Frontend/vercel.json). Set `VITE_API_BASE_URL` to your deployed backend URL (e.g. `https://your-backend-url.run.app`).

Run backend tests (once test files are added):

```powershell
.\Backend\.venv\Scripts\pytest.exe
```

### Frontend

All packages (`react`, `react-router-dom`, `dexie`, `lucide-react`, `axios`, `vite`, `tailwindcss`, `typescript`, `eslint`, `prettier`) are installed in `Frontend/node_modules`.

---

## Roadmap (Round 3)

- Multi-turn client reply analysis with automatic brief updates
- Contradiction detection and scope-change tracking
- Custom domain rubrics and multilingual support (**English**, **Hindi**, and **Hinglish**)
