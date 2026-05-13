import pytest
from app.models.domain import TriggerType, ActionType

@pytest.mark.asyncio
async def test_workflow_creation_and_execution(async_client, auth_headers_member):
    # 1. Create Workflow
    res = await async_client.post("/api/v1/workflows/", json={"name": "Test Workflow Execution"}, headers=auth_headers_member)
    assert res.status_code == 200
    wf_id = res.json()["id"]

    # 2. Add Trigger
    res = await async_client.post(f"/api/v1/workflows/{wf_id}/triggers", json={
        "type": "webhook",
        "config": {"url": "http://test"}
    }, headers=auth_headers_member)
    assert res.status_code == 200

    # 3. Add Action
    res = await async_client.post(f"/api/v1/workflows/{wf_id}/actions", json={
        "type": "email",
        "config": {"to": "test@test.com"},
        "order_index": 0
    }, headers=auth_headers_member)
    assert res.status_code == 200

    # 4. Execute Workflow
    res = await async_client.post(f"/api/v1/workflows/{wf_id}/execute", json={
        "trigger_data": "test payload"
    }, headers=auth_headers_member)
    assert res.status_code == 200
    assert "status" in res.json()
    assert res.json()["status"] == "execution_started"
    
    # 5. Fetch executions to verify it was logged
    res = await async_client.get(f"/api/v1/workflows/{wf_id}/executions", headers=auth_headers_member)
    assert res.status_code == 200
    executions = res.json()
    assert len(executions) == 1
    assert executions[0]["status"] == "pending"
