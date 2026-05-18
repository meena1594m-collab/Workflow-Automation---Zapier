from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload
from typing import List
import uuid
from app.db.session import get_db
from app.models.domain import Workflow, User, Organization, Trigger, Action, PlanType, ExecutionLog
from app.schemas.domain import WorkflowResponse, WorkflowCreate, TriggerCreate, TriggerResponse, ActionCreate, ActionResponse, WorkflowGraphUpdate, ExecutionLogResponse
from app.api.deps import get_current_active_user
from sqlalchemy import func
from datetime import datetime, timezone
from app.core.limits import PLAN_LIMITS

router = APIRouter()

@router.get("/", response_model=List[WorkflowResponse])
async def get_workflows(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Workflow).where(Workflow.organization_id == current_user.organization_id))
    return result.scalars().all()

@router.patch("/{workflow_id}", response_model=WorkflowResponse)
async def update_workflow(
    workflow_id: uuid.UUID,
    workflow_in: dict,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    if "is_active" in workflow_in:
        wf.is_active = workflow_in["is_active"]
    if "name" in workflow_in:
        wf.name = workflow_in["name"]
    if "webhook_slug" in workflow_in:
        wf.webhook_slug = workflow_in["webhook_slug"]
        
    await db.commit()
    await db.refresh(wf)
    return wf

@router.post("/", response_model=WorkflowResponse)
async def create_workflow(
    workflow_in: WorkflowCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch user's organization to check plan
    org = await db.scalar(select(Organization).where(Organization.id == current_user.organization_id))
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found. Please contact support.")
        
    limit = PLAN_LIMITS.get(org.plan, PLAN_LIMITS[PlanType.FREE])["max_workflows"]
    
    # Count current workflows
    wf_count = await db.scalar(
        select(func.count(Workflow.id)).where(Workflow.organization_id == current_user.organization_id)
    )
    
    if limit is not None and wf_count >= limit:
        plan_name = str(org.plan.value) if hasattr(org.plan, 'value') else str(org.plan)
        raise HTTPException(status_code=403, detail=f"Plan limit reached. {plan_name.capitalize()} plan allows max {limit} workflows.")
    
    new_workflow = Workflow(
        name=workflow_in.name,
        is_active=workflow_in.is_active,
        webhook_slug=workflow_in.webhook_slug,
        organization_id=current_user.organization_id
    )
    db.add(new_workflow)
    await db.commit()
    await db.refresh(new_workflow)
    return new_workflow

@router.post("/{workflow_id}/triggers", response_model=TriggerResponse)
async def add_trigger(
    workflow_id: uuid.UUID,
    trigger_in: TriggerCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify workflow belongs to org
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    new_trigger = Trigger(workflow_id=workflow_id, type=trigger_in.type, config=trigger_in.config)
    db.add(new_trigger)
    await db.commit()
    await db.refresh(new_trigger)
    return new_trigger

@router.post("/{workflow_id}/actions", response_model=ActionResponse)
async def add_action(
    workflow_id: uuid.UUID,
    action_in: ActionCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    new_action = Action(workflow_id=workflow_id, type=action_in.type, config=action_in.config, order_index=action_in.order_index)
    db.add(new_action)
    await db.commit()
    await db.refresh(new_action)
    return new_action

@router.post("/{workflow_id}/execute")
async def execute_workflow(
    workflow_id: uuid.UUID,
    payload: dict = {},
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    # Fetch user's organization to check plan
    org = await db.scalar(select(Organization).where(Organization.id == current_user.organization_id))
    limit = PLAN_LIMITS.get(org.plan, PLAN_LIMITS[PlanType.FREE])["max_executions_per_month"]
    
    # Calculate start of current month
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Count executions this month
    exec_count = await db.scalar(
        select(func.count(ExecutionLog.id))
        .join(Workflow)
        .where(
            Workflow.organization_id == current_user.organization_id,
            ExecutionLog.executed_at >= start_of_month
        )
    )
    
    if limit is not None and exec_count >= limit:
        plan_name = str(org.plan.value) if hasattr(org.plan, 'value') else str(org.plan)
        raise HTTPException(status_code=403, detail=f"Plan limit reached. {plan_name.capitalize()} plan allows max {limit} executions per month.")
    
    # Create execution log
    exec_log = ExecutionLog(workflow_id=workflow_id, status="pending", payload=payload)
    db.add(exec_log)
    await db.commit()
    await db.refresh(exec_log)

    # Import celery task and dispatch
    from app.worker.tasks import run_workflow_execution
    
    # Send to background worker
    task = run_workflow_execution.delay(str(exec_log.id), payload)
    
    return {"message": "Execution started", "task_id": task.id, "execution_id": exec_log.id}

@router.post("/{workflow_id}/executions/{execution_id}/retry")
async def retry_execution(
    workflow_id: uuid.UUID,
    execution_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    exec_log = await db.scalar(select(ExecutionLog).where(ExecutionLog.id == execution_id, ExecutionLog.workflow_id == workflow_id))
    if not exec_log:
        raise HTTPException(status_code=404, detail="Execution log not found")
        
    # Reset status and increment retries
    exec_log.status = "pending"
    exec_log.retries += 1
    await db.commit()
    
    from app.worker.tasks import run_workflow_execution
    # Use saved payload if available
    task = run_workflow_execution.delay(str(exec_log.id), exec_log.payload or {})
    
    return {"message": "Retry triggered", "task_id": task.id}

@router.post("/{workflow_id}/rotate-secret")
async def rotate_workflow_secret(
    workflow_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    wf.webhook_secret = uuid.uuid4().hex
    await db.commit()
    return {"message": "Secret rotated", "new_secret": wf.webhook_secret}

@router.put("/{workflow_id}/graph")
async def update_workflow_graph(
    workflow_id: uuid.UUID,
    graph_in: WorkflowGraphUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    # Delete existing triggers and actions
    from sqlalchemy import delete
    await db.execute(delete(Trigger).where(Trigger.workflow_id == workflow_id))
    await db.execute(delete(Action).where(Action.workflow_id == workflow_id))
    
    # Save ui_config
    wf.ui_config = {
        "nodes": [n.model_dump() for n in graph_in.nodes],
        "edges": [e.model_dump() for e in graph_in.edges]
    }
    
    # Save new graph to relational tables for execution engine
    # We sort nodes by their Y position or use edges to determine order.
    # For now, let's just use the order of nodes in the list.
    
    for idx, node in enumerate(graph_in.nodes):
        if node.type == 'triggerNode':
            from app.core.config import settings
            webhook_url = f"{settings.FRONTEND_URL.replace('5173', '8000')}/api/v1/webhooks/{workflow_id}/{wf.webhook_secret}"
            new_trigger = Trigger(workflow_id=workflow_id, type="webhook", config={"url": webhook_url, "label": node.data.get('label')})
            db.add(new_trigger)
        else:
            # It's an action
            # Map frontend types to backend types
            act_type = "log"
            if "email" in node.data.get('label', '').lower() or node.data.get('actionType') == 'email':
                act_type = "email"
            elif "webhook" in node.data.get('label', '').lower() or node.data.get('actionType') == 'webhook':
                act_type = "webhook"
                
            new_action = Action(
                workflow_id=workflow_id, 
                type=act_type, 
                config=node.data, # Store all node data as config
                order_index=idx
            )
            db.add(new_action)
            
    await db.commit()
    return {"message": "Graph saved successfully"}

@router.get("/{workflow_id}/graph", response_model=WorkflowGraphUpdate)
async def get_workflow_graph(
    workflow_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(select(Workflow).options(selectinload(Workflow.triggers), selectinload(Workflow.actions)).where(Workflow.id == workflow_id, Workflow.organization_id == current_user.organization_id))
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    if wf.ui_config and "nodes" in wf.ui_config:
        # Return saved graph
        return wf.ui_config
        
    # Fallback for old workflows
    nodes = []
    edges = []
    
    from app.core.config import settings
    webhook_url = f"{settings.FRONTEND_URL.replace('5173', '8000')}/api/v1/webhooks/{workflow_id}/{wf.webhook_secret}"
    
    trigger_node = {
        "id": "trigger_1",
        "type": "triggerNode",
        "position": {"x": 250, "y": 100},
        "data": {
            "label": "Incoming Webhook",
            "webhookUrl": webhook_url
        }
    }
    nodes.append(trigger_node)
    
    sorted_actions = sorted(wf.actions, key=lambda a: a.order_index)
    last_id = "trigger_1"
    
    for idx, action in enumerate(sorted_actions):
        act_id = f"action_{idx+1}"
        nodes.append({
            "id": act_id,
            "type": "actionNode",
            "position": {"x": 250, "y": 250 + (idx * 150)},
            "data": {
                "label": action.config.get("label", f"Action {idx+1}")
            }
        })
        edges.append({
            "id": f"e-{last_id}-{act_id}",
            "source": last_id,
            "target": act_id
        })
        last_id = act_id
        
    return {"nodes": nodes, "edges": edges}

@router.delete("/{workflow_id}")
async def delete_workflow(
    workflow_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Delete a workflow by ID.
    """
    wf = await db.scalar(
        select(Workflow).where(
            Workflow.id == workflow_id, 
            Workflow.organization_id == current_user.organization_id
        )
    )
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    await db.delete(wf)
    await db.commit()
    return {"message": "Workflow deleted successfully"}

@router.get("/{workflow_id}/logs", response_model=List[ExecutionLogResponse])
async def get_workflow_logs(
    workflow_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    wf = await db.scalar(
        select(Workflow).where(
            Workflow.id == workflow_id,
            Workflow.organization_id == current_user.organization_id
        )
    )
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    query = select(
        ExecutionLog.id,
        ExecutionLog.workflow_id,
        Workflow.name.label("workflow_name"),
        ExecutionLog.status,
        ExecutionLog.executed_at,
        ExecutionLog.retries,
        ExecutionLog.response,
        ExecutionLog.payload
    ).join(Workflow).where(
        ExecutionLog.workflow_id == workflow_id
    ).order_by(desc(ExecutionLog.executed_at))
    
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


