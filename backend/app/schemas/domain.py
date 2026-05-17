from datetime import datetime
from typing import Optional, List, Dict, Any
import uuid
from pydantic import BaseModel, EmailStr, ConfigDict
from app.models.domain import PlanType, RoleType, ExecutionStatus, TriggerType, ActionType

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str
    organization_id: Optional[uuid.UUID] = None
    role: RoleType = RoleType.MEMBER

class UserResponse(UserBase):
    id: uuid.UUID
    role: RoleType
    organization_id: uuid.UUID
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class MemberCreate(UserBase):
    password: str
    role: RoleType = RoleType.MEMBER

class MemberInvite(UserBase):
    role: RoleType = RoleType.MEMBER

class MemberUpdate(BaseModel):
    role: RoleType

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class OrganizationBase(BaseModel):
    name: str

class OrganizationCreate(OrganizationBase):
    pass

class OrganizationResponse(OrganizationBase):
    id: uuid.UUID
    plan: PlanType
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class WorkflowBase(BaseModel):
    name: str
    is_active: bool = True
    webhook_slug: Optional[str] = None

class WorkflowCreate(WorkflowBase):
    pass

class WorkflowResponse(WorkflowBase):
    id: uuid.UUID
    organization_id: uuid.UUID
    webhook_secret: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class TriggerBase(BaseModel):
    type: TriggerType
    config: Dict[str, Any] = {}

class TriggerCreate(TriggerBase):
    workflow_id: uuid.UUID

class TriggerResponse(TriggerBase):
    id: uuid.UUID
    workflow_id: uuid.UUID
    model_config = ConfigDict(from_attributes=True)

class ActionBase(BaseModel):
    type: ActionType
    config: Dict[str, Any] = {}
    order_index: int = 0

class ActionCreate(ActionBase):
    workflow_id: uuid.UUID

class ActionResponse(ActionBase):
    id: uuid.UUID
    workflow_id: uuid.UUID
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class ExecutionHistoryItem(BaseModel):
    id: uuid.UUID
    workflow_name: str
    status: ExecutionStatus
    executed_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ExecutionLogResponse(BaseModel):
    id: uuid.UUID
    workflow_id: uuid.UUID
    workflow_name: str
    status: ExecutionStatus
    executed_at: datetime
    retries: int
    response: Optional[Dict[str, Any]] = None
    payload: Optional[Dict[str, Any]] = None
    model_config = ConfigDict(from_attributes=True)

class DashboardStatsResponse(BaseModel):
    plan: PlanType
    workflows_used: int
    workflows_limit: Optional[int]
    executions_used: int
    executions_limit: Optional[int]
    success_count: int
    failed_count: int
    recent_executions: List[ExecutionHistoryItem]

class GlobalExecutionHistoryItem(ExecutionHistoryItem):
    organization_name: str

class AdminStatsResponse(BaseModel):
    total_users: int
    total_organizations: int
    total_workflows: int
    total_executions: int
    recent_executions: List[GlobalExecutionHistoryItem]

class GraphNode(BaseModel):
    id: str
    type: str = "custom"
    data: dict
    position: Optional[Dict[str, float]] = None

class GraphEdge(BaseModel):
    id: str
    source: str
    target: str

class WorkflowGraphUpdate(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    ui_config: Optional[Dict[str, Any]] = None
