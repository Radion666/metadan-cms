"""
Скрипт для инициализации базы данных и создания первого админа.
Запустите: python init_db.py
"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.models import User
from app.database import Base
from app.auth.security import get_password_hash
from app.config import settings
import os

async def init_db():
    """Создание таблиц и первого админа."""
    # Создаем движок (используем SQLite для локальной разработки)
    if settings.ENVIRONMENT == "development":
        db_path = os.path.join(os.path.dirname(__file__), "metadan.db")
        db_url = f"sqlite+aiosqlite:///{db_path}"
    else:
        db_url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg://")
    
    engine = create_async_engine(db_url, echo=True)
    
    # Создаем сессию
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with engine.begin() as conn:
        # Создаем все таблицы
        await conn.run_sync(Base.metadata.create_all)
    
    async with async_session() as session:
        # Проверяем, есть ли админы
        from sqlalchemy import select
        result = await session.execute(select(User).where(User.role == 'admin'))
        admin = result.scalar_one_or_none()
        
        if admin:
            print(f"Админ уже существует: {admin.email}")
        else:
            # Создаем первого админа
            admin_user = User(
                email='admin@metadan.ru',
                username='admin',
                hashed_password=get_password_hash('admin123'),
                role='admin',
                is_active=True
            )
            session.add(admin_user)
            await session.commit()
            print("Создан первый админ:")
            print("  Email: admin@metadan.ru")
            print("  Пароль: admin123")
            print("  ВНИМАНИЕ: Измените пароль после первого входа!")
    
    await engine.dispose()

if __name__ == '__main__':
    asyncio.run(init_db())
