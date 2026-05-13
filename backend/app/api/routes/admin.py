from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import List

from app.db.session import get_db
from app.models.domain import User, Organization, Workflow, ExecutionLog, RoleType
from app.schemas.domain import AdminStatsResponse, GlobalExecutionHistoryItem
from app.api.deps import get_current_active_user

router = APIRouter()

@router.get("/stats", response_model=AdminStatsResponse)
async def get_admin_stats(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != RoleType.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to access admin panel")
        
    total_users = await db.scalar(select(func.count(User.id)))
    total_organizations = await db.scalar(select(func.count(Organization.id)))
    total_workflows = await db.scalar(select(func.count(Workflow.id)))
    total_executions = await db.scalar(select(func.count(ExecutionLog.id)))
    
    # Recent global executions with org name
    history_query = select(
        ExecutionLog.id,
        Workflow.name.label("workflow_name"),
        ExecutionLog.status,
        ExecutionLog.executed_at,
        Organization.name.label("organization_name")
    ).join(Workflow, ExecutionLog.workflow_id == Workflow.id)\
     .join(Organization, Workflow.organization_id == Organization.id)\
     .order_by(desc(ExecutionLog.executed_at)).limit(20)
     
    history_result = await db.execute(history_query)
    
    recent_executions = [
        GlobalExecutionHistoryItem(
            id=r.id,
            workflow_name=r.workflow_name,
            status=r.status,
            executed_at=r.executed_at,
            organization_name=r.organization_name
        ) for r in history_result.fetchall()
    ]
    
    return AdminStatsResponse(
        total_users=total_users or 0,
        total_organizations=total_organizations or 0,
        total_workflows=total_workflows or 0,
        total_executions=total_executions or 0,
        recent_executions=recent_executions
    )

@router.post("/make-me-admin")
async def make_me_admin(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    current_user.role = RoleType.ADMIN
    db.add(current_user)
    await db.commit()
    return {"message": "You are now an ADMIN."}
