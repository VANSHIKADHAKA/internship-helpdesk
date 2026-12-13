# Internship Student Help Desk
Digital Grievance Redressal System for internship students. A student project inspired by the MPOnline Internship Program, not an official portal. BRD: [docs/BRD.md](docs/BRD.md)

Optional header logo: put an approved image at `frontend/public/logo.png`.

FastAPI + SQLite backend, React (Vite) frontend.

## Run
Backend: `cd backend && pip install -r requirements.txt && ADMIN_PASSWORD=ChangeMe123 uvicorn app:app --reload`
(Windows PowerShell: `$env:ADMIN_PASSWORD="ChangeMe123"; uvicorn app:app --reload`)

Frontend (second terminal): `cd frontend && npm install && npm run dev`, then open http://localhost:5173

Admin login: admin@example.com with the password you set. API docs: http://127.0.0.1:8000/docs

## Demo flow
Raise a ticket, copy the ticket ID, log in as admin, update it, track the ID again.
