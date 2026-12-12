# Инструкции проекта Planner

Мобильный планер-календарь (Vite + React 19 + TS, Tailwind 4, shadcn/ui, Motion, dnd-kit).
Объём и сценарий — [PRD.md](PRD.md), оформление — [DESIGN.md](DESIGN.md).

`AGENTS.md` — единственный файл инструкций проекта. Если он спорит с PRD/DESIGN — правы они,
файл исправляется следом.

## 1. Что читать перед изменениями

1. Всегда: [PRD.md](PRD.md) — функции, экраны, данные, §9 проверки; [HANDOFF.md](HANDOFF.md) —
   что работает, ограничения, что не проверено.
2. Данные, хранилище, `useTasks`, схема `cute-planner:v1`: + [ARCHITECTURE.md](ARCHITECTURE.md) —
   слои, сущности, связи, где и в каком виде лежат данные.
3. Интерфейс или стиль: + [DESIGN.md](DESIGN.md) — токены, типографика, отступы, запреты.
4. Кнопки, поля, чекбоксы, диалоги, карточки: + [PLAN-2026-11-10-shadcn-migration.md](PLAN-2026-11-10-shadcn-migration.md).
5. Новый этап: + план по образцу `PLAN-YYYY-MM-DD-*.md`; статус плана — в шапке PRD.
6. Вход (mock или реальный): + [PLAN-2026-11-20-auth.md](PLAN-2026-11-20-auth.md); mock — временный, не защита.
7. Внешние данные (праздники, погода): + [ARCHITECTURE.md §11](ARCHITECTURE.md), PRD §4.1, [PLAN-2026-11-20-idz-final.md](PLAN-2026-11-20-idz-final.md).
8. Тесты, CI, публикация: + [README.md](README.md) «Тесты» и «CI/CD», [ARCHITECTURE.md §12–§13](ARCHITECTURE.md), `.github/workflows/ci.yml`.
9. Безопасность и приватность: + [SECURITY.md](SECURITY.md), [PRIVACY.md](PRIVACY.md).
10. Облако/Google/Supabase: + [SUPABASE.md](SUPABASE.md), [PLAN-2026-12-13-google-auth.md](PLAN-2026-12-13-google-auth.md).
11. Сдача ИДЗ2: + [SUBMISSION.md](SUBMISSION.md), [README.md](README.md), [REFLECTION.md](REFLECTION.md), [PLAN-2026-12-12-idz2.md](PLAN-2026-12-12-idz2.md).

## 2. Как запускать

Node.js и pnpm встроены в DSH и не в PATH — блок ниже нужен в начале каждой сессии PowerShell.

```powershell
$deps = '%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies'
$env:PATH = "$deps\node\bin;$env:PATH"
$pnpm = "$deps\pnpm\bin\pnpm.mjs"

node $pnpm install    # зависимости; стор внутри проекта — .pnpm-store
node $pnpm dev --host 127.0.0.1   # http://127.0.0.1:5173/
node $pnpm build      # tsc --noEmit && vite build
node $pnpm preview    # предпросмотр dist/
node $pnpm test       # Vitest: юнит, компоненты, хранилище
node $pnpm test:e2e   # Playwright smoke; нужен build и Chromium
```

- Node v24.21.0, pnpm 11.28.5, Vite 8 (Rolldown), Vitest 5, Playwright 1.66.
- Внутри DSH `install`, `dev`, `build`, `test`, `test:e2e` требуют расширенных прав: Vite
  вызывает `net use`, `workspace-write` отдаёт EPERM. Снаружи DSH ограничение не действует.
- Dev-сервер поднимать с `--host 127.0.0.1`: Vite 8 иначе слушает только `localhost` (`::1`).
- Если `http://127.0.0.1:5173/` не отвечает — сервер просто не запущен, это не поломка.

## 3. Особенности проекта

- Стек фиксирован: без роутера, стейт-менеджера и date-библиотек; UI — только shadcn/ui.
  Новые зависимости, иконки, функции и экраны — только с согласования владельца.
