# Planner

- `frontend`: React + Vite, http://localhost:5173
- `backend`: Node + Express + MongoDB, http://localhost:4000

Run each in its own terminal:

    cd frontend
    npm install
    npm run dev

    cd backend
    npm install
    npm run dev

The frontend sends `/api` requests to the deployed backend at https://planner-umber-chi.vercel.app,
both in `npm run dev` (via `vite.config.js`) and on Vercel (via `frontend/vercel.json`).
To use a local backend instead, start the frontend with `API_URL=http://127.0.0.1:4000`.
Configure `backend/.env` with `MONGODB_URI` and `JWT_SECRET` (see `backend/.env.example`).
