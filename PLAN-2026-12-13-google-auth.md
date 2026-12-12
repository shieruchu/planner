# PLAN — v3: Google-вход, облачная синхронизация и realtime

- **Статус:** реализовано и опубликовано 2026-12-13 (PR #1, merge в `main`); `main` и тег `idz2` — стабильная сдача ИДЗ2, поверх неё v3.
- **Основание:** запрос владельца — настоящий Google-вход, облачные задачи, импорт гостевых данных и realtime до дедлайна ИДЗ2 (13.12).
- **Приложение:** https://shieruchu.github.io/planner/ · **Код:** https://github.com/shieruchu/planner
- **Связанные документы:** [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md) §13, [SECURITY.md](SECURITY.md), [PRIVACY.md](PRIVACY.md), [SUPABASE.md](SUPABASE.md), [README.md](README.md), [HANDOFF.md](HANDOFF.md), [SUBMISSION.md](SUBMISSION.md), [AGENTS.md](AGENTS.md)
- **Схема:** `cute-planner:v1`, `version: 1`, `Task`/`Step` **не меняются**; облако хранит `Task[]` в JSONB `planner_state.tasks`.

## 1. Решения

| Вопрос | Решение |
|---|---|
| Бэкенд | Supabase: Auth (Google), Postgres, RLS, Realtime |
| Модель | одна строка `planner_state` на пользователя, `tasks jsonb` |
| Синхронизация | upsert документа после каждой мутации, debounce 300 мс, очередь |
| Realtime | `postgres_changes` с фильтром `user_id`, debounce reload 150 мс |
| Конфликты | last-write-wins на документе; одновременные правки не мержатся (ограничение) |
| Гость | остаётся основным режимом; `cute-planner:v1` без изменений |
| Вход | Google основной; email/password — только заранее созданные демо-аккаунты A/B для проверяющих и E2E |
| Mock | удалён: `mockAuth`, `useMockAuth`, `planner:mock-session:v1` |
| Ветка | `feat/google-auth`; merge в `main` только после зелёной live-проверки |
| Откат | не мержим; `main` остаётся `idz2`, форма сдаётся по стабильной версии |

## 2. Что уже реализовано (2026-12-13)

- `@supabase/supabase-js@2.120.0`; `src/lib/supabase.ts` с `isCloudConfigured`, PKCE, `detectSessionInUrl`.
- `src/lib/cloudStore.ts`: `load`/`save`/`subscribe`, валидация `parseTaskList`, ошибки `network/schema`.
- `src/hooks/useAuth.ts`: `getSession`, `onAuthStateChange`, Google OAuth, demo email, sign-out, очистка OAuth-параметров и старого mock-ключа.
- `src/hooks/useCloudTasks.ts`: загрузка, очередь сохранений, realtime reload, retry, import, статус/ошибки.
- `src/lib/taskOps.ts`: общие мутации для гостя и облака; `useTasks` переведён на них (поведение сохранено).
- `src/components/AuthScreen.tsx`: Google + demo-форма, ошибки, доступность; `AuthScreen.test.tsx`.
- `src/components/ImportDialog.tsx`; `App.tsx`: активный API, футер Cloud/email/sync, ошибка загрузки, импорт, sign-out.
- `supabase/migrations/001_planner_state.sql`: таблица, RLS, триггер, realtime publication.
- CSP: Supabase host из env через `loadEnv`; `.env.example`, `src/vite-env.d.ts`.
- CI: env из Variables, guard на `main`, demo-креды для E2E; `e2e/auth.spec.ts` (skip без секретов).
- Тесты: 73 Vitest (включая taskOps/cloudStore/AuthScreen) + 4 guest Playwright; auth E2E пока skip, т.к. нет Supabase env/демо-аккаунтов.

## 3. Что нужно от владельца

Подробности — [SUPABASE.md](SUPABASE.md):

1. Supabase project, SQL-миграция, URL/anon key.
2. Google Cloud OAuth consent/client, Supabase Google provider, redirect URLs.
3. Демо-аккаунты A/B; пароли в `.env.test.local` (не в чат/репозиторий).
4. `.env.local` с `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`; перезапуск dev.
5. GitHub Actions Variables `SUPABASE_URL`/`SUPABASE_ANON_KEY`, Secrets `DEMO_A_*`/`DEMO_B_*`.
6. Google-вход проверить вручную (2FA); демо A/B и E2E — автоматически.

## 4. Архитектура

```
App
 ├─ useAuth()            Supabase session; Google/demo sign-in; sign-out
 ├─ useTasks()           гость: localStorage cute-planner:v1
 ├─ useCloudTasks(user)  planner_state; optimistic мутации; realtime; sync status
 └─ active = user ? cloud : guest
```

- Гость: без env вход скрыт, `Local planner` в футере; все прежние сценарии.
- Cloud: `select` строки; нет строки → `insert({ user_id, tasks: [] })`; сохранение — `upsert` с `onConflict: 'user_id'`.
- Realtime: канал `planner_state:<uid>`; на событие — debounce `reload`; при идущем сохранении откладывается до завершения.
- Импорт: только если облако пустое, есть гостевые задачи и нет флага `planner:imported:<uid>`; копия, локальные остаются.
- Ошибки: нет сети/сессии → карточка Retry/Sign out, не пустой календарь; ошибка сохранения → `Sync error · Retry`, состояние остаётся в памяти.
- CSP: `connect-src` добавляет `https://<host>` и `wss://<host>` из env; без env — только прежние API.
- Безопасность: RLS `auth.uid() = user_id`; anon key только; service role отсутствует; токен сессии в `localStorage` (стандарт SPA) — описано в SECURITY.

## 5. Проверки

| Проверка | Статус |
|---|---|
| `pnpm test` — 73 теста | зелёные |
| `pnpm build` — 783.08 kB JS (cloud build) / 39.77 kB CSS | exit 0; CSP с Supabase host |
| `pnpm test:e2e` — guest 4/4 + demo auth 2/2 | зелёные локально (persistence, A/B isolation, realtime) |
| RLS через REST | A и B видят только свои строки; чужой `user_id` → 403 |
| Import гостевых задач | проверен вручную: диалог → копия в B → F5 → локальная копия после выхода; B сброшен |
| Google provider | включён (`external.google: true`), authorize → `accounts.google.com`; локальный вход подтверждён владельцем |
| Live CI + smoke | PR #1 зелёный; merge-run [49039327602](https://github.com/shieruchu/planner/actions/runs/49039327602) — verify + deploy + smoke-live; live E2E 6/6 |

## 6. Порядок

1. Владелец создаёт Supabase/Google и `.env.local`; я перезапускаю dev и проверяю конфиг.
2. Локально: Google-вход вручную, demo A/B (Playwright), RLS через REST, realtime в двух контекстах, import, offline/expiry.
3. Обновляю PRD/DESIGN/ARCHITECTURE/SECURITY/README/HANDOFF/SUBMISSION; commit в ветку.
4. Владелец пушит ветку; CI (`verify` с env + demo E2E) должен быть зелёным.
5. Merge в `main` только после этого; CI deploy + smoke-live; live-проверка Google (владелец) и demo A/B (я).
6. Если не зелёное до 16:00 — не мержим, сдаём `idz2`.

## 7. Ограничения

- Last-write-wins: одновременная правка на двух устройствах не мержится.
- Google consent в Testing пускает только test users; публичный вход может требовать проверки Google. Демо A/B и guest остаются доступными.
- Supabase free project засыпает при простое; перед проверкой разбудить.
- Токен в `localStorage`; XSS-риск снижается CSP, но не исчезает.
- Демо-аккаунты имеют общий пароль; только синтетические данные.
- Нет удаления аккаунта в UI (P1): удаление через Supabase dashboard/issue; экспорт JSON — P2.
