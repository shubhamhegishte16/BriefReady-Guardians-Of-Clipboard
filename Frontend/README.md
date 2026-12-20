# BriefReady — Workspace Frontend

## Run locally
1. Install Node.js (LTS).
2. Open this folder in VS Code.
3. Open the terminal in this folder and run:
   ```bash
   npm install
   npm run dev
   ```
4. Open the local URL printed by Vite.

## Included
- Responsive React + TypeScript workspace page
- Tailwind CSS setup and custom theme styling
- Project domain selector
- 5,000-character request input
- Sample request dropdown
- Frontend-only Analyze button notice

## Backend note
The Analyze button does not call Gemini yet. Connect it to your FastAPI endpoint when the backend is ready. Keep the Gemini API key on the backend, never in frontend code.
