import pytest
from app.models.domain import PlanType

@pytest.mark.asyncio
async def test_free_tier_workflow_limit(async_client, auth_headers_member, test_org, db_session):
    # Free tier max workflows is 2
    # Create 2 workflows
    for i in range(2):
        res = await async_client.post("/api/v1/workflows/", json={"name": f"Workflow {i}"}, headers=auth_headers_member)
        assert res.status_code == 200

    # 3rd should fail
    res = await async_client.post("/api/v1/workflows/", json={"name": "Workflow 3"}, headers=auth_headers_member)
    assert res.status_code == 403
    assert "allows max 2 workflows" in res.json()["detail"]


@pytest.mark.asyncio
async def test_pro_tier_bypasses_free_limit(async_client, auth_headers_member, test_org, db_session):
    # Upgrade org to PRO
    test_org.plan = PlanType.PRO
    db_session.add(test_org)
    await db_session.commit()
    
    # Create 3 workflows
    for i in range(3):
        res = await async_client.post("/api/v1/workflows/", json={"name": f"Workflow {i}"}, headers=auth_headers_member)
        assert res.status_code == 200
