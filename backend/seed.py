import asyncio
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.models.domain import User, Organization, PlanType, RoleType
from app.core.security import get_password_hash

async def seed_db():
    async with AsyncSessionLocal() as session:
        # Check if organization exists
        result = await session.execute(select(Organization).where(Organization.name == "Default Organization"))
        org = result.scalar_one_or_none()
        
        if not org:
            print("Creating default organization...")
            org = Organization(name="Default Organization", plan=PlanType.FREE)
            session.add(org)
            await session.commit()
            await session.refresh(org)
        
        # Check if user exists
        result = await session.execute(select(User).where(User.email == "admin@example.com"))
        user = result.scalar_one_or_none()
        
        if not user:
            print("Creating default admin user...")
            user = User(
                email="admin@example.com",
                hashed_password=get_password_hash("password123"),
                role=RoleType.ADMIN,
                organization_id=org.id
            )
            session.add(user)
            await session.commit()
            print("Admin user created successfully!")
        else:
            print("Admin user already exists.")

if __name__ == "__main__":
    asyncio.run(seed_db())
