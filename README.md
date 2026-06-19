# Свадебный квиз (Wedding Quiz)

Интерактивное web-приложение для проведения свадебного квиза в реальном времени. Администратор управляет сессией с ноутбука, гости отвечают на вопросы со смартфонов.

## Архитектура

```
wedding-quiz/          # npm workspaces monorepo
├── apps/
│   ├── api/           # NestJS + TypeORM + Socket.IO (порт 3001)
│   └── web/           # Next.js + Tailwind CSS (порт WEB_PORT, по умолчанию 3002)
├── packages/
│   └── shared/        # Общие типы и контракт Socket.IO событий
└── docker-compose.yml # PostgreSQL
```

**Поток данных:**
1. Админ создаёт сессию через REST API → получает уникальный `slug`
2. Игроки открывают `/quiz/[slug]`, вводят имя → подключаются через Socket.IO
3. Админ запускает квиз → игроки ждут начала раунда
4. Админ запускает раунд вручную → игроки видят `round:start`
5. Админ запускает вопросы внутри раунда → сервер рассылает `question:start` и ведёт таймер
6. Игроки отправляют ответы через Socket.IO → админ видит `answer:received` в реальном времени
7. По истечении времени сервер блокирует ответы и рассылает `question:end`
8. Админ завершает раунд и при необходимости запускает следующий

Сервер является источником истины по таймеру.

## Требования

- Node.js 20+
- Docker (для PostgreSQL)
- npm 9+

## Быстрый старт

```bash
# 1. Клонировать и настроить окружение
cp .env.example .env

# 2. Запустить PostgreSQL
docker compose up -d

# 3. Установить зависимости
npm install

# 4. Собрать shared-пакет
npm run build -w @wedding-quiz/shared

# 5. Применить миграции
npm run migration:run

# 6. (Опционально) Заполнить демо-данными
npm run seed

# 7. Запустить API и frontend
npm run dev
```

- **Админ-панель:** http://localhost:3002/admin (порт задаётся через `WEB_PORT`)
- **API:** http://localhost:3001

## Страницы

| URL | Описание |
|-----|----------|
| `/admin` | Создание новой сессии (требуется секретный код) |
| `/admin/session/[slug]` | Управление сессией (требуется секретный код) |
| `/quiz/[slug]` | Страница игрока (мобильный UI) |

## REST API

Базовый URL: `http://localhost:3001/api`

| Method | Endpoint | Описание |
|--------|----------|----------|
| POST | `/sessions` | Создать сессию |
| GET | `/sessions/:slug` | Информация о сессии |
| GET | `/rounds` | Список раундов с вопросами |
| POST | `/rounds` | Создать раунд |
| POST | `/questions` | Добавить вопрос в раунд |
| POST | `/sessions/:slug/start` | Запустить квиз |
| POST | `/sessions/:slug/end` | Завершить квиз |
| POST | `/sessions/:slug/rounds/:roundId/start` | Запустить раунд |
| POST | `/sessions/:slug/rounds/end` | Завершить текущий раунд |
| POST | `/sessions/:slug/questions/:id/start` | Запустить вопрос |
| POST | `/sessions/:slug/questions/end` | Завершить текущий вопрос |
| GET | `/sessions/:slug/players` | Список игроков |
| GET | `/sessions/:slug/answers?questionId=` | Ответы |

### Примеры

```bash
# Создать сессию
curl -X POST http://localhost:3001/api/sessions

# Добавить вопрос в раунд
curl -X POST http://localhost:3001/api/questions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"roundId": "<round-id>", "text": "Где познакомились жених и невеста?", "durationSeconds": 30}'
```

## Socket.IO события

Контракт определён в `packages/shared/src/events.ts`.

### Client → Server

| Событие | Payload |
|---------|---------|
| `session:join` | `{ slug, username, playerId? }` |
| `session:admin-join` | `{ slug }` |
| `answer:submit` | `{ slug, playerId, questionId, answerText }` |

### Server → Client

| Событие | Payload |
|---------|---------|
| `session:state` | `{ status, currentQuestion, endsAt, playerState }` |
| `player:joined` | `{ player }` |
| `player:left` | `{ playerId }` |
| `player:list` | `{ players[] }` |
| `question:start` | `{ question, endsAt, durationSeconds }` |
| `question:end` | `{ questionId }` |
| `round:start` | `{ round }` |
| `round:end` | `{ roundId }` |
| `answer:received` | `{ answer, player }` |
| `quiz:started` | `{ slug }` |
| `quiz:ended` | `{ slug, summary }` |
| `timer:sync` | `{ endsAt, remainingSeconds }` |
| `error` | `{ code, message }` |

## Модель данных

- **Admin** — администратор (для будущего расширения)
- **QuizSession** — сессия квиза (`WAITING` | `ACTIVE` | `FINISHED`)
- **Player** — участник
- **Question** — вопрос внутри раунда с порядком и длительностью
- **Round** — раунд с блоком вопросов (глобальный банк)
- **Answer** — ответ (уникален на пару player + question)

## Миграции

```bash
# Применить миграции
npm run migration:run

# Откатить последнюю
npm run migration:revert

# Сгенерировать новую (после изменения entities)
npm run migration:generate -w @wedding-quiz/api -- src/migrations/MigrationName
```

## Seed

```bash
npm run seed
```

Создаёт демо-сессию с 7 свадебными вопросами и выводит ссылки для админа и игроков.

## Переменные окружения

См. `.env.example`:

| Переменная | Описание |
|------------|----------|
| `DATABASE_HOST` | Хост PostgreSQL |
| `DATABASE_PORT` | Порт PostgreSQL (5433 — Docker, т.к. 5432 занят локально) |
| `DATABASE_USER` | Пользователь БД |
| `DATABASE_PASSWORD` | Пароль БД |
| `DATABASE_NAME` | Имя БД |
| `API_PORT` | Порт NestJS API (по умолчанию 3001) |
| `WEB_PORT` | Порт Next.js frontend (по умолчанию 3002) |
| `NEXT_PUBLIC_API_URL` | URL API для frontend |
| `FRONTEND_URL` | URL frontend для CORS |
| `CORS_ORIGINS` | Список разрешённых origin через запятую (опционально) |
| `ADMIN_CODE` | Секретный код для входа в админ-панель (в БД хранится только хэш) |
| `ADMIN_TOKEN_SECRET` | Секрет для подписи admin-токенов (обязательно сменить в production) |

## Сценарий использования

1. Откройте `/admin` → «Создать новую сессию»
2. Скопируйте ссылку для игроков
3. Добавьте вопросы (или используйте seed)
4. Нажмите «Запустить квиз»
5. Запустите раунд — игроки увидят название раунда
6. Запускайте вопросы внутри раунда по одному — игроки видят их на телефонах
7. Завершите раунд и при необходимости запустите следующий
8. Следите за ответами в реальном времени
9. Завершите квиз — появится итоговая сводка
