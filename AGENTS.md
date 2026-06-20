# Wedding Quiz — техническое описание для AI-агента

Интерактивный свадебный квиз в реальном времени. Админ управляет сессией с ноутбука, гости отвечают со смартфонов. Сервер — источник истины по таймеру.

## Monorepo

```
wedding-quiz/                 # npm workspaces
├── apps/
│   ├── api/                  # NestJS 11 + TypeORM + Socket.IO (порт 3001)
│   └── web/                  # Next.js 15 + React 19 + Tailwind (порт WEB_PORT, default 3002)
├── packages/
│   └── shared/               # Общие TypeScript-типы и контракт Socket.IO событий
├── docker-compose.yml        # PostgreSQL 16 (порт 5433 → 5432)
├── .env                      # Корневой env (dotenv-cli для web/migrations)
└── AGENTS.md                 # Этот файл
```

**Workspaces:** `@wedding-quiz/api`, `@wedding-quiz/web`, `@wedding-quiz/shared`

## Команды

```bash
docker compose up -d
npm install
npm run build -w @wedding-quiz/shared   # обязательно перед первым запуском
npm run migration:run
npm run seed                            # опционально: admin + 2 раунда с вопросами
npm run dev                             # API + Web concurrently
```

Отдельно: `npm run dev:api`, `npm run dev:web`, `npm run migration:revert`

## Переменные окружения (.env.example)

| Переменная | Назначение |
|------------|------------|
| `DATABASE_*` | PostgreSQL (порт 5433 в Docker) |
| `API_PORT` | NestJS (3001) |
| `WEB_PORT` | Next.js (3002) |
| `NEXT_PUBLIC_API_URL` | URL API для frontend и Socket.IO |
| `FRONTEND_URL` | CORS |
| `CORS_ORIGINS` | Список origin через запятую (для телефонов в LAN) |
| `ADMIN_CODE` | Секретный код админки (в БД только scrypt-хэш) |
| `ADMIN_TOKEN_SECRET` | Подпись admin JWT-подобных токенов |

## Архитектура и поток данных

```
Админ (REST)  ──► NestJS API ──► PostgreSQL
Игроки (WS)   ──► Socket.IO  ──► QuizService (in-memory таймеры)
```

### Сценарий квиза

1. Админ создаёт сессию → `slug`
2. Игроки: `/quiz/[slug]`, ввод имени → `session:join`
3. Админ вводит секретный код → `POST /api/admin/login` → Bearer-токен в `sessionStorage`
4. Админ запускает квиз → `POST /api/sessions/:slug/start` → `quiz:started`
5. Админ **вручную** запускает раунд → `POST .../rounds/:roundId/start` → `round:start`
6. Админ запускает вопрос внутри раунда → `POST .../questions/:id/start` → `question:start` + таймер
7. Игроки отвечают → `answer:submit` → админ видит `answer:received`
8. По таймеру или команде админа → `question:end`; завершение раунда → `round:end`

**Важно:** вопросы привязаны к раундам (`questions.round_id`). Вопрос можно запустить только в активном раунде.

## Модель данных (PostgreSQL)

| Таблица | Назначение |
|---------|------------|
| `admins` | Один admin, `code_hash` (scrypt) |
| `rounds` | Глобальный банк раундов (`title`, `order`) |
| `questions` | Вопросы внутри раунда (`round_id`, `text`, `order`, `duration_seconds`) |
| `quiz_sessions` | Сессия: `slug`, `status`, `current_round_id`, `current_question_id`, таймстампы |
| `players` | Участник сессии, `socket_id` |
| `answers` | Уникально на пару `(player_id, question_id)` |

`status` сессии: `WAITING` | `ACTIVE` | `FINISHED` (на практике `endQuiz` ставит `WAITING`).

Миграции: `apps/api/src/migrations/`, `synchronize: false`. Генерация: `npm run migration:generate -w @wedding-quiz/api -- src/migrations/Name`

## REST API (база: `/api`)

### Публичные
- `POST /admin/login` — `{ code }` → `{ token }`
- `GET /admin/me` — проверка Bearer-токена

### Защищённые (`AdminAuthGuard`, Bearer token)
- `POST /sessions`, `GET /sessions/:slug`
- `POST /sessions/:slug/start|end`
- `POST /sessions/:slug/rounds/:roundId/start`, `POST /sessions/:slug/rounds/end`
- `POST /sessions/:slug/questions/:id/start`, `POST /sessions/:slug/questions/end`
- `GET /sessions/:slug/players|answers|summary`, `POST /sessions/:slug/cleanup`
- `GET|POST|PATCH|DELETE /rounds`, `GET|POST|PATCH|DELETE /questions`

Игроки используют только Socket.IO, не REST.

## Socket.IO

Контракт: `packages/shared/src/events.ts`

**Client → Server:** `session:join`, `session:admin-join` (требует `token`), `answer:submit`

**Server → Client:** `session:state`, `player:joined|left|list`, `quiz:started|ended`, `round:start|end`, `question:start|end`, `answer:received`, `timer:sync`, `error`

Комнаты: `session:{slug}`

## Backend (apps/api)