- Данные: `localStorage` для гостя, ключ `cute-planner:v1`, значение `{ version: 1, tasks }`.
  Даты — `YYYY-MM-DD`; у однодневной задачи есть необязательное `time` (`HH:MM`,
  согласовано 2026-12-12). Аккаунтные задачи — Supabase `planner_state` (JSONB, RLS
  `auth.uid() = user_id`), в `localStorage` не дублируются. Шаги вложены в длинную задачу,
  прогресс/просрочка/нагрузка вычисляются. Ключ, `version` и схему менять нельзя без
  согласования; `time` не удалять.
- Слои: `src/lib/storage.ts`/`src/lib/cloudStore.ts` → `src/hooks/useTasks.ts` (гость) и
  `src/hooks/useCloudTasks.ts` (облако) → `src/App.tsx` → компоненты. Чистые правила —
  `src/lib/plan.ts`, `src/lib/taskOps.ts`, `src/lib/dates.ts` — проверяются без DOM.
- **Пустой старт (2026-11-20):** демо-набора и кнопки `Reset demo` нет; первый запуск даёт
  пустой календарь, старый демо-набор из 4 задач вычищается однократно при загрузке.
  Не возвращать демо-данные без согласования.
- Вёрстка: у ячеек и чипов обязателен `min-width: 0` (иначе `nowrap`-чипы распирают колонки);
  зоны тапа ≥44 px, поля 16 px; проверять 390 и 320 px без горизонтальной прокрутки.
- **Mock-вход удалён (2026-12-13):** вместо него Supabase Auth — Google и демо A/B.
  Сессия хранится в `localStorage` (`sb-<ref>-auth-token`); это настоящая серверная сессия,
  RLS защищает строки. Не возвращать фиктивные credentials и `planner:mock-session:v1`.
- **Облако (2026-12-13, v3):** `planner_state` (JSONB `tasks`), RLS, realtime.
  Гость-first; вход скрыт без `VITE_SUPABASE_URL`/`ANON_KEY`; на `main` CI требует env.
  Google consent может быть в Testing — проверяющие используют guest или демо A/B.
  Last-write-wins, конфликты не мержатся. Подробности — [SUPABASE.md](SUPABASE.md),
  [ARCHITECTURE.md §13](ARCHITECTURE.md), [SECURITY.md](SECURITY.md).
- **Внешние данные (2026-11-20, ИДЗ)** — праздники РФ (Nager.Date) и погода Москвы (Open-Meteo):
  только чтение, без ключей и геолокации, в `localStorage` не пишутся; при сбое строки нет.
  Файлы: `lib/publicApi.ts`, `lib/holidays.ts`, `lib/weather.ts`, `hooks/useDayExtras.ts`,
  `hooks/useMonthHolidays.ts`, `components/DayContext.tsx`; см. [ARCHITECTURE.md §11](ARCHITECTURE.md).
  В сетке месяца праздник — чип `.chip--holiday`: первый, без dnd-хука и правки, вне `+N`.
  Новый токен — один: `chip-turquoise` в DESIGN.md.
- Цвет длинной задачи выводится из названия (`src/lib/palette.ts`), поэтому переименование
  меняет цвет полосы и её шагов. Это текущее поведение, а не баг.
- **Время и нагрузка (2026-12-12, ИДЗ2):** `time` у дедлайна, `sortDeadlines` и `dayLoad`
  в `plan.ts`; время показывается в строке дня, нагрузка — тремя пипсами в сетке и текстом
  в панели/полном дне. Новых цветов нет; полосы, праздник и Overdue в нагрузку не входят.
- **Тесты и CI (2026-12-12):** Vitest + Testing Library (`src/**/*.test.ts(x)`,
  `src/test/setup.ts`), Playwright (`e2e/`). GitHub Actions `.github/workflows/ci.yml`:
  `verify` → `deploy` (GitHub Pages) → `smoke-live`; публикация только после зелёных проверок.
  Репозиторий и приложение: https://github.com/shieruchu/planner,
  https://shieruchu.github.io/planner/.
