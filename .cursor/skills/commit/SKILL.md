---
name: commit
description: >-
  Analyzes git changes and proposes commit messages for wedding-quiz. Invoke with
  /commit in Agent chat.
disable-model-invocation: true
---

# Commit message suggestions

**Запуск:** `/commit` в чате Agent.

Propose commit messages only — do **not** run `git add` or `git commit` unless the user explicitly asks.

## Investigation workflow

Run these commands **in parallel** (Shell tool):

```bash
git status --short
git diff
git diff --cached
git log --oneline -10
```

If changes span many files, also run:

```bash
git diff --stat
git diff --name-only
```

When useful, read `AGENTS.md` to name layers correctly (`api`, `web`, `shared`, FSD slices, migrations).

## Analyze changes

1. **Scope** — group files by area:
   - `apps/api/` — NestJS, entities, migrations, quiz runtime
   - `apps/web/` — Next.js, widgets, features, FSD layers
   - `packages/shared/` — types and Socket.IO contracts
   - `AGENTS.md`, `README.md` — docs only

2. **Intent** — infer *why*, not a file list:
   - new feature vs bugfix vs refactor vs docs
   - breaking schema → mention migration
   - shared types changed → note `npm run build -w @wedding-quiz/shared`

3. **Split check** — if unrelated concerns (e.g. API feature + unrelated web cleanup), offer **separate commits** with file groupings.

4. **Staged vs unstaged** — if only part is staged, say which message fits staged vs working tree.

## Message format (this repo)

Follow recent history style:

| Prefix | When |
|--------|------|
| `feat:` | New behavior, refactor with user-visible outcome |
| `fix:` | Bug fix |
| `docs:` | AGENTS.md / README only |
| `chore:` | Tooling, deps, no product logic |

- Language: **Russian** (matches existing commits).
- Subject: one line after prefix; optional body with `-` bullets for multi-part changes.
- Name concrete domains: `admin-session`, `quiz-control`, `runtimeSlice`, `activeRoundId`, not vague «обновления».
- Do not mention «AI», «skill», or internal tooling in messages.

**Good:**

```
feat: active round/question в сессии и set-active-position в API

- миграция active_round_id, active_question_id
- QuizService: auto-advance после question:end
- admin UI: выбор активной позиции в RoundCard
```

**Avoid:**

```
feat: update files
fix: various changes
```

## Output format

Present to the user:

```markdown
## Кратко о изменениях
[2–4 предложения: что и зачем]

## Рекомендация
**Один коммит** | **N коммита** — [обоснование]

### Вариант 1 (основной)
\`\`\`
subject + optional body
\`\`\`

### Вариант 2 (короче)
\`\`\`
...
\`\`\`

### Если разбить (только при несвязанных изменениях)
1. `...` — files: ...
2. `...` — files: ...
```

Offer 1–3 variants; mark one as primary. Skip split section when a single commit is clearly right.

## Additional resources

Project-specific examples: [examples.md](examples.md)
