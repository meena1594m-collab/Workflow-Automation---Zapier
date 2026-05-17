# AutoFlow: Advanced Workflow Automation SaaS 🚀

AutoFlow is a high-performance, multi-tenant workflow automation platform (like Zapier) built with a modern full-stack architecture. It enables organizations to create automated sequences, connect external events via webhooks, and scale business processes asynchronously.

## 🏗️ Architecture & Stack

### Backend (The Engine)
- **FastAPI**: Asynchronous Python framework for high-throughput API endpoints.
- **PostgreSQL**: Robust relational database with **SQLModel** for modern type-safe ORM.
- **Alembic**: Database versioning and migration management.
- **Celery + Redis**: Distributed task queue for asynchronous workflow execution and **Celery Beat** for scheduled triggers.
- **JWT Auth**: Secure role-based access control (Admin/Member).

### Frontend (The Studio)
- **React 19 + Vite**: Next-generation frontend tooling for a responsive, high-performance UI.
- **Tailwind CSS v4**: Utility-first styling with a custom-built premium design system.
- **Xyflow (React Flow)**: Advanced graph library for the visual drag-and-drop workflow builder.
- **Recharts**: High-quality data visualization for execution analytics.
- **Lucide Icons**: Premium iconography for a consistent aesthetic.

## 🌟 Core Features

### 1. Visual Workflow Studio
- **Drag & Drop**: Build complex logic visually by dragging steps from the library.
- **Custom Nodes**: Tailored UI for Triggers (Webhooks/Schedule) and Actions (Email/Log/HTTP).
- **Auto-Routing**: Real-time connection logic and validation.

### 2. Multi-Tenant Organization Management
- **Team Workspace**: Invite and manage members with Role-Based Access Control (RBAC).
- **SaaS Gating**: Tiered subscription plans (Free, Pro, Enterprise) enforced at the API level.
- **Dashboard Stats**: Visual usage tracking against monthly plan limits.

### 3. Resilient Execution Engine
- **Asynchronous Processing**: Workflows run in background workers to ensure 99.9% API responsiveness.
- **Retry Mechanism**: Failed actions are automatically retried with exponential backoff.
- **Detailed Logging**: Full JSON payload inspection for every execution step.

## 🚀 Getting Started

### 1. Environment Configuration
Copy `.env.example` to `.env` and fill in your Stripe keys if applicable.

### 2. Infrastructure (Docker)
```bash
docker-compose up -d
```

### 3. Backend & Worker Setup
```bash
cd backend
python -m venv venv
# Activate venv: .\venv\Scripts\activate (Windows) or source venv/bin/activate (Unix)
pip install -r requirements.txt
alembic upgrade head

# Start API
uvicorn app.main:app --reload

# Start Worker
celery -A app.worker.tasks.celery_app worker --loglevel=info

# Start Scheduler (Beat)
celery -A app.worker.tasks.celery_app beat --loglevel=info
```

### 4. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 5.Commit History
```bash
git init
git add .
git commit - m initial commit
git branch -M main
git remote add origin (URL)
git push -u origin main
```

## 📈 Scaling & Production
- **Horizontal Scaling**: Celery workers can be scaled independently of the API to handle spikes in execution volume.
- **Database Partitioning**: As `ExecutionLogs` grow, table partitioning by `executed_at` is recommended.
- **Security**: Per-workflow webhook secrets ensure only authorized external events can trigger automations.

---
Built with ❤️ for the Advanced SaaS Assignment.
