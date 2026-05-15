import asyncio
import os
import sys

sys.path.append(os.getcwd())

from app.db.session import engine
from sqlalchemy import text

async def check_schema():
    async with engine.connect() as conn:
        # Check tables in PostgreSQL
        res = await conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'"))
        tables = res.fetchall()
        print(f"Tables: {[t[0] for t in tables]}")
        
        for table in [t[0] for t in tables]:
            res = await conn.execute(text(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name='{table}'"))
            cols = res.fetchall()
            print(f"Table {table} columns: {[(c[0], c[1]) for c in cols]}")

if __name__ == "__main__":
    asyncio.run(check_schema())
