# Хендофф: Planner — v2 (idz2) и v3 (Google + облако) опубликованы

- **Дата:** 2026-12-13
- **Стабильная сдача:** `main` содержит v3; тег `idz2` — срез до v3; приложение https://shieruchu.github.io/planner/
- **v3:** опубликован 2026-12-13 через PR #1 — Supabase Auth (Google + демо A/B), облачные задачи, импорт, realtime. CI run 49039327602 зелёный, live E2E 6/6.
- **Репозиторий:** https://github.com/shieruchu/planner
- **Настройка:** [SUPABASE.md](SUPABASE.md) · **Безопасность:** [SECURITY.md](SECURITY.md) · **Приватность:** [PRIVACY.md](PRIVACY.md)
- **Планы:** [PLAN-2026-12-13-google-auth.md](PLAN-2026-12-13-google-auth.md) · [PLAN-2026-12-12-idz2.md](PLAN-2026-12-12-idz2.md)

## 1. Что где

| | `idz2` (тег) | `main` (v3) |
|---|---|---|
| Вход | mock удалён в v3; в срезе idz2 ещё mock | Google OAuth + демо A/B |
| Данные | `localStorage`, `cute-planner:v1` | + Supabase `planner_state` (JSONB, RLS) |
| Синхронизация | нет | облако + realtime |
| Тесты | 54 Vitest + 4 Playwright | 73 Vitest + 6 Playwright |
| Сборка | 554.51 kB JS | 783.08 kB JS (cloud) |

## 2. Сценарий (гость)

1. Открыть приложение: текущий месяц, сегодня, список дня; без env в футере `Local planner`.
2. `+` → `Single day` (дата, необязательное время) или `Multi-day` (шаги, распределение).
3. Отметить, F5, перетаскивание, `Open day`, правка/удаление — как в ИДЗ2.
4. Нагрузка: `free / light / busy / heavy`, пипсы и подпись дня.

## 3. Сценарий v3 (после setup)

1. `Sign in` → `Continue with Google` → возврат на `/planner/`; футер `Cloud` + email.
2. Создать задачу → она в Supabase; F5 и второе устройство видят её.
3. Второй таб/устройство получает изменения по realtime.
4. Выход → гость; облачные задачи не кэшируются.
5. Гость с задачами → вход: `Bring your local plans?`; копия в аккаунт, локальные остаются.
6. Проверяющий без Google: `Use a reviewer demo account` с демо A/B (креды в форме сдачи).

## 4. Что готово в ветке

- `src/lib/supabase.ts` (клиент, env, appBaseUrl, PKCE).
- `src/lib/cloudStore.ts` (load/save/subscribe, `parseTaskList`).
- `src/hooks/useAuth.ts`, `src/hooks/useCloudTasks.ts`.
- `src/lib/taskOps.ts`; `useTasks` переведён на общие операции.
- `AuthScreen` (Google + демо-форма), `ImportDialog`, `App` (active API, футер, ошибка загрузки, sync).
- `supabase/migrations/001_planner_state.sql` (RLS, trigger, realtime).
- CI env из Variables/Secrets, guard на `main`; CSP host из env.
- Тесты: 73 Vitest, 4 guest E2E; auth E2E `skip` без `.env.test.local`.
- Документы: README, SUPABASE, SECURITY, PRIVACY, PLAN, AGENTS, PRD/ARCHITECTURE/DESIGN (v3 в работе).

## 5. Локальные команды

```powershell
$deps = '%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies'
$env:PATH = "$deps\node\bin;$env:PATH"
$pnpm = "$deps\pnpm\bin\pnpm.mjs"

node $pnpm test
node $pnpm build
node $pnpm test:e2e
```

`.env.local` + `.env.test.local` (не коммитить) — см. [SUPABASE.md](SUPABASE.md) §4. После env перезапустить dev.

## 6. Что проверено и что нет

Проверено локально 2026-12-13:
- demo A/B входят через Supabase (`signInWithPassword`), строки `planner_state` создаются;
- RLS: A/B видят только свои строки, вставка чужого `user_id` → `403 42501`;
- Playwright: guest 4/4 + demo auth 2/2 (persistence после F5, изоляция B от A, realtime второй таб);
- cloud build с env, CSP с `https://<host>`/`wss://<host>`, 783.08 kB JS;
- `pnpm test` 73/73;
- импорт гостевых задач через UI: диалог → копия → F5 → локальная копия после выхода; B сброшен;
- Google provider включён (`external.google: true`), authorize → `accounts.google.com`; локальный Google-вход подтверждён владельцем.
- Live: PR #1 смержен; CI run 49039327602 `verify → deploy → smoke-live` зелёный; live E2E 6/6 (guest + demo A/B + realtime).

Не проверено:
- Google-вход на живом URL (локально работает; live-редирект подтвердит владелец).
- Ошибки сети/сессии на живом URL; CSP-консоль после merge (CSP host в HTML проверен).
- Импорт гостевых задач на живом URL (локально проверен).

## 7. Ограничения v3

- Last-write-wins: одновременные правки на двух устройствах не мержатся.
- Google consent в Testing пускает только test users; публичный вход может требовать проверки Google.
- Supabase free tier засыпает при простое.
- Токен сессии в `localStorage`; CSP снижает, но не убирает XSS-риск.
- Демо A/B — общий пароль, только синтетические данные.
- Нет UI удаления аккаунта (через Supabase dashboard/issue); экспорт JSON — следующий шаг.

## 8. Следующий шаг

1. Владелец проверяет Google-вход на живом URL https://shieruchu.github.io/planner/ (локально уже работает) и demo A/B в приватном окне.
2. Обновить SUBMISSION/README финальным run (`49039327602`) и отправить форму с ссылками, комментарием и демо-кредами.
3. Peer review двух работ до 18.12.
4. При желании: удаление аккаунта/экспорт JSON, PWA/офлайн, Google Calendar export.

## 9. Запрос для новой сессии

> Прочитай PRD.md, ARCHITECTURE.md, SECURITY.md, SUPABASE.md и HANDOFF.md. Planner — мобильный планер (Vite + React 19 + TS, shadcn/ui, Tailwind 4, Motion, dnd-kit). Опубликованная версия: https://shieruchu.github.io/planner/ (`main`, тег `idz2` — срез до v3); v3 с Google-входом и Supabase уже в `main` и live. Локально: http://127.0.0.1:5173/, исходники: `%USERPROFILE%\Documents\deepseek-harness\default-workspace`.
>
> Задача: [вставь задачу].
>
> v3: Supabase Auth (Google + демо A/B), `planner_state` JSONB с RLS, realtime, импорт гостевых задач; guest-first; 73 Vitest, 6 Playwright. Настройка — SUPABASE.md.
>
> Ограничения: Google consent может быть Testing; last-write-wins; free tier Supabase засыпает; токен в localStorage; demo A/B только для проверки.
>
> Правила: `cute-planner:v1` не менять; RLS не отключать; service role не в клиент; 44 px/16 px/`min-width:0`; CSP host из env; после правок — test/build/e2e и скриншоты 390/320; в DSH команды требуют расширенных прав (EPERM на net use).
>
> Сначала подтверди, что прочитал документы и понял ограничения, затем предложи план.
