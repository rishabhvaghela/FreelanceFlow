# FreelanceFlow

FreelanceFlow is a full-stack freelancer workspace for managing clients, projects, tasks, time entries and invoices.

## Stack
- Frontend: React 19, Vite, Tailwind CSS v4, React Router, Recharts
- Backend: Node.js, Express 5, MongoDB, Mongoose, JWT, PDFKit

## Requirements
- Node.js 20.19+ (Node 22 recommended)
- MongoDB running locally or a MongoDB connection string

## Local setup

### 1. Backend
```bash
cd backend
npm install
```
Copy `.env.example` to `.env` and set `MONGO_URI` and a strong `JWT_SECRET`.
```bash
npm run dev
```
Backend health check: `http://localhost:5000/api/health`

### 2. Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Implemented workflows
- JWT registration, login, profile update and password change.
- User-scoped client, project, task, time-entry and invoice APIs.
- One running timer per user, stored in MongoDB and visible from the global workspace topbar.
- Manual time entries and project time/budget tracking.
- Invoice creation from billable stopped time entries; already-invoiced entries are rejected.
- `GET /api/invoices/unbilled-time?client=<id>&from=YYYY-MM-DD&to=YYYY-MM-DD` lists eligible unbilled entries for an invoice date range.
- PDF invoice download is restricted to Pro accounts.
- Free plan client cap and a demo-only Pro activation endpoint for academic demonstrations.
- In-app notifications for project creation, task creation, invoice creation/payment and completed timer sessions.
- Sample workspace data can be loaded from Settings > Workspace Preferences, only into a workspace with no clients.

## Demo-only functionality
The **Activate Pro demo** action changes the authenticated account's plan for demonstration purposes. It does not charge money and is not a payment gateway. Do not expose this endpoint as a paid production upgrade without adding a payment provider and verifying payment webhooks server-side.

## Security and configuration
- Never commit `.env` files or real credentials.
- Configure a unique, long `JWT_SECRET` and a production MongoDB URI.
- Set `CLIENT_URL` to the deployed frontend origin before deployment.
- Configure HTTPS, secure hosting, database backups, rate limiting and monitoring before production use.

## Verification notes
Run `npm run build` and `npm run lint` in `frontend`, and `node --check` on backend source before submission. Manual acceptance testing is still required for authentication, cross-account data isolation, timer persistence, invoice calculations, PDF access control, sample data and notification workflows.
