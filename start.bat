@echo off
chcp 65001 >nul
echo ==========================================
echo   Metadan CMS — Запуск
echo ==========================================
echo.
echo Режим по умолчанию: SQLite (без Docker)
echo.

:: === Python зависимости ===
echo [1/5] Python зависимости...
cd /d "%~dp0backend"
if not exist ".env" copy .env.example .env >nul

python -m pip install -r requirements.txt -q 2>nul
if %errorlevel% neq 0 (
    echo   python -m pip не найден, пробую pip...
    pip install -r requirements.txt -q 2>nul
    if %errorlevel% neq 0 (
        echo.
        echo [ОШИБКА] Не удалось установить Python-зависимости.
        echo Убедитесь что Python установлен и в PATH.
        pause
        exit /b 1
    )
)

:: === Инициализация БД (SQLite создаст файл автоматически) ===
echo.
echo [2/5] Инициализация БД...
python init_db.py
if %errorlevel% neq 0 (
    echo   [ВНИМАНИЕ] Ошибка инициализации БД. Возможно таблицы уже существуют.
)

:: === Сид блога ===
echo.
echo [3/5] Тестовые статьи блога...
python seed_blog.py
if %errorlevel% neq 0 (
    echo   [ВНИМАНИЕ] Ошибка сидирования. Возможно статьи уже существуют.
)

:: === Frontend зависимости ===
echo.
echo [4/5] Frontend зависимости...
cd /d "%~dp0frontend"
call npm install
if %errorlevel% neq 0 (
    echo.
    echo [ОШИБКА] Не удалось установить npm зависимости.
    pause
    exit /b 1
)

:: === Запуск серверов ===
echo.
echo [5/5] Запуск серверов...
start "Metadan Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 3 /nobreak >nul
start "Metadan Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 /nobreak >nul

echo.
echo ==========================================
echo   Готово!
echo ==========================================
echo.
echo   Backend:    http://localhost:8000
echo   Frontend:   http://localhost:5173
echo   API docs:   http://localhost:8000/docs
echo   БД:         SQLite (backend/metadan.db)
echo.
echo   Для переключения на PostgreSQL:
echo   Измените DATABASE_URL в backend/.env
echo.

start "" "http://localhost:5173/login"
pause