import asyncio
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.models.domain import User
from app.core.security import verify_password, get_password_hash

async def debug_check():
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == "admin@example.com"))
        user = result.scalar_one_or_none()
        
        if not user:
            print("Error: admin@example.com NOT found in database!")
            return
            
        print(f"Found user: {user.email}")
        print(f"Hashed password in DB: {user.hashed_password}")
        
        # Test verification
        test_pass = "password123"
        is_valid = verify_password(test_pass, user.hashed_password)
        print(f"Testing verification of 'password123': {is_valid}")
        
        if not is_valid:
            print("Verification failed. Re-hashing and updating...")
            new_hash = get_password_hash(test_pass)
            user.hashed_password = new_hash
            await session.commit()
            print(f"Password updated. New hash: {new_hash}")
            
            # Double check
            is_valid_now = verify_password(test_pass, new_hash)
            print(f"Re-testing verification: {is_valid_now}")

if __name__ == "__main__":
    asyncio.run(debug_check())
