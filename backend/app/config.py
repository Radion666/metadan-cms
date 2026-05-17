from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Database — PostgreSQL or SQLite (auto-detect by URL prefix)
    # PostgreSQL: postgresql+asyncpg://user:pass@host:port/db
    # SQLite:     sqlite+aiosqlite:///./metadan.db
    DATABASE_URL: str = "sqlite+aiosqlite:///./metadan.db"
    
    # JWT
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"
    
    # Environment
    ENVIRONMENT: str = "development"
    
    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
    
    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()