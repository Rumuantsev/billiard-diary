# Billiard Diary Frontend

Frontend для приложения Billiard Diary.

Стек: React, TypeScript, Vite.

## Локальный запуск через Docker

Рекомендуемый способ запуска всего проекта описан в общем `README.md` в корне папки `billiard-diary`.

Frontend-контейнер собирается с адресом backend API:

```env
VITE_API_URL=http://localhost:3000
```

После запуска через общий `docker-compose.yml` приложение доступно по адресу:

```text
http://localhost:3106
```

## Локальная разработка без контейнера frontend

Сначала поднимите backend и базу из корня проекта:

```bash
docker compose up --build db backend
```

Затем в этой папке выполните:

```bash
npm install
npm run dev
```

Vite обычно открывается на http://localhost:5173. Этот адрес разрешен в CORS backend.

Если нужен другой backend URL, создайте `.env.local` рядом с `.env.example`:

```env
VITE_API_URL=http://localhost:3000
```

## Проверки

```bash
npm run lint
npm run test
npm run build
```

## Структура

```text
src/
  features/  функциональные модули
  layouts/   layout по ролям
  pages/     страницы приложения
  shared/    API-клиенты, типы, хранение auth, общие UI-компоненты
  styles/    глобальные CSS-файлы
```