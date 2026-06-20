# Commit message examples (wedding-quiz)

Patterns taken from `git log` and typical monorepo changes.

## Single-area features

**API + migration + shared types:**

```
feat: active round/question — позиция админа отдельно от runtime

- миграция active_round_id, active_question_id в quiz_sessions
- QuizSession DTO и mappers в shared
- POST .../active-position, события round:end / question:end с activeRound
```

**Web store refactor:**

```
feat: quiz-control runtimeSlice — setActivePosition и синхронизация с socket

- REST setActivePosition в client.ts
- RoundCard / QuestionItem: UI выбора активной позиции
- удалены features copy-player-link и session-cleanup (логика в miscSlice)
```

**Docs only:**

```
docs: AGENTS.md — описание AdminSessionProvider и slice factories
```

## Multi-commit split (unrelated changes)

When API feature and doc tweak land in one working tree:

1. `feat: ...` — `apps/api/`, `packages/shared/`, migration
2. `feat: ...` — `apps/web/`
3. `docs: ...` — `AGENTS.md`

## Short subject-only (acceptable for small diffs)

```
feat: переведены QuizControls и RoundCard на useAdminSessionStore
fix: timer:sync после ручного question:end в gateway
```

## Prefix cheat sheet

| Change | Prefix |
|--------|--------|
| New REST route or socket payload | `feat:` |
| Wrong timer / state bug | `fix:` |
| Move hooks → slices, rename only | `feat:` (if behavior preserved) or `refactor:` if team uses it |
| AGENTS.md | `docs:` |
| package.json scripts | `chore:` |
