# Billiard Diary

Billiard Diary - дипломное веб-приложение для ведения тренировок по бильярду. В системе есть роли администратора, тренера и спортсмена, библиотека упражнений, группы, тренировки, посещаемость, комментарии к тренировкам и аналитика для тренера.

## Структура проекта

```text
billiard-diary/
  billiard-diary-backend/    # Node.js API, PostgreSQL init.sql
  billiard-diary-frontend/   # React/Vite frontend, production-сборка через nginx
  docker-compose.yml         # локальный запуск базы, backend и frontend
  .gitignore
  README.md
```

## Что нужно установить

- Docker Desktop
- Git, если проект будет клонироваться из репозитория

Node.js и PostgreSQL отдельно ставить не нужно, если запускать проект через Docker.

## Быстрый запуск всего проекта

Откройте терминал в папке `billiard-diary` и выполните:

```powershell
docker compose up --build
```

После запуска:

- frontend: http://localhost:3106
- backend API: http://localhost:3000
- PostgreSQL с компьютера: `localhost:5433`

База создается автоматически. При первом запуске PostgreSQL выполняет файл `billiard-diary-backend/src/init.sql`.

## Запуск по шагам

Если нужно сначала поднять базу и backend, а потом frontend:

```powershell
docker compose up --build db backend
```

Во втором терминале из той же папки:

```powershell
docker compose up --build frontend
```

## Демо-пользователи

В локальной базе из `init.sql` создаются тестовые пользователи. Для входа можно использовать:

```text
admin@example.com / 123
coach@example.com / 123
athlete@example.com / 123
athlete2@example.com / 123
athlete3@example.com / 123
```

Основной сценарий проверки обычно выполняется под тренером: `coach@example.com / 123`.

## Полный сброс локальной базы

`init.sql` выполняется только при создании нового volume PostgreSQL. Если нужно полностью пересоздать базу с начальными данными:

```powershell
docker compose down -v
docker compose up --build
```

Команда `down -v` удаляет локальный volume базы данных. Все созданные вручную локальные данные будут потеряны.

## Настройки портов и API

По умолчанию используются локальные адреса:

- frontend nginx: `http://localhost:3106`
- backend: `http://localhost:3000`
- база внутри Docker: `db:5432`
- база с компьютера: `localhost:5433`

Frontend собирается с переменной:

```text
VITE_API_URL=http://localhost:3000
```

Backend принимает запросы с локальных frontend-адресов через `CORS_ORIGIN`.