- **Безопасность:** CSP-meta в production-сборке (в dev не вставляется, Supabase host добавляется в `connect-src` из env), `referrer: no-referrer`, `pnpm audit` и gitleaks в CI; Supabase RLS, anon key только, service role не используется. Аудит и остаточные риски — [SECURITY.md](SECURITY.md), данные — [PRIVACY.md](PRIVACY.md).

## 4. Что проверять после доработки

- [ ] `node $pnpm build` — exit 0; размер против базы ≈571 kB JS / 40 kB CSS (gzip ≈183 / 8.3);
      предупреждение о чанке >500 kB ожидаемо.
- [ ] `node $pnpm test` — все тесты зелёные; `node $pnpm test:e2e` — smoke зелёный (нужен Chromium).
- [ ] Dev-сервер открывается, консоль без ошибок и 404.
- [ ] Сценарии §9 PRD 1–12 вручную: распределение шагов, Overdue + F5, CRUD дедлайна,
      время и «All day», нагрузка free/light/busy/heavy, перетаскивание (мышь и палец),
      анимации и `prefers-reduced-motion`, праздники и погода (включая блокировку API —
      строка скрывается, задачи работают), чип праздника в сетке не перетаскивается.
- [ ] 390×844 и 320 px: `scrollWidth` равен ширине окна, кнопка добавления доступна,
      пипсы нагрузки не переполняют ячейку.
- [ ] Данные: после F5 всё на месте; ключ и форма `cute-planner:v1` не изменились;
      ранее сохранённые задачи без `time` читаются без миграции; новых ключей `localStorage` нет;
      на чистом профиле первый запуск даёт пустой календарь без демо-задач и `Reset demo`.
- [ ] Mock-вход удалён; вместо него Google и демо A/B: вход/ошибка/F5/выход, `cute-planner:v1` не меняется, облачные задачи не в `localStorage`; второй аккаунт не видит первый (см. [SUPABASE.md](SUPABASE.md) §6).
- [ ] CI на `main` — зелёный, включая `smoke-live`; публичная ссылка открывается инкогнито и проходит сценарий.
- [ ] Безопасность: `pnpm audit --prod --audit-level=high` без high, gitleaks без утечек, CSP-meta в `dist/index.html` до скриптов, консоль опубликованной версии без CSP-нарушений.
- [ ] Если менялся интерфейс — скриншоты 390×844 (для сетки ещё 320 px).
- [ ] Перед сдачей ИДЗ2 — README, SECURITY.md, комментарий и ссылки по [SUBMISSION.md](SUBMISSION.md); репозиторий и история без ключей и личных данных.

## 5. Какие документы обновлять

| Что изменилось | Куда писать |
|---|---|
| Функция, экран, текст, сценарий, схема данных | [PRD.md](PRD.md), соответствующий раздел |
| Токены, типографика, компоненты, запреты | [DESIGN.md](DESIGN.md) + дата последней проверки |
| Крупный этап | новый `PLAN-YYYY-MM-DD-*.md`, статус — в шапке PRD |
| Внешние данные (API, источники, поведение при сбое) | [PRD.md](PRD.md) §4.1, [ARCHITECTURE.md](ARCHITECTURE.md) §11, [DESIGN.md](DESIGN.md) |
| Тесты, CI, публикация | [ARCHITECTURE.md](ARCHITECTURE.md) §12, [README.md](README.md), `.github/workflows/ci.yml`, [HANDOFF.md](HANDOFF.md) |
| Безопасность, CSP, аудит, остаточные риски | [SECURITY.md](SECURITY.md), [PRD.md](PRD.md) §9 проверка 12, [README.md](README.md) |
| Пакет сдачи ИДЗ (архив, комментарий, ролик) | [SUBMISSION.md](SUBMISSION.md), [README.md](README.md), [REFLECTION.md](REFLECTION.md) |
| Состояние, ограничения, следующий шаг | [HANDOFF.md](HANDOFF.md) |
| Любая завершённая правка кода или интерфейса | §10 «Ход работы» в PRD.md |

Код и документы меняются одним заходом: изменилось поведение — изменился документ.
Правка только документов не требует сборки и скриншотов.
