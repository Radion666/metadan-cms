"""Seed blog posts into the database."""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from app.models.blog import BlogPost
from app.database import Base
from app.config import settings

SEED_POSTS = [
    {
        "slug": "canvas-effects-deep-dive",
        "title": "Canvas-эффекты: погружение в мир интерактивной графики",
        "subtitle": "Как мы создаём живые визуализации на чистом JavaScript",
        "content": """## Введение

Canvas-эффекты — одна из самых впечатляющих возможностей современного веба. В этой статье мы разберём, как создаются интерактивные визуализации, которые вы видите на главной странице нашего сайта.

## Что такое Canvas API?

Canvas API — это встроенный в браузер интерфейс для рисования 2D-графики. Он позволяет:

- **Рисовать фигуры** — линии, прямоугольники, круги, кривые
- **Работать с изображениями** — загрузка, трансформация, композитинг
- **Анимировать** — покадровая отрисовка через `requestAnimationFrame`
- **Реагировать на ввод** — мышь, тач, клавиатура

## Принципы наших эффектов

### 1. Производительность прежде всего

Каждый наш эффект оптимизирован для работы на 60 FPS. Мы используем:

```javascript
function animate() {
    ctx.clearRect(0, 0, width, height);
    // Рисуем только видимую часть
    drawParticles();
    requestAnimationFrame(animate);
}
```

### 2. Адаптивность

Все эффекты автоматически масштабируются под размер окна. Мы используем `ResizeObserver` для отслеживания изменений.

### 3. Интерактивность

Эффекты реагируют на движения мыши, создавая ощущение «живого» интерфейса.

## Примеры наших эффектов

### Аналитика — эффект сетки

Первый слайд использует сетку точек, которые реагируют на курсор. Каждая точка связана с соседями линиями, создавая динамическую сетку.

### Архитектура — волны

Второй эффект имитирует волновую поверхность, подчёркивая архитектурный подход к разработке.

## Заключение

Canvas-эффекты — мощный инструмент для создания запоминающегося пользовательского опыта. Они превращают обычную страницу в интерактивный интерфейс, который хочется исследовать.

> Хотите такой эффект на своём сайте? [Обсудить проект](/)
""",
        "cover_type": "canvas",
        "cover_value": "canvas_1",
        "cover_title": "Canvas-эффекты",
        "excerpt": "Разбираем, как создаются интерактивные визуализации на чистом JavaScript и Canvas API.",
        "category": "tech",
        "tags": ["canvas", "javascript", "визуализация", "frontend"],
        "is_published": True,
    },
    {
        "slug": "postgresql-async-python",
        "title": "PostgreSQL + async Python: современный стек для высоконагруженных приложений",
        "subtitle": "Почему мы выбрали asyncpg и SQLAlchemy 2.0",
        "content": """## Почему PostgreSQL?

PostgreSQL — самая мощная开放-source реляционная СУБД. Она предлагает:

- **JSONB** — нативная поддержка JSON с индексами
- **Полное соответствие ACID** — надёжность данных
- **Расширяемость** — пользовательские типы, функции, индексы
- **Производительность** — продвинутый планировщик запросов

## Async Python + asyncpg

Traditionally Python работал с БД синхронно. С появлением `async/await` всё изменилось.

### Сравнение подходов

| Подход | Библиотека | Скорость | Блокировка |
|--------|-----------|----------|------------|
| Sync | psycopg2 | Базовая | Да |
| Sync | psycopg3 | Хорошая | Да |
| Async | asyncpg | Отличная | Нет |
| Async | aiosqlite | Базовая | Нет |

### Наша конфигурация

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

engine = create_async_engine(
    "postgresql+asyncpg://user:pass@localhost/db",
    pool_size=20,
    max_overflow=10,
    pool_pre_ping=True,
)
```

## SQLAlchemy 2.0 + Async

SQLAlchemy 2.0 полностью переписала async-поддержку:

```python
async with AsyncSessionLocal() as session:
    result = await session.execute(
        select(BlogPost).where(BlogPost.is_published == True)
    )
    posts = result.scalars().all()
```

## Заключение

Стек **FastAPI + SQLAlchemy 2.0 + asyncpg + PostgreSQL** — это современное, быстрое и надёжное решение для веб-приложений любой сложности.
""",
        "cover_type": "none",
        "cover_value": None,
        "cover_title": None,
        "excerpt": "Разбираем, почему мы выбрали asyncpg и SQLAlchemy 2.0 для работы с PostgreSQL в Metadan CMS.",
        "category": "tech",
        "tags": ["postgresql", "python", "async", "fastapi", "бэкенд"],
        "is_published": True,
    },
    {
        "slug": "engineering-culture",
        "title": "Инженерная культура: как мы строим процессы в Metadan",
        "subtitle": "О Code Review, CI/CD и внимании к деталям",
        "content": """## Что такое инженерная культура?

Инженерная культура — это не просто правила. Это способ мышления, который определяет:

1. **Как мы пишем код** — чистый, самодокументирующий, типизированный
2. **Как мы работаем вместе** — Code Review, парное программирование
3. **Как мы доставляем** — CI/CD, автоматизация,_monitoring

## Наши принципы

### Качество прежде скорости

Каждый PR проходит обязательный Code Review. Мы не спешим в ущерб качеству.

### Автоматизация всего

Если что-то можно автоматизировать — мы это автоматизируем:

- **Линтеры** — ESLint для фронтенда, ruff для бэкенда
- **Типизация** — strict mode в TypeScript, mypy для Python
- **Тесты** — Vitest на фронтенде, pytest на бэкенде

### Документация как код

Мы верим, что код должен быть самодокументируемым. Но когда нужна документация — она лежит рядом с кодом, а не в отдельной wiki.

## Инструменты

| Задача | Инструмент |
|--------|-----------|
| VCS | Git |
| CI/CD | GitHub Actions |
| Контейнеры | Docker |
| Мониторинг | Собственное решение |

## Заключение

Инженерная культура — это инвестиция. Она окупается снижением технического долга и увеличением скорости разработки в долгосрочной перспективе.
""",
        "cover_type": "none",
        "cover_value": None,
        "cover_title": None,
        "excerpt": "О Code Review, CI/CD и внимании к деталям — как мы строим инженерные процессы в Metadan.",
        "category": "business",
        "tags": ["культура", "процессы", "CI/CD", "code review"],
        "is_published": True,
    },
]


async def seed():
    engine = create_async_engine(settings.DATABASE_URL, echo=True)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    # Убеждаемся, что таблицы созданы
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as session:
        for post_data in SEED_POSTS:
            # Проверяем, существует ли пост
            result = await session.execute(select(BlogPost).where(BlogPost.slug == post_data["slug"]))
            existing = result.scalar_one_or_none()
            if existing:
                print(f"  Пост '{post_data['slug']}' уже существует (пропуск)")
                continue

            post = BlogPost(**post_data)
            session.add(post)
            print(f"  Создан пост: {post_data['slug']} — {post_data['title']}")

        await session.commit()

    await engine.dispose()
    print("Seed блога завершён!")


if __name__ == "__main__":
    asyncio.run(seed())