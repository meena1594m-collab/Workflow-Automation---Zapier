import pytest
import uuid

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

@pytest.mark.asyncio
async def test_get_users_me(async_client, auth_headers_member, test_user_member):
    response = await async_client.get("/api/v1/auth/me", headers=auth_headers_member)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == test_user_member.email
    assert data["role"] == test_user_member.role

@pytest.mark.asyncio
async def test_get_all_users(async_client, test_user_member, test_user_admin):
    response = await async_client.get("/api/v1/auth/users")
    assert response.status_code == 200
    users = response.json()
    assert len(users) >= 2
    emails = [u["email"] for u in users]
    assert test_user_member.email in emails
    assert test_user_admin.email in emails

@pytest.mark.asyncio
async def test_invite_member_success(async_client, auth_headers_admin):
    email = f"invited_{uuid.uuid4()}@test.com"
    response = await async_client.post(
        "/api/v1/organizations/me/invite",
        json={"email": email, "role": "member"},
        headers=auth_headers_admin
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == email
    assert data["role"] == "member"

@pytest.mark.asyncio
async def test_invite_member_unauthorized(async_client, auth_headers_member):
    email = f"invited_{uuid.uuid4()}@test.com"
    response = await async_client.post(
        "/api/v1/organizations/me/invite",
        json={"email": email, "role": "member"},
        headers=auth_headers_member
    )
    assert response.status_code == 403

