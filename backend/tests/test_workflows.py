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
        "workflow_id": wf_id,
        "type": "webhook",
        "config": {"url": "http://test"}
    }, headers=auth_headers_member)
    assert res.status_code == 200

    # 3. Add Action
    res = await async_client.post(f"/api/v1/workflows/{wf_id}/actions", json={
        "workflow_id": wf_id,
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
    assert "message" in res.json()
    assert res.json()["message"] == "Execution started"
    
    # 5. Fetch executions to verify it was logged
    res = await async_client.get(f"/api/v1/organizations/me/executions?workflow_id={wf_id}", headers=auth_headers_member)
    assert res.status_code == 200
    executions = res.json()
    assert len(executions) == 1
    assert executions[0]["status"] == "pending"

@pytest.mark.asyncio
async def test_delete_workflow(async_client, auth_headers_member):
    # 1. Create Workflow
    res = await async_client.post("/api/v1/workflows/", json={"name": "Workflow to Delete"}, headers=auth_headers_member)
    assert res.status_code == 200
    wf_id = res.json()["id"]

    # 2. Delete Workflow
    delete_res = await async_client.delete(f"/api/v1/workflows/{wf_id}", headers=auth_headers_member)
    assert delete_res.status_code == 200
    assert delete_res.json()["message"] == "Workflow deleted successfully"

    # 3. Verify it is not in the list of workflows
    list_res = await async_client.get("/api/v1/workflows/", headers=auth_headers_member)
    assert list_res.status_code == 200
    workflow_ids = [w["id"] for w in list_res.json()]
    assert wf_id not in workflow_ids

