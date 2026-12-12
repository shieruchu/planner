# Planner — мобильный планер-календарь

[![CI](https://github.com/shieruchu/planner/actions/workflows/ci.yml/badge.svg)](https://github.com/shieruchu/planner/actions/workflows/ci.yml)

**Опубликованное приложение:** https://shieruchu.github.io/planner/
**Репозиторий:** https://github.com/shieruchu/planner
**v3 (Google-вход, Supabase, realtime):** опубликован 2026-12-13 через PR #1; CI `verify → deploy → smoke-live` зелёный. `main` и тег `idz2` — стабильная сдача ИДЗ2, поверх неё v3.

Один вертикальный экран: месяц сверху, список выбранного дня снизу. Длинная задача
превращается в шаги, которые автоматически раскладываются по дням, поэтому видно не
только «сдать 19-го», но и что делать сегодня, что просрочено и как идёт каждая задача.
Однодневные задачи можно поставить на весь день или ко времени; в сетке и панели дня
виден индикатор загруженности. Интерфейс — по дизайн-системе Little Plans: тёплая
слоновая кость, эспрессо-чернила, пыльно-розовый акцент, волосяные линии вместо теней.

Проект учебный. Гостевые данные живут в браузере; после входа (Google или демо-аккаунт)
задачи синхронизируются через Supabase. Сервера для бизнес-логики и платежей нет.

## Стек

- React 19.3.1 + TypeScript 5.9.3, сборка Vite 8.3.7 (Rolldown)
- Tailwind CSS 4.3.5 + shadcn/ui (Radix), Motion 14.10.1, `@dnd-kit/core` 6.3.1
- Supabase: Auth (Google), Postgres + RLS, Realtime (`@supabase/supabase-js` 2.120.0)
- Шрифты `@fontsource/playfair-display` и `@fontsource/inter` (локально, без сети)
- Тесты: Vitest 5 + Testing Library (jsdom), Playwright (Chromium)
- Без роутера, стейт-менеджера и date-библиотек

## Запуск

Нужны Node.js 24+ и pnpm 11+.

```bash
pnpm install
pnpm dev       # http://127.0.0.1:5173/
pnpm build     # tsc --noEmit && vite build
pnpm preview   # предпросмотр собранного dist/
```

Внутри DeepSeek Harness Node и pnpm встроенные и не в PATH; рабочий вариант:

```powershell
$deps = '%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies'
$env:PATH = "$deps\node\bin;$env:PATH"
$pnpm = "$deps\pnpm\bin\pnpm.mjs"
node $pnpm install
node $pnpm dev --host 127.0.0.1
```

Внутри DSH `install`, `dev`, `build`, `test` и Playwright требуют расширенных прав:
Vite вызывает `net use`, а песочница `workspace-write` отдаёт EPERM. В обычном терминале
это не нужно.

## Тесты

```bash
pnpm test        # Vitest: правила дат, шаги, хранилище, нагрузка, taskOps, cloudStore, AuthScreen, App
pnpm test:e2e    # Playwright: guest smoke + demo auth/RLS/realtime (если заданы E2E_DEMO_*)
pnpm typecheck   # только tsc --noEmit
```

`pnpm test:e2e` поднимает `vite preview` из собранного `dist/`, поэтому нужен `pnpm build`.
Auth-тесты используют демо-аккаунты A/B из `.env.test.local` или CI-секретов; без них
они `skip`, а гостевой сценарий всё равно проверяется.

## Аккаунты, облако и гость

- **Гость-first.** Без входа приложение полностью работает на `localStorage`; кнопка
  `Sign in` только в футере.
- **Google.** Настоящий Supabase OAuth через Google (PKCE). После возврата — `Cloud` +
  email в футере, задачи в Postgres.
- **Демо A/B.** Для проверяющих создаются два реальных демо-аккаунта Supabase с
  синтетическими данными: A видит свою задачу, B — нет. Форма входа: `Sign in` →
  `Use a reviewer demo account`; креды передаются в форме сдачи, не в репозитории.
- **Синхронизация.** Один JSONB-документ `planner_state` на пользователя; сохранение
  после каждой мутации, realtime-обновление между вкладками/устройствами. Last-write-wins,
  без merge конфликтов.
- **Импорт.** Если при входе облако пустое, а в браузере есть гостевые задачи — диалог
  `Bring your local plans?`; копия в аккаунт, локальные задачи остаются.
- **Выход.** Возврат к гостевым задачам; облачные данные не кэшируются в `localStorage`.
- **Без env.** Приложение остаётся гостевым, вход скрыт; CI на `main` требует env.

Подробная настройка Supabase и Google — [SUPABASE.md](SUPABASE.md). Переменные окружения:

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<public-anon-key>
```

Оба значения публичны и попадают в бандл; защита — RLS. `.env.local` не коммитится,
шаблон — [.env.example](.env.example).

## Где хранятся данные

- **Гость:** `localStorage`, ключ `cute-planner:v1`, `{ "version": 1, "tasks": [...] }`.
- **Аккаунт:** Supabase Postgres, таблица `planner_state` (`user_id`, `tasks jsonb`,
  `updated_at`), RLS по `auth.uid() = user_id`. Аккаунтные задачи в `localStorage` не
  дублируются; там только Supabase-сессия и флаг импорта.
- **Схема `Task` не менялась:** `deadline` (`id`, `title`, `date`, необязательное `time`,
  `done`, `createdAt`) или `long` (`id`, `title`, `start`, `end`, `steps[]`, `createdAt`);
  шаг — `id`, `title`, `date`, `done`. Подробно — [ARCHITECTURE.md](ARCHITECTURE.md) §3–§4, §13.
- **Первый запуск** — пустой календарь; старого демо-набора нет. **Сбои:** битый JSON →
  `console.warn` и пустой набор; ошибки сети в облаке → ошибка/Retry, а не пустой календарь.

## Авторизация

Настоящая, через Supabase. Google — основной способ; демо email/password — только
заранее созданные аккаунты для проверяющих и E2E, регистрации в UI нет. Mock удалён.
Сессия Supabase хранится в `localStorage` (`sb-<project>-auth-token`), Google scopes —
`openid`, `email`, `profile`. Это не «локальный пароль»: токен и задачи проверяются на
сервере, RLS не даёт читать чужие строки. Остаточные риски — [SECURITY.md](SECURITY.md).

## Внешние данные

| Данные | Источник | Когда |
|---|---|---|
| Праздник России | [Nager.Date](https://date.nager.at/) `GET /api/v3/PublicHolidays/{year}/RU` | если выбранная дата — общенациональный праздник |
| Погода дня в Москве | [Open-Meteo](https://open-meteo.com/) `GET /v1/forecast` | если дата входит в 16-дневный прогноз |

- API без ключей и регистрации, только чтение; данные задач туда не уходят.
- Нет сети, таймаут (6 с), ошибка или лимит — строка скрыта, приложение работает.
- В сетке месяца праздник — бирюзовый чип, не задача: не перетаскивается, не редактируется.

## Безопасность

CSP в production (с Supabase host в `connect-src`), `referrer: no-referrer`,
`pnpm audit`, gitleaks по истории, RLS на облачных строках, XSS-тест, отсутствие
сторонних скриптов. Остаточные риски: токен сессии в `localStorage`, last-write-wins,
Google consent в Testing, free-tier Supabase. Полный отчёт — [SECURITY.md](SECURITY.md),
данные и удаление — [PRIVACY.md](PRIVACY.md).

## CI/CD и публикация

`.github/workflows/ci.yml` на каждый push в `main`:

1. `verify` — install → audit → gitleaks 8.30.1 → `pnpm test` → `pnpm build` →
   Playwright guest + demo auth (если секреты заданы).
2. `deploy` — сборка с `VITE_SUPABASE_*` и публикация `dist/` на GitHub Pages; на `main`
   шаг падает, если cloud-переменные не заданы.
3. `smoke-live` — guest + demo auth smoke по https://shieruchu.github.io/planner/.

Ссылки: https://github.com/shieruchu/planner/actions

## Структура проекта

```
src/
  App.tsx                состояние экрана, активный guest/cloud API, импорт, футер
  components/            Header, MonthGrid, DayCell, TaskChip, TaskBand, DayPanel,
                         DayScreen, DayContext, TaskRow, TaskList, TaskModal, Progress,
                         ConfirmDialog, AuthScreen, ImportDialog
  components/ui/         примитивы shadcn/ui
  hooks/                 useTasks (guest), useCloudTasks, useAuth, useDayExtras, useMonthHolidays
  lib/                   dates, plan, taskOps, storage, palette, ids, drag, motion,
                         supabase, cloudStore, publicApi, holidays, weather, utils
  test/setup.ts          jsdom-заглушки и запрет сети в юнит-тестах
e2e/                     Playwright guest smoke + auth/RLS/realtime
supabase/migrations/     SQL для planner_state, RLS, realtime
```

Слои: `storage.ts`/`cloudStore.ts` → `useTasks`/`useCloudTasks` → `App` → компоненты;
чистые правила в `lib/` проверяются без DOM. Подробно — [ARCHITECTURE.md](ARCHITECTURE.md).

## Документация

- [PRD.md](PRD.md) — продукт, сценарий, данные, проверки, ход работы
- [DESIGN.md](DESIGN.md) — токены, типографика, компоненты, запреты
- [ARCHITECTURE.md](ARCHITECTURE.md) — слои, данные, тесты, CI, облако (§13)
- [SUPABASE.md](SUPABASE.md) — настройка проекта, Google OAuth, демо A/B
- [SECURITY.md](SECURITY.md) — аудит и остаточные риски
- [PRIVACY.md](PRIVACY.md) — какие данные и как удалить
- [HANDOFF.md](HANDOFF.md) — состояние и следующий шаг
- [AGENTS.md](AGENTS.md) — правила работы
- [PLAN-2026-12-13-google-auth.md](PLAN-2026-12-13-google-auth.md) — план v3
- [SUBMISSION.md](SUBMISSION.md) — сдача и чек-лист

## Проверено 2026-12-13 (локально, до подключения Supabase)

- `pnpm test` — 73 теста зелёные (включая taskOps, cloudStore, AuthScreen).
- `pnpm test:e2e` — 4 guest-теста + 2 demo auth (A/B, persistence, realtime) зелёные при `.env.test.local`; без демо-секретов auth-тесты `skip`.
- `pnpm build` — exit 0; guest 571.45 kB JS, cloud build 783.08 kB JS / 39.77 kB CSS; CSP с Supabase host.
- **Live v3:** https://shieruchu.github.io/planner/ — guest + demo A/B + persistence + realtime, 6/6 Playwright локально и в CI.
- Демо A/B и RLS проверены через Supabase REST: чужой `user_id` → 403; local и live E2E 6/6.
- Импорт гостевых задач проверен вручную; Google provider включён, redirect на `accounts.google.com` работает, локальный Google-вход подтверждён владельцем.
- Гостевой сценарий и 320/390 не сломаны; вход без env скрыт (`Local planner`).
- Merge PR #1, deploy и `smoke-live` — зелёные: https://github.com/shieruchu/planner/actions/runs/49039327602
