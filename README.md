# FYP-Management-System

This repository contains the Automated FYP Management System scaffold (MERN).

Structure
- `SERVER/` - Express + Mongoose backend
- `CLIENT/` - Vite + React frontend (Tailwind CSS)

Quick start (PowerShell)

1. Start MongoDB locally (make sure `mongod` is running).

2. Seed the database (creates the Coordinator account `005051@fyp.com` / `BSE5-A`):

```powershell
cd "C:\Users\kb\Desktop\FYP PROJECT\FYP-Management-System\SERVER";
npm install; 
npm run seed
```

3. Start the backend:

```powershell
cd "C:\Users\kb\Desktop\FYP PROJECT\FYP-Management-System\SERVER";
npm install; 
npm run dev
```

4. Start the frontend:

```powershell
cd "C:\Users\kb\Desktop\FYP PROJECT\FYP-Management-System\CLIENT";
npm install; 
npm run dev
```

Notes
- Coordinator is the only account that can create users (no public sign up).
- Default API URL for the client is `http://localhost:5000/api` (see `CLIENT/.env`).
- Some evaluation endpoints (persisting evaluations) are placeholders in the frontend and should be implemented server-side if you want full grading flows.

What's done
- Backend models, controllers and routes for users, groups, notifications, schedules, weekly logs, and config.
- Auth middleware for JWT-based auth.
- Frontend: authentication pages, coordinator/student/supervisor flows, board & external UI scaffolds, routing and protected routes, Tailwind config.

Next steps (suggested)
- Implement evaluations API and persist evaluator submissions.
- Add file uploads (S3 or local storage) for documents.
- Add tests and CI.

