import pytest

@pytest.mark.asyncio
async def test_admin_access_allowed(async_client, auth_headers_admin):
    response = await async_client.get("/api/v1/admin/stats", headers=auth_headers_admin)
    assert response.status_code == 200
    assert "total_users" in response.json()

@pytest.mark.asyncio
async def test_member_access_denied(async_client, auth_headers_member):
    response = await async_client.get("/api/v1/admin/stats", headers=auth_headers_member)
    assert response.status_code == 403
    assert response.json()["detail"] == "Not authorized to access admin panel"

@pytest.mark.asyncio
async def test_unauthenticated_access_denied(async_client):
    response = await async_client.get("/api/v1/admin/stats")
    assert response.status_code == 401
