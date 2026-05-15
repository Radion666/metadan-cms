from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.config import settings
import os

# Create async engine
# Используем SQLite для локальной разработки
if settings.ENVIRONMENT == "development":
    # SQLite для локальной разработки
    db_path = os.path.join(os.path.dirname(__file__), "..", "metadan.db")
    db_url = f"sqlite+aiosqlite:///{db_path}"
else:
    # PostgreSQL для продакшена
    db_url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg://")

engine = create_async_engine(
    db_url,
    echo=settings.ENVIRONMENT == "development",
    future=True
)

# Create async session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Base class for models
Base = declarative_base()


# Dependency to get database session
async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
