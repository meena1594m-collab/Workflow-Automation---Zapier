import enum
from datetime import datetime, timezone
import uuid
from typing import Optional, List
from sqlalchemy import String, ForeignKey, DateTime, Enum, JSON, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.db.base_class import Base

class PlanType(str, enum.Enum):
    FREE = "FREE"
    PRO = "PRO"
    ENTERPRISE = "ENTERPRISE"

class RoleType(str, enum.Enum):
    ADMIN = "admin"
    MEMBER = "member"

class ExecutionStatus(str, enum.Enum):
    SUCCESS = "success"
    FAILED = "failed"
    PENDING = "pending"

class TriggerType(str, enum.Enum):
    WEBHOOK = "webhook"
    SCHEDULE = "schedule"
    MANUAL = "manual"

class ActionType(str, enum.Enum):
    EMAIL = "email"
    WEBHOOK = "webhook"
    LOG = "log"

class Organization(Base):
    __tablename__ = "organizations"
    name: Mapped[str] = mapped_column(String(255), index=True)
    plan: Mapped[PlanType] = mapped_column(Enum(PlanType), default=PlanType.FREE)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    users: Mapped[List["User"]] = relationship(back_populates="organization", cascade="all, delete-orphan")
    workflows: Mapped[List["Workflow"]] = relationship(back_populates="organization", cascade="all, delete-orphan")
    subscription: Mapped[Optional["Subscription"]] = relationship(back_populates="organization", uselist=False, cascade="all, delete-orphan")

class User(Base):
    __tablename__ = "users"
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String)
    role: Mapped[RoleType] = mapped_column(Enum(RoleType), default=RoleType.ADMIN)
    organization_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    organization: Mapped["Organization"] = relationship(back_populates="users")

class Workflow(Base):
    __tablename__ = "workflows"
    name: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    organization_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    webhook_secret: Mapped[str] = mapped_column(String(255), default=lambda: uuid.uuid4().hex, server_default='test_secret')
    webhook_slug: Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)
    ui_config: Mapped[dict] = mapped_column(JSON, default=dict, server_default='{}')

    organization: Mapped["Organization"] = relationship(back_populates="workflows")
    triggers: Mapped[List["Trigger"]] = relationship(back_populates="workflow", cascade="all, delete-orphan")
    actions: Mapped[List["Action"]] = relationship(back_populates="workflow", cascade="all, delete-orphan", order_by="Action.order_index")
    executions: Mapped[List["ExecutionLog"]] = relationship(back_populates="workflow", cascade="all, delete-orphan")

class Trigger(Base):
    __tablename__ = "triggers"
    workflow_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workflows.id", ondelete="CASCADE"))
    type: Mapped[TriggerType] = mapped_column(Enum(TriggerType))
    config: Mapped[dict] = mapped_column(JSON, default=dict)

    workflow: Mapped["Workflow"] = relationship(back_populates="triggers")

class Action(Base):
    __tablename__ = "actions"
    workflow_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workflows.id", ondelete="CASCADE"))
    type: Mapped[ActionType] = mapped_column(Enum(ActionType))
    config: Mapped[dict] = mapped_column(JSON, default=dict)
    order_index: Mapped[int] = mapped_column(Integer, default=0)

    workflow: Mapped["Workflow"] = relationship(back_populates="actions")

class ExecutionLog(Base):
    __tablename__ = "execution_logs"
    workflow_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workflows.id", ondelete="CASCADE"))
    status: Mapped[ExecutionStatus] = mapped_column(Enum(ExecutionStatus), default=ExecutionStatus.PENDING)
    response: Mapped[dict] = mapped_column(JSON, default=dict, nullable=True)
    payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=True)
    executed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    retries: Mapped[int] = mapped_column(Integer, default=0, server_default='0')

    workflow: Mapped["Workflow"] = relationship(back_populates="executions")

class Subscription(Base):
    __tablename__ = "subscriptions"
    organization_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), unique=True)
    plan: Mapped[PlanType] = mapped_column(Enum(PlanType), default=PlanType.FREE)
    status: Mapped[str] = mapped_column(String, default="active")
    stripe_subscription_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    organization: Mapped["Organization"] = relationship(back_populates="subscription")
