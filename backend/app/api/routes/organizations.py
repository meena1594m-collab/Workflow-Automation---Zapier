from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
import uuid
from app.db.session import get_db
from app.models.domain import Organization, User, RoleType
from app.schemas.domain import OrganizationResponse, OrganizationCreate, DashboardStatsResponse, ExecutionHistoryItem, ExecutionLogResponse, MemberCreate, UserResponse, MemberUpdate, MemberInvite
from app.api.deps import get_current_active_user
from sqlalchemy import func, desc
from datetime import datetime, timezone
from app.models.domain import Workflow, ExecutionLog, ExecutionStatus, PlanType
from app.core.limits import PLAN_LIMITS
from app.core.security import get_password_hash

router = APIRouter()

@router.get("/me", response_model=OrganizationResponse)
async def get_my_organization(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Organization).where(Organization.id == current_user.organization_id))
    org = result.scalar_one_or_none()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org

@router.post("/", response_model=OrganizationResponse)
async def create_organization(
    org_in: OrganizationCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    new_org = Organization(name=org_in.name)
    db.add(new_org)
    await db.commit()
    await db.refresh(new_org)
    
    # Update user's org and promote to ADMIN
    current_user.organization_id = new_org.id
    current_user.role = RoleType.ADMIN
    db.add(current_user)
    await db.commit()
    
    return new_org

@router.get("/me/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch org
    result = await db.execute(select(Organization).where(Organization.id == current_user.organization_id))
    org = result.scalar_one_or_none()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
        
    limits = PLAN_LIMITS.get(org.plan, PLAN_LIMITS[PlanType.FREE])
    
    # Workflows count
    wf_count = await db.scalar(
        select(func.count(Workflow.id)).where(Workflow.organization_id == org.id)
    )
    
    # Calculate start of month
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    exec_stats_query = select(
        func.count(ExecutionLog.id).label('total'),
        func.count(ExecutionLog.id).filter(ExecutionLog.status == ExecutionStatus.SUCCESS).label('success_count'),
        func.count(ExecutionLog.id).filter(ExecutionLog.status == ExecutionStatus.FAILED).label('failed_count')
    ).join(Workflow).where(
        Workflow.organization_id == org.id,
        ExecutionLog.executed_at >= start_of_month
    )
    
    exec_stats = await db.execute(exec_stats_query)
    row = exec_stats.fetchone()
    total_execs = row.total if row else 0
    success_count = row.success_count if row else 0
    failed_count = row.failed_count if row else 0
    
    # Fetch recent history
    history_query = select(
        ExecutionLog.id,
        Workflow.name.label("workflow_name"),
        ExecutionLog.status,
        ExecutionLog.executed_at
    ).join(Workflow).where(
        Workflow.organization_id == org.id
    ).order_by(desc(ExecutionLog.executed_at)).limit(10)
    
    history_result = await db.execute(history_query)
    recent_executions = [
        ExecutionHistoryItem(
            id=r.id,
            workflow_name=r.workflow_name,
            status=r.status,
            executed_at=r.executed_at
        ) for r in history_result.fetchall()
    ]
    
    return DashboardStatsResponse(
        plan=org.plan,
        workflows_used=wf_count or 0,
        workflows_limit=limits["max_workflows"],
        executions_used=total_execs or 0,
        executions_limit=limits["max_executions_per_month"],
        success_count=success_count or 0,
        failed_count=failed_count or 0,
        recent_executions=recent_executions
    )

@router.get("/me/members", response_model=List[UserResponse])
async def get_organization_members(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.organization_id == current_user.organization_id))
    return result.scalars().all()

@router.post("/me/members", response_model=UserResponse)
async def add_organization_member(
    member_in: MemberCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != RoleType.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can add members")
        
    # Check if user already exists
    existing = await db.scalar(select(User).where(User.email == member_in.email))
    if existing:
        raise HTTPException(status_code=400, detail="User already registered")
        
    new_user = User(
        email=member_in.email,
        hashed_password=get_password_hash(member_in.password),
        role=member_in.role,
        organization_id=current_user.organization_id
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

@router.post("/me/invite", response_model=UserResponse)
async def invite_organization_member(
    invite_in: MemberInvite,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Invite a team member to the organization by email.
    """
    if current_user.role != RoleType.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can invite members")
        
    # Check if user already exists
    existing = await db.scalar(select(User).where(User.email == invite_in.email))
    if existing:
        raise HTTPException(status_code=400, detail="User already registered")
        
    # Generate default password for the invitee
    default_password = "password123"
    new_user = User(
        email=invite_in.email,
        hashed_password=get_password_hash(default_password),
        role=invite_in.role,
        organization_id=current_user.organization_id
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

@router.delete("/me/members/{user_id}")
async def remove_organization_member(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != RoleType.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can remove members")
        
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot remove yourself")
        
    user = await db.scalar(select(User).where(User.id == user_id, User.organization_id == current_user.organization_id))
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")
        
    await db.delete(user)
    await db.commit()
    return {"message": "Member removed"}

@router.patch("/me/members/{user_id}", response_model=UserResponse)
async def update_organization_member_role(
    user_id: uuid.UUID,
    member_update: MemberUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != RoleType.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can change roles")
        
    user = await db.scalar(select(User).where(User.id == user_id, User.organization_id == current_user.organization_id))
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")
        
    user.role = member_update.role
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user

from typing import Optional
@router.get("/me/executions", response_model=List[ExecutionLogResponse])
async def get_my_executions(
    status: Optional[str] = None,
    workflow_id: Optional[uuid.UUID] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(
        ExecutionLog.id,
        ExecutionLog.workflow_id,
        Workflow.name.label("workflow_name"),
        ExecutionLog.status,
        ExecutionLog.executed_at,
        ExecutionLog.retries,
        ExecutionLog.response,
        ExecutionLog.payload
    ).join(Workflow).where(Workflow.organization_id == current_user.organization_id)
    
    if status:
        query = query.where(ExecutionLog.status == status)
    if workflow_id:
        query = query.where(ExecutionLog.workflow_id == workflow_id)
    if search:
        from sqlalchemy import cast, String
        search_filter = (
            ExecutionLog.response.cast(String).ilike(f"%{search}%") |
            ExecutionLog.payload.cast(String).ilike(f"%{search}%") |
            Workflow.name.ilike(f"%{search}%")
        )
        query = query.where(search_filter)
        
    query = query.order_by(desc(ExecutionLog.executed_at)).limit(100)
    
    result = await db.execute(query)
    
    return [
        ExecutionLogResponse(
            id=r.id,
            workflow_id=r.workflow_id,
            workflow_name=r.workflow_name,
            status=r.status,
            executed_at=r.executed_at,
            retries=r.retries,
            response=r.response,
            payload=r.payload
        ) for r in result.fetchall()
    ]
