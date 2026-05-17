"""Seed documents from content/documents/*.md into the database."""
import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from app.models import Document
from app.database import Base
from app.config import settings

# Документы для импорта
SEED_DOCUMENTS = {
    "terms": {
        "title": "Пользовательское соглашение",
        "category": "legal",
    },
    "privacy": {
        "title": "Политика конфиденциальности",
        "category": "legal",
    },
    "legal": {
        "title": "Юридическая информация",
        "category": "legal",
    },
}


async def seed():
    engine = create_async_engine(settings.DATABASE_URL, echo=True)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    # Убеждаемся, что таблицы созданы
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as session:
        for slug, meta in SEED_DOCUMENTS.items():
            # Проверяем, существует ли документ
            result = await session.execute(select(Document).where(Document.slug == slug))
            existing = result.scalar_one_or_none()
            if existing:
                print(f"  Документ '{slug}' уже существует (пропуск)")
                continue

            # Читаем MD файл
            content_dir = os.path.join(os.path.dirname(__file__), "..", "content", "documents")
            md_path = os.path.join(content_dir, f"{slug}.md")

            if not os.path.exists(md_path):
                print(f"  Файл {md_path} не найден (пропуск)")
                continue

            with open(md_path, "r", encoding="utf-8") as f:
                content = f.read()

            doc = Document(
                slug=slug,
                title=meta["title"],
                content=content,
                category=meta["category"],
                is_published=True,
                version=1,
            )
            session.add(doc)
            print(f"  Создан документ: {slug} — {meta['title']}")

        await session.commit()

    await engine.dispose()
    print("Seed завершён!")


if __name__ == "__main__":
    asyncio.run(seed())