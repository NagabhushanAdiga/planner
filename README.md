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

The frontend dev server forwards `/api` requests to the backend.
Configure `backend/.env` with `MONGODB_URI` and `JWT_SECRET` (see `backend/.env.example`).
