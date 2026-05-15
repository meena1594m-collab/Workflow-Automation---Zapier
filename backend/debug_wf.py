import asyncio
import os
import sys

sys.path.append(os.getcwd())

from app.db.session import AsyncSessionLocal
from app.models.domain import User, Workflow, Organization
from sqlalchemy import select, func

async def check_marina():
    async with AsyncSessionLocal() as session:
        res = await session.execute(select(Organization).where(Organization.name == "Marina"))
        org = res.scalar_one_or_none()
        if not org:
            print("Org Marina not found")
            return
            
        res = await session.execute(select(Workflow).where(Workflow.organization_id == org.id))
        wfs = res.scalars().all()
        print(f"Org Marina has {len(wfs)} workflows.")

if __name__ == "__main__":
    asyncio.run(check_marina())