```
src/
├── main.ts                    # CORS, ValidationPipe, SocketIoCorsAdapter
├── app.module.ts
├── common/
│   ├── crypto.ts              # scrypt-хэш кода, HMAC admin-токены
│   └── mappers.ts             # entity → shared DTO
├── entities/                  # TypeORM entities
├── gateway/quiz.gateway.ts      # Socket.IO handlers
├── modules/
│   ├── admin/                 # login, AdminAuthGuard, AdminService
│   ├── quiz/quiz.service.ts   # QuizService + TimerService (in-memory)
│   ├── rounds/
│   ├── questions/
│   ├── sessions/
│   ├── players/
│   └── answers/
├── migrations/
└── seeds/seed.ts
```

`TimerService` — `setTimeout` + `setInterval` (1с) для `timer:sync`. Таймеры in-memory, один инстанс API.

## Frontend (apps/web)

FSD-архитектура: `app → widgets → features → entities → shared` (импорты только вниз).

```
apps/web/
├── app/                              # только роутинг Next.js
│   ├── layout.tsx                    # import globals из src
│   ├── page.tsx                      # <LandingWidget />
│   ├── admin/
│   │   ├── layout.tsx                # <AdminAuthGate>{children}</AdminAuthGate>
│   │   ├── page.tsx                  # <AdminHomeWidget />
│   │   └── session/[slug]/page.tsx   # <AdminSessionWidget slug={slug} />
│   └── quiz/[slug]/page.tsx          # <QuizPlayerWidget slug={slug} />
│
└── src/
    ├── shared/
    │   ├── api/          # REST-клиент (client.ts), getSocketUrl
    │   ├── lib/          # auth.ts, storage.ts, error.ts, socket.ts
    │   └── styles/       # globals.css
    ├── entities/
    │   ├── session/      # normalizeSessionStatus
    │   └── answer/       # AnswerRow type
    ├── features/
    │   ├── admin-auth/       # login form, token verify
    │   ├── create-session/
    │   ├── quiz-control/     # createRuntimeSlice — runtime + quiz actions
    │   ├── manage-rounds/    # createRoundsSlice — CRUD раундов/вопросов + editor
    │   ├── live-answers/     # createAnswersSlice
    │   ├── join-quiz/
    │   └── submit-answer/
    └── widgets/
        ├── landing/
        ├── admin-auth-gate/
        ├── admin-home/
        ├── admin-session/    # Zustand store (widget) + ui/ секции
        └── quiz-player/      # ui/*Screen.tsx + model/useQuizPlayer
```

Path aliases (`tsconfig.json`): `@/*` → `./src/*`, `@/app/*` → `./app/*`.

Каждый слайс экспортирует Public API через `index.ts`.

Иконки: `lucide-react` (Pencil, Trash2 в админке).

### Admin session store

Store scoped на slug через `AdminSessionProvider`; собирается из feature slice factories:

```
widgets/admin-session/model/
├── AdminSessionProvider.tsx      # createStore once per slug
├── useAdminSessionStore.ts       # typed selectors (useStore + context)
├── useAdminSessionEffects.ts     # единственное место socket + loadData
└── store/
    ├── createAdminSessionStore.ts
    ├── miscSlice.ts              # copy link, cleanup
    └── types.ts
```

Feature slices: `createRuntimeSlice` (quiz-control), `createRoundsSlice` (manage-rounds), `createAnswersSlice` (live-answers). UI-секции читают store через селекторы; для нескольких полей — `useShallow` из `zustand/react/shallow`.

## Shared package

`packages/shared/src/` — `types.ts`, `events.ts`. При изменении типов/событий:

```bash
npm run build -w @wedding-quiz/shared
```

Оба app импортируют `@wedding-quiz/shared`.

## Авторизация админа

1. `AdminService.onModuleInit` создаёт admin с хэшем `ADMIN_CODE`, если нет
2. Login → `signAdminToken()` (HMAC, TTL 24ч)
3. `AdminAuthGuard` на REST; `session:admin-join` проверяет token
4. Frontend: `src/shared/lib/auth.ts` + `widgets/admin-auth-gate`

## Страницы

| URL | Доступ |
|-----|--------|
| `/admin` | Секретный код → создание сессии |
| `/admin/session/[slug]` | Управление квизом |
| `/quiz/[slug]` | Игроки (без auth) |

## Соглашения при разработке

- Минимальный diff, без over-engineering
- `synchronize: false` — только миграции для схемы БД
- Новые Socket-события — сначала в `packages/shared`, потом api + web
- Frontend FSD: новый код — в `src/`, route-файлы в `app/` только монтируют widgets
- Admin UI: page-scoped Zustand store в `widgets/admin-session/model/` — features экспортируют slice factories (`createRuntimeSlice`, `createRoundsSlice`, `createAnswersSlice`), widget собирает store; UI-секции читают `useAdminSessionStore`; socket/REST side-effects — `useAdminSessionEffects`
- Коммиты и PR — только по явной просьбе пользователя
- README.md — пользовательская документация; AGENTS.md — контекст для агента

## Известные ограничения

- Нет горизонтального масштабирования WebSocket (нет Redis adapter)
- Таймеры in-memory — рестарт API сбрасывает таймеры
- Нет проверки правильности ответов (текстовый опрос, не викторина с баллами)
- `Admin` entity: только `code_hash`, без ролей/пользователей

## Быстрая диагностика

- API не стартует → PostgreSQL (`docker compose ps`), миграции
- CORS с телефона → `CORS_ORIGINS` + `NEXT_PUBLIC_API_URL` с IP ноутбука
- 401 в админке → `ADMIN_CODE`, токен в sessionStorage
- Shared types not found → `npm run build -w @wedding-quiz/shared`
