import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.main import app
from app.db.session import get_db
from app.core.config import settings
from app.models.domain import User, RoleType, PlanType, Organization
import uuid
from app.core.security import create_access_token
from datetime import timedelta
from sqlalchemy.pool import NullPool

# We will use the existing DATABASE_URL but wrap tests in transaction rollbacks.
engine = create_async_engine(settings.DATABASE_URL, echo=False, poolclass=NullPool)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

@pytest_asyncio.fixture()
async def db_session():
    async with AsyncSessionLocal() as session:
        yield session

@pytest_asyncio.fixture(autouse=True)
async def override_get_db(db_session):
    app.dependency_overrides[get_db] = lambda: db_session
    yield
    app.dependency_overrides.clear()

@pytest_asyncio.fixture()
async def async_client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client

@pytest_asyncio.fixture()
async def test_org():
    async with AsyncSessionLocal() as session:
        org = Organization(name="Test Org", plan=PlanType.FREE)
        session.add(org)
        await session.commit()
        await session.refresh(org)
        return org

@pytest_asyncio.fixture()
async def test_user_member(test_org):
    async with AsyncSessionLocal() as session:
        user = User(
            email=f"member_{uuid.uuid4()}@test.com",
            hashed_password="hashed",
            role=RoleType.MEMBER,
            organization_id=test_org.id
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return user

@pytest_asyncio.fixture()
async def test_user_admin(test_org):
    async with AsyncSessionLocal() as session:
        user = User(
            email=f"admin_{uuid.uuid4()}@test.com",
            hashed_password="hashed",
            role=RoleType.ADMIN,
            organization_id=test_org.id
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return user

@pytest.fixture
def auth_headers_member(test_user_member):
    token = create_access_token(subject=test_user_member.email, expires_delta=timedelta(minutes=15))
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def auth_headers_admin(test_user_admin):
    token = create_access_token(subject=test_user_admin.email, expires_delta=timedelta(minutes=15))
    return {"Authorization": f"Bearer {token}"}
