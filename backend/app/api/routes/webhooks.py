from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.domain import Workflow, Organization, PlanType, ExecutionLog
from sqlalchemy.orm import selectinload
import uuid
from sqlalchemy import func
from datetime import datetime, timezone
from app.core.limits import PLAN_LIMITS

router = APIRouter()
public_router = APIRouter()

@router.post("/{workflow_id}/{secret}")
async def receive_webhook(
    workflow_id: uuid.UUID,
    secret: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # 1. Fetch Workflow by ID and Secret
    wf = await db.scalar(
        select(Workflow)
        .options(selectinload(Workflow.organization))
        .where(Workflow.id == workflow_id, Workflow.webhook_secret == secret)
    )
    if not wf or not wf.is_active:
        raise HTTPException(status_code=404, detail="Webhook URL invalid or workflow inactive")

    # 2. Extract JSON payload
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    # 3. Enforce execution limits for org
    limit = PLAN_LIMITS.get(wf.organization.plan, PLAN_LIMITS[PlanType.FREE])["max_executions_per_month"]
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    exec_count = await db.scalar(
        select(func.count(ExecutionLog.id))
        .join(Workflow)
        .where(
            Workflow.organization_id == wf.organization_id,
            ExecutionLog.executed_at >= start_of_month
        )
    )
    
    if limit is not None and exec_count >= limit:
        plan_name = str(wf.organization.plan.value) if hasattr(wf.organization.plan, 'value') else str(wf.organization.plan)
        raise HTTPException(status_code=429, detail=f"Plan limit reached ({plan_name.capitalize()}). Execution blocked.")

    # Create execution log with payload
    exec_log = ExecutionLog(
        workflow_id=wf.id, 
        status="pending",
        payload=payload
    )
    db.add(exec_log)
    await db.commit()
    await db.refresh(exec_log)

    # 4. Dispatch Celery Task
    from app.worker.tasks import run_workflow_execution
    task = run_workflow_execution.delay(str(exec_log.id), payload)
    
    return {"status": "success", "message": "Workflow triggered", "task_id": task.id, "execution_id": exec_log.id}

@router.post("/slug/{slug}")
async def receive_webhook_by_slug(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # 1. Fetch Workflow by Slug
    wf = await db.scalar(
        select(Workflow)
        .options(selectinload(Workflow.organization))
        .where(Workflow.webhook_slug == slug)
    )
    if not wf or not wf.is_active:
        raise HTTPException(status_code=404, detail="Webhook slug invalid or workflow inactive")

    # 2. Extract JSON payload
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    # 3. Enforce execution limits for org
    limit = PLAN_LIMITS.get(wf.organization.plan, PLAN_LIMITS[PlanType.FREE])["max_executions_per_month"]
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    exec_count = await db.scalar(
        select(func.count(ExecutionLog.id))
        .join(Workflow)
        .where(
            Workflow.organization_id == wf.organization_id,
            ExecutionLog.executed_at >= start_of_month
        )
    )
    
    if limit is not None and exec_count >= limit:
        plan_name = str(wf.organization.plan.value) if hasattr(wf.organization.plan, 'value') else str(wf.organization.plan)
        raise HTTPException(status_code=429, detail=f"Plan limit reached ({plan_name.capitalize()}). Execution blocked.")

    # Create execution log with payload
    exec_log = ExecutionLog(
        workflow_id=wf.id, 
        status="pending",
        payload=payload
    )
    db.add(exec_log)
    await db.commit()
    await db.refresh(exec_log)

    # 4. Dispatch Celery Task
    from app.worker.tasks import run_workflow_execution
    task = run_workflow_execution.delay(str(exec_log.id), payload)
    return {"status": "success", "message": "Workflow triggered", "task_id": task.id, "execution_id": exec_log.id}

@public_router.post("/{slug}")
async def receive_public_webhook(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    return await receive_webhook_by_slug(slug, request, db)
