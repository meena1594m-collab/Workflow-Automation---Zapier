import asyncio
import time
from datetime import datetime, timezone, timedelta
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.worker.celery_app import celery_app
from app.db.session import AsyncSessionLocal
from app.models.domain import Workflow, Trigger, TriggerType, ExecutionLog, ExecutionStatus, ActionType
import httpx
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool
from app.core.config import settings

async def execute_workflow_async(execution_id: str, payload: dict):
    engine = create_async_engine(settings.DATABASE_URL, poolclass=NullPool)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        # Fetch execution log
        result = await session.execute(
            select(ExecutionLog).where(ExecutionLog.id == execution_id)
        )
        exec_log = result.scalar_one_or_none()
        
        if not exec_log:
            return "Execution not found"
            
        # Update retry count from Celery
        from celery import current_task
        if current_task and current_task.request.retries > 0:
            exec_log.retries = current_task.request.retries
            await session.commit()
            
        workflow_id = exec_log.workflow_id

        # Fetch workflow and actions
        result = await session.execute(
            select(Workflow).options(selectinload(Workflow.actions)).where(Workflow.id == workflow_id)
        )
        workflow = result.scalar_one_or_none()
        
        if not workflow or not workflow.is_active:
            exec_log.status = ExecutionStatus.FAILED
            exec_log.response = {"error": "Workflow inactive or not found"}
            await session.commit()
            return "Workflow not found or inactive"

        try:
            # Sort actions by order_index
            actions = sorted(workflow.actions, key=lambda a: a.order_index)
            
            # Execute sequentially
            response_data = {"steps": []}
            for action in actions:
                step_result = {"action_id": str(action.id), "type": action.type.value, "status": "success"}
                
                if action.type == ActionType.LOG:
                    print(f"Executing LOG action for workflow {workflow_id}: Payload = {payload}")

                elif action.type == ActionType.WEBHOOK:
                    url = action.config.get("url")

                    print("Webhook action started")
                    print("Webhook URL:", url)
                    print("Payload:", payload)

                    if url:
                        async with httpx.AsyncClient(timeout=30.0) as client:
                            res = await client.post(
                                url,
                                json={
                                    "workflow_id": str(workflow.id),
                                    "execution_id": str(exec_log.id),
                                    "payload": payload
                                }
                            )

                        print("Webhook response status:", res.status_code)
                        print("Webhook response body:", res.text)

                        step_result["status_code"] = res.status_code

                        if res.status_code >= 400:
                            step_result["status"] = "failed"
                            raise Exception(
                                f"Webhook failed with status {res.status_code}"
                            )

                    else:
                        raise Exception("Webhook URL missing")
                # Add Email or other types here...
                
                response_data["steps"].append(step_result)

            exec_log.status = ExecutionStatus.SUCCESS
            exec_log.response = response_data
            
        except Exception as e:
            exec_log.status = ExecutionStatus.FAILED
            exec_log.response = {"error": str(e)}
            # Do NOT re-raise here if we want Celery to NOT retry.
            # BUT we DO want Celery to retry if it fails.
            await session.commit()
            await engine.dispose()
            raise e
            
        finally:
            await session.commit()
            await engine.dispose()
            
        return exec_log.status.value

@celery_app.task(bind=True, max_retries=3)
def run_workflow_execution(self, execution_id: str, payload: dict):
    try:
        result = asyncio.run(execute_workflow_async(execution_id, payload))
        return result
    except Exception as exc:
        self.retry(exc=exc, countdown=2 ** self.request.retries)

async def check_scheduled_workflows_async():
    engine = create_async_engine(settings.DATABASE_URL, poolclass=NullPool)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        # Fetch active workflows with schedule triggers
        result = await session.execute(
            select(Workflow)
            .join(Trigger)
            .where(Workflow.is_active == True, Trigger.type == TriggerType.SCHEDULE)
            .options(selectinload(Workflow.triggers))
        )
        workflows = result.scalars().all()
        
        for wf in workflows:
            # Check last execution
            last_exec_result = await session.execute(
                select(ExecutionLog)
                .where(ExecutionLog.workflow_id == wf.id)
                .order_by(ExecutionLog.executed_at.desc())
                .limit(1)
            )
            last_exec = last_exec_result.scalar_one_or_none()
            
            should_trigger = False
            if not last_exec:
                should_trigger = True
            else:
                # Mock: Trigger every 5 minutes if it's a schedule trigger
                if datetime.now(timezone.utc) - last_exec.executed_at > timedelta(minutes=5):
                    should_trigger = True
            
            if should_trigger:
                print(f"Triggering scheduled workflow: {wf.name} ({wf.id})")
                new_exec = ExecutionLog(workflow_id=wf.id, status=ExecutionStatus.PENDING)
                session.add(new_exec)
                await session.commit()
                await session.refresh(new_exec)
                
                # Dispatch execution task
                run_workflow_execution.delay(str(new_exec.id), {"trigger": "schedule"})
                
    await engine.dispose()

@celery_app.task(name="app.worker.tasks.check_scheduled_workflows")
def check_scheduled_workflows():
    asyncio.run(check_scheduled_workflows_async())
