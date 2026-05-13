from app.models.domain import PlanType

PLAN_LIMITS = {
    PlanType.FREE: {
        "max_workflows": 2,
        "max_executions_per_month": 100
    },
    PlanType.PRO: {
        "max_workflows": 10,
        "max_executions_per_month": 10000
    },
    PlanType.ENTERPRISE: {
        "max_workflows": None,
        "max_executions_per_month": None
    }
}
