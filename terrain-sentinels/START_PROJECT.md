# Terrain Sentinels — Start Guide

## Recommended: Docker
From the project root:

```bash
docker compose up --build
```

Open:

- Frontend: http://localhost:5173
- Backend docs: http://localhost:8000/docs

## Frontend only

```bash
cd frontend
npm install
npm run dev
```

Open the exact URL printed in the terminal, usually `http://localhost:5173/`.

**Do not open `frontend/index.html` using VS Code Live Preview/Live Server.**
This is a Vite + React + TypeScript application and the TypeScript entry file must be processed by Vite.
