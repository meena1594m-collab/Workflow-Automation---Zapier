import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Workflow SaaS"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "workflow_saas"
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/workflow_saas"
    
    REDIS_URL: str = "redis://localhost:6379/0"
    
    SECRET_KEY: str = "my_super_secret_jwt_key_here_for_dev"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    
    STRIPE_API_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    
    FRONTEND_URL: str = "http://localhost:5173"
    
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding='utf-8', extra='ignore')

settings = Settings()
