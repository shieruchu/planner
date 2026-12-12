# Planner — мобильный планер-календарь

[![CI](https://github.com/shieruchu/planner/actions/workflows/ci.yml/badge.svg)](https://github.com/shieruchu/planner/actions/workflows/ci.yml)

**Опубликованное приложение:** https://shieruchu.github.io/planner/
**Репозиторий:** https://github.com/shieruchu/planner
**Последняя проверка:** 2026-12-12, CI зелёный, smoke по опубликованной ссылке пройден.

Один вертикальный экран: месяц сверху, список выбранного дня снизу. Длинная задача
превращается в шаги, которые автоматически раскладываются по дням, поэтому видно не
только «сдать 19-го», но и что делать сегодня, что просрочено и как идёт каждая задача.
Однодневные задачи можно поставить на весь день или ко времени; в сетке и панели дня
виден индикатор загруженности. Интерфейс — по дизайн-системе Little Plans: тёплая
слоновая кость, эспрессо-чернила, пыльно-розовый акцент, волосяные линии вместо теней.

Проект учебный: сервера, реальных аккаунтов и синхронизации нет, данные живут в браузере.

## Стек

- React 19.3.1 + TypeScript 5.9.3, сборка Vite 8.3.7 (Rolldown)
- Tailwind CSS 4.3.5 + shadcn/ui (Radix), Motion 14.10.1, `@dnd-kit/core` 6.3.1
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
pnpm test        # Vitest: правила дат, распределение шагов, хранилище, нагрузка, компонентный smoke
pnpm test:e2e    # Playwright smoke по основному сценарию
pnpm typecheck   # только tsc --noEmit
```

`pnpm test:e2e` сам поднимает `vite preview` и работает с собранным `dist/`, поэтому
перед первым запуском нужен `pnpm build`. По живому URL тест запускается с
`E2E_BASE_URL=https://shieruchu.github.io/planner/` (в CI это делает job `smoke-live`).

Что покрыто:

- главный сценарий: пустой старт → создание дедлайна (в том числе ко времени) → отметка → перезагрузка;
- длинная задача с шагами и прогрессом `n/m`;
- ошибки: пустое название, битое хранилище, невалидное время;
- нагрузка дня: уровни `free / light / busy / heavy`, пипсы, 320 px без переполнения;
- безопасность: XSS-payload в названии выводится текстом.

## Основной сценарий

1. Открыть приложение: текущий месяц, выбран сегодняшний день, ниже — список дня.
2. Тапнуть день → страница прокручивается к списку.
3. `+` в шапке → `Single day` (название, дата, необязательное время) или `Multi-day`
   (название, start/end, шаги по строке) с живым превью «шаг → дата». У новой длинной
   задачи дедлайн — выбранный день, старт — сегодня.
4. Отметить чекбокс → прогресс `1/5`, зачёркивание, сохранение; `F5` ничего не теряет.
5. Долгое нажатие на чипе/полосе (мышь — сразу) → перенос на другой день; `Open day` —
   полноэкранный день; ✎ / ✕ — правка и удаление.

### Время и нагрузка

- У однодневной задачи есть необязательное поле `Time (optional)`; пустое значение —
  задача на весь день, кнопка `All day` снимает время при правке.
- Список дедлайнов дня сортируется: без времени → по времени → по названию; время
  показывается слева от чекбокса. Перенос на другую дату время сохраняет.
- Нагрузка дня = число запланированных пунктов дня (дедлайны + шаги): `0` — free,
  `1–2` — light, `3–5` — busy, `6+` — heavy. В сетке это три мини-пипса под чипами,
  в панели дня — строка `Today · Busy day · 4 items · 2 timed`. Полосы длинных задач,
  праздники и Overdue в нагрузку не входят.

## Где хранятся данные

- **Место:** `localStorage`, ключ **`cute-planner:v1`**, значение
  `{ "version": 1, "tasks": [...] }`. Привязка — origin опубликованной страницы
  `https://shieruchu.github.io` (локально — `http://127.0.0.1:5173`).
- **Запись:** после каждого изменения весь массив целиком. Первый запуск — **пустой список**;
  старый демо-набор из ИДЗ1 удаляется однократно при загрузке.
- **Схема:** `deadline` (`id`, `title`, `date`, необязательное `time` в `HH:MM`, `done`,
  `createdAt`) или `long` (`id`, `title`, `start`, `end`, `steps[]`, `createdAt`); шаг —
  `id`, `title`, `date`, `done`. Ключ не менялся, поле `time` необязательное, старые
  наборы читаются без миграции. Подробно — [ARCHITECTURE.md](ARCHITECTURE.md).
- **Ограничения:** один пользователь, одно устройство, один браузер; нет бэкенда,
  синхронизации и шифрования. Битый JSON или чужая версия → `console.warn` и пустой список;
  ошибка записи ловится, приложение работает в памяти. Данные с локального origin на
  GitHub Pages не переносятся.

## Авторизация (демонстрация, не защита)

Кнопка `Demo sign in` открывает форму. Демо-пара: `anna@example.com` / `littleplans` —
синтетическая, видна в UI и в бандле намеренно. Сессия — отдельный ключ
`planner:mock-session:v1`, пароль не сохраняется. Это **не** аутентификация: задачи не
разделяются по аккаунтам, любой может открыть DevTools. Для основного сценария вход не нужен.
Подробности — [PLAN-2026-11-20-auth.md](PLAN-2026-11-20-auth.md) и [SECURITY.md](SECURITY.md).

## Внешние данные

| Данные | Источник | Когда |
|---|---|---|
| Праздник России | [Nager.Date](https://date.nager.at/) `GET /api/v3/PublicHolidays/{year}/RU` | если выбранная дата — общенациональный праздник |
| Погода дня в Москве | [Open-Meteo](https://open-meteo.com/) `GET /v1/forecast` | если дата входит в 16-дневный прогноз |

- API без ключей и регистрации, только чтение, CORS открыт; данные задач наружу не уходят.
- В `cute-planner:v1` ничего не пишется, новых ключей `localStorage` нет; кеш — в памяти
  вкладки, после `F5` запросы повторяются.
- Нет сети, таймаут (6 с), ошибка или лимит — строка скрыта, приложение работает.
- Праздник виден и бирюзовым чипом в сетке: это не задача, чип не перетаскивается и не
  редактируется, в `+N` не входит.

## Безопасность

Проведён аудит: CSP в production-сборке, `referrer: no-referrer`, `pnpm audit` в CI,
gitleaks по всей истории, запрет `dangerouslySetInnerHTML`, отсутствие сторонних скриптов.
Остаточные риски — `localStorage` не шифруется, mock-вход не защита, у GitHub Pages нет
HTTP-заголовков для `frame-ancestors`. Полный отчёт — [SECURITY.md](SECURITY.md).

Переменные окружения не требуются; `.env.example` перечисляет только необязательный
`E2E_BASE_URL` для Playwright. Секретов в репозитории нет.

## CI/CD и публикация

`.github/workflows/ci.yml` на каждый push в `main`:

1. `verify` — install → `pnpm audit --prod` → gitleaks (бинарник 8.30.1 с проверкой sha256) →
   `pnpm test` → `pnpm build` → Playwright smoke против локального preview.
2. `deploy` — повторная сборка и публикация `dist/` на GitHub Pages (только `main`, только
   после `verify`).
3. `smoke-live` — тот же Playwright smoke по `https://shieruchu.github.io/planner/`;
   это и есть автоматическая проверка опубликованной версии.

Ссылки на запуски: https://github.com/shieruchu/planner/actions
Последний зелёный запуск: https://github.com/shieruchu/planner/actions/runs/49007654222 (verify + deploy + smoke-live).
Публичная версия дополнительно проверена локальным Playwright-прогоном: 4/4 теста зелёные.

## Структура проекта

```
src/
  App.tsx                состояние экрана: месяц, день, шторка, полный день, вход
  components/            Header, MonthGrid, DayCell, TaskChip, TaskBand, DayPanel,
                         DayScreen, DayContext, TaskRow, TaskList, TaskModal, Progress,
                         ConfirmDialog, AuthScreen
  components/ui/         примитивы shadcn/ui
  hooks/                 useTasks (задачи + автосохранение), useMockAuth, useDayExtras,
                         useMonthHolidays
  lib/                   dates, plan, palette, storage, ids, drag, motion, mockAuth,
                         publicApi, holidays, weather, utils
  test/setup.ts          jsdom-заглушки и запрет сети в тестах
e2e/                     Playwright smoke
```

Слои: `storage.ts` → `useTasks.ts` → `App.tsx` → компоненты; чистые правила в `lib/`
(`plan.ts`, `dates.ts`) проверяются без DOM. Подробно — [ARCHITECTURE.md](ARCHITECTURE.md).

## Документация

- [PRD.md](PRD.md) — продукт, сценарий, данные, проверки, ход работы
- [DESIGN.md](DESIGN.md) — токены, типографика, компоненты, запреты
- [ARCHITECTURE.md](ARCHITECTURE.md) — слои, сущности, хранение, тесты, CI
- [SECURITY.md](SECURITY.md) — аудит безопасности
- [HANDOFF.md](HANDOFF.md) — состояние и следующий шаг
- [AGENTS.md](AGENTS.md) — правила работы над проектом
- [PLAN-2026-12-12-idz2.md](PLAN-2026-12-12-idz2.md) — план этого этапа
- [SUBMISSION.md](SUBMISSION.md) — комментарий к сдаче ИДЗ2 и чек-лист

## Проверено 2026-12-12

- `pnpm test` — 54 теста зелёные; `pnpm test:e2e` — 4 smoke-теста зелёные.
- `pnpm build` — exit 0; CSP-meta в `dist/index.html` до скриптов.
- CI на `main` — зелёный, включая `smoke-live` по опубликованной ссылке.
- 390×844 и 320×844: `scrollWidth` равен ширине окна, пипсы нагрузки не переполняют ячейку.
- Данные после `F5` сохраняются; в `localStorage` — ожидаемые ключи.
- Ручные проверки на живом телефоне (долгое нажатие, iOS Safari, reduced motion) — в
  [HANDOFF.md](HANDOFF.md) §8.
