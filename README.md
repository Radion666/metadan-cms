# Metadan CMS

Система управления контентом с админ-панелью.

## Быстрый старт (локально)

Самый простой способ запустить проект - локально с Python 3.11.

### Требования:
- **Python 3.11** - [Скачать с python.org](https://www.python.org/downloads/release/python-3119/)
- **Node.js 20+** - [Скачать с nodejs.org](https://nodejs.org/)

### Запуск Backend:

```powershell
cd backend

# Создать виртуальное окружение
python -m venv venv
venv\Scripts\activate

# Установить зависимости
pip install -r requirements.txt

# Создать .env файл
copy .env.example .env

# Инициализировать базу данных и создать админа
python init_db.py

# Запустить сервер
python run.py
```

### Запуск Frontend (в новом терминале):

```powershell
cd frontend

# Установить зависимости
npm install

# Запустить dev сервер
npm run dev
```

### Доступ к сервисам:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000
- **API документация:** http://localhost:8000/docs

### Данные для входа:
- **Email:** admin@metadan.ru
- **Пароль:** admin123

> ⚠️ **Важно:** После первого входа обязательно измените пароль админа!

## Стек технологий

### Backend
- **FastAPI** - веб-фреймворк
- **SQLAlchemy** (async) - ORM
- **PostgreSQL** - база данных
- **Pydantic** - валидация данных
- **JWT** - аутентификация

### Frontend
- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Vite** - сборщик
- **React Router** - маршрутизация

## Запуск с Docker (для продакшена)

Для продакшена можно использовать Docker с PostgreSQL:

```powershell
docker-compose up -d
```

## Структура проекта

```
metadan_vps/
├── backend/                 # Backend (FastAPI)
│   ├── app/
│   │   ├── api/            # API роуты
│   │   │   ├── auth.py     # Аутентификация
│   │   │   └── admin.py    # Админ-панель
│   │   ├── auth/           # Модуль аутентификации
│   │   │   ├── security.py
│   │   │   └── dependencies.py
│   │   ├── models/         # Модели БД
│   │   │   ├── user.py
│   │   │   └── activity_log.py
│   │   ├── schemas/        # Pydantic схемы
│   │   │   ├── user.py
│   │   │   └── activity_log.py
│   │   ├── config.py       # Конфигурация
│   │   ├── database.py     # Подключение к БД
│   │   └── main.py         # Точка входа
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/               # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layouts/    # Компоненты layouts
│   │   │   │   └── AdminLayout.tsx
│   │   │   └── ui/         # UI компоненты
│   │   │       ├── Icons.tsx
│   │   │       ├── ProtectedRoute.tsx
│   │   │       └── AdminRoute.tsx
│   │   ├── contexts/       # React Context
│   │   │   └── AuthContext.tsx
│   │   ├── lib/            # Утилиты
│   │   │   └── api.ts
│   │   ├── pages/          # Страницы
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   └── admin/
│   │   │       ├── DashboardPage.tsx
│   │   │       ├── UsersPage.tsx
│   │   │       └── ActivityLogsPage.tsx
│   │   ├── types/          # TypeScript типы
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Установка и запуск

### ⚠️ Важно: Рекомендуемый способ - Docker

На Windows локальная установка Python-пакетов может требовать дополнительных инструментов:
- **Microsoft Visual C++ 14.0 Build Tools** для компиляции asyncpg
- **Rust компилятор** для pydantic-core

Поэтому **настоятельно рекомендуется использовать Docker** - это самый простой и надежный способ запуска.

### Запуск с Docker (рекомендуется)

```bash
# Клонировать репозиторий
git clone <repository-url>
cd metadan_vps

# Запустить все сервисы
docker-compose up -d

# Остановить сервисы
docker-compose down
```

### Локальная разработка

#### Требования для Windows

Для локальной разработки вам понадобятся:

1. **Python 3.11** (НЕ используйте 3.12+ или 3.14 - для них нет готовых пакетов)
   - Скачайте с: https://www.python.org/downloads/release/python-3119/
   - При установке поставьте галочку "Add Python to PATH"

2. **Node.js 20+** (для frontend)
   - Скачайте с: https://nodejs.org/

> **Примечание:** Для локальной разработки используется SQLite (встроенная база данных), PostgreSQL не требуется!

#### Backend

**Windows:**
```bash
cd backend

# Создать виртуальное окружение
python -m venv venv
venv\Scripts\activate

# Установить зависимости
pip install -r requirements.txt

# Создать .env файл
copy .env.example .env

# Инициализировать базу данных и создать админа
python init_db.py

# Запустить сервер
python run.py
```

> **Примечание:** База данных SQLite создается автоматически в файле `metadan.db`

**Linux/Mac:**
```bash
cd backend

# Создать виртуальное окружение
python3 -m venv venv
source venv/bin/activate

# Установить зависимости
pip install -r requirements.txt

# Создать .env файл
cp .env.example .env
# Отредактировать .env с вашими настройками

# Инициализировать базу данных и создать админа
python3 init_db.py

# Запустить сервер
python3 run.py
```

Backend будет доступен по адресу: http://localhost:8000

API документация: http://localhost:8000/docs

#### Frontend

```bash
cd frontend

# Установить зависимости
npm install

# Запустить dev сервер
npm run dev
```

Frontend будет доступен по адресу: http://localhost:5173

## API Эндпоинты

### Аутентификация
- `POST /api/auth/register` - Регистрация пользователя
- `POST /api/auth/login` - Вход в систему
- `GET /api/auth/me` - Получить текущего пользователя
- `POST /api/auth/logout` - Выход из системы

### Админ-панель (требует роль admin)
- `GET /api/admin/users` - Список пользователей
- `GET /api/admin/users/{id}` - Получить пользователя
- `DELETE /api/admin/users/{id}` - Удалить пользователя
- `GET /api/admin/activity-logs` - Логи активности
- `GET /api/admin/stats` - Статистика системы

## Роли пользователей

- **admin** - Полный доступ к админ-панели
- **engineer** - Инженерное меню (в разработке)
- **user** - Обычный пользователь

## Создание первого админа

### С Docker
Админ создается автоматически при запуске `docker-compose up -d`

### Локально
После запуска backend, создайте пользователя через API:

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","username":"admin","password":"admin123"}'
```

Затем вручную измените роль пользователя на `admin` в базе данных:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

Или используйте скрипт `python init_db.py` (требует установленную БД)

## Лицензия

MIT
