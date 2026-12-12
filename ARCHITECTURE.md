# ARCHITECTURE — Planner, как устроено на самом деле

- **Статус:** фактическая реализация v1 и изменений ИДЗ2 (время задач, нагрузка дня, тесты, CI); v3 (Supabase Auth, облако, realtime) — в ветке `feat/google-auth`, в `main` пока не входит
- **Актуально на:** 2026-12-13 (публикация — https://shieruchu.github.io/planner/)
- **Спецификация:** [PRD.md](PRD.md) · **Оформление:** [DESIGN.md](DESIGN.md) · **Безопасность:** [SECURITY.md](SECURITY.md)
- **Предложения на будущее** вынесены в §9, временный mock-вход — в §10; частью v1 не являются

## 1. Назначение

Документ отвечает на вопросы «из чего состоит приложение», «что и где хранится»,
«как одно действие доходит до записи». Его читают перед правками данных, хранилища
и состояния, чтобы не сломать формат `cute-planner:v1` и сценарий из PRD §2.

## 2. Части приложения

Пять слоёв, каждый знает только о следующем. Сверху — то, что видит пользователь.

```
src/App.tsx                  какой месяц и день показаны, открыта ли шторка/полный день
   │  (view-состояние, колбэки)
   ▼
src/components/*             Header, MonthGrid, DayCell, TaskChip, TaskBand,
                             DayPanel, DayScreen, DayContext, TaskRow, TaskList,
                             TaskModal, Progress, ConfirmDialog
   │  (только показ, без хранения задач)
   ▼
src/hooks/useTasks.ts        массив задач в памяти + 11 операций + автосохранение
   │
   ▼
src/lib/storage.ts           чтение/запись localStorage, проверка формы, отсев старого демо
   │
   ▼
src/lib/{types,dates,plan,palette,ids}.ts   чистые правила без DOM и сети
```

В стороне от этой цепочки — **внешний контекст дня** (§11): `App` вызывает
`useDayExtras(selectedDay)`, тот читает `lib/holidays.ts` и `lib/weather.ts` поверх
`lib/publicApi.ts`. Это только чтение: слой не знает `useTasks` и не пишет в `storage.ts`.
Второй потребитель — сетка месяца: `useMonthHolidays(viewMonth)` отдаёт карту «дата →
название», `MonthGrid` передаёт её в `DayCell`, и ячейка рисует праздник статичным
бирюзовым чипом: без dnd-хука, без кнопок правки, вне `DayEntry`.

| Файл | Роль | Ключевые экспорты |
|---|---|---|
| `src/types.ts` | доменные типы | `Task`, `DeadlineTask`, `LongTask`, `Step` |
| `src/lib/dates.ts` | локальные ISO-даты, сетка месяца, подписи | `todayIso`, `addDays`, `diffDays`, `isValidIso`, `monthWeeks` |
| `src/lib/plan.ts` | распределение шагов, прогресс, просрочка, индекс дней, полосы | `distributeSteps`, `buildDayIndex`, `buildWeekBands`, `collectOverdue` |
| `src/lib/palette.ts` | цвет длинной задачи из названия | `taskColor` |
| `src/lib/ids.ts` | id задач и шагов | `makeId` (UUID v4) |
| `src/lib/storage.ts` | постоянное хранение и разовый отсев старого демо | `loadTasks`, `saveTasks`, `parseTasks` |
| `src/lib/publicApi.ts` | GET внешних данных, таймаут, «сбой = null» | `requestJson` |
| `src/lib/holidays.ts` | праздники года из Nager.Date | `parseHolidays`, `fetchHolidays`, `findHoliday` |
| `src/lib/weather.ts` | прогноз Open-Meteo, WMO-коды | `parseForecast`, `fetchForecast`, `describeWeather` |
| `src/hooks/useTasks.ts` | состояние + мутации | `addLong`, `addDeadline`, `updateLong`, `toggleStep`, `moveStep`, `shiftLong` |
| `src/hooks/useDayExtras.ts` | праздник и погода выбранного дня | `useDayExtras`, `DayExtras` |
| `src/hooks/useMonthHolidays.ts` | праздники видимых дней сетки: дата → название | `useMonthHolidays` |
| `src/components/DayContext.tsx` | строка контекста под заголовком дня | `DayContext` |
| `src/lib/mockAuth.ts` | временный mock: фиктивный аккаунт и сессия | `MOCK_ACCOUNT`, `MOCK_SESSION_KEY`, `loadMockSession`, `saveMockSession`, `clearMockSession`, `authenticateMock` |
| `src/hooks/useMockAuth.ts` | временное состояние mock-входа | `useMockAuth`, `signIn`, `signOut` |
| `src/components/AuthScreen.tsx` | полноэкранный mock-вход | `AuthScreen` |
| `src/components/ui/*` | 12 примитивов shadcn/ui | `Button`, `Dialog`, `AlertDialog`, `Card`, `Checkbox`, `Progress`, … |

Один экран без роутера: `Header → MonthGrid → DayPanel → footer`. Полноэкранный день,
шторка задачи и mock-вход — не маршруты, а состояние в `App` (`showDay`, `editor`, `authOpen`).
Mock-вход идёт отдельной веткой `AuthScreen → useMockAuth → mockAuth` и не трогает задачи;
данные по-прежнему идут через `useTasks` и `storage.ts`.

## 3. Сущности и поля

Сущностей три, различаются дискриминатором `kind`.

```ts
type Task = DeadlineTask | LongTask;

interface DeadlineTask {            // дедлайн на один день
  id: string;
  kind: 'deadline';
  title: string;
  date: string;                     // YYYY-MM-DD, локальная дата
  time?: string;                    // HH:MM, необязательно; нет — весь день
  done: boolean;
  createdAt: string;                // ISO-таймштамп UTC
}

interface LongTask {                // длинная задача с шагами
  id: string;
  kind: 'long';
  title: string;
  start: string;                    // YYYY-MM-DD
  end: string;                      // YYYY-MM-DD, end >= start
  steps: Step[];                    // вложены, отдельной сущности нет
  createdAt: string;
}

interface Step {                    // шаг внутри LongTask
  id: string;
  title: string;
  date: string;                     // YYYY-MM-DD
  done: boolean;
}
```

Тип поля `createdAt` — единственное место, где есть время и UTC; даты задач всегда
без времени. Поле пока не отображается и не влияет на сортировку.

**Обязательны все поля** — при чтении любая задача без обязательного поля отбрасывается
вместе со всем набором (§7). Практические требования:

| Поле | Требование |
|---|---|
| `kind` | `"deadline"` или `"long"` |
| `title` | непустая строка; в форме обрезается `trim()` |
| `date`, `start`, `end` | валидная `YYYY-MM-DD` (проверка «туда-обратно»), `end >= start` |
| `time` | отсутствует или валидная `HH:MM` (00:00–23:59); пустая строка невалидна |
| `steps` | массив; у каждого шага `id`, `title`, `date`, `done` |
| `done` | строгий `boolean`; у новой записи всегда `false` |
| `id` | генерируется приложением, формат не проверяется |

Пустой `steps: []` схема допускает, но интерфейс такого не создаёт: без шагов
подставляется `Finish <title>` на дату конца.

## 4. Связи и схема хранения (схема 1)

```
localStorage["cute-planner:v1"]                     одна JSON-строка
│
└─ { version: 1, tasks: Task[] }                    весь набор задач, плоский массив
      │
      ├─ kind = "deadline"                          ДЕДЛАЙН — детей нет
      │     id, title, date, done, createdAt
      │
      └─ kind = "long"                              ДЛИННАЯ ЗАДАЧА
            id, title, start, end, createdAt
            └─ steps: [ Step, … ]                   вложены; удалили задачу — ушли шаги
                  id, title, date, done
```

Связь «длинная задача → шаги» — **вложенность**, обратной ссылки `taskId` нет.
Порядок в `tasks` — порядок добавления; порядок в `steps` — порядок ввода.

Чего в данных **нет** — всё это вычисляется при рендере:

```
день       = deadline.date | диапазон start…end (полоса) | step.date (чип)
прогресс   = число steps с done=true  /  steps.length
просрочка  = !done && date < today    (перенос в «сегодня» только визуальный)
цвет       = hash(title) → одна из 5 пастельных пар из DESIGN.md
время      = deadline.time ?? «весь день»  (сортировка и подпись строки)
нагрузка   = deadlines + steps дня → free / light / busy / heavy
праздник   = внешний API по дате      (не Task, не хранится)
погода     = внешний прогноз по дате  (не Task, не хранится)
```

«День» — не сущность и не запись: он собирается индексом по датам в `buildDayIndex`.

## 5. Где и в каком виде хранятся данные

- **Место:** `window.localStorage` браузера, ключ **`cute-planner:v1`**, значение —
  одна JSON-строка `{ "version": 1, "tasks": [...] }`.
- **Привязка:** origin опубликованной страницы `https://shieruchu.github.io` (локально —
  `http://127.0.0.1:5173`). Другой origin, браузер или профиль — другой набор данных;
  данные с локального сервера на GitHub Pages не переносятся.
- **Когда читается:** один раз при запуске (`useState(() => loadTasks())`).
- **Когда пишется:** после **каждого** изменения — весь массив целиком
  (`useEffect` по `tasks` → `saveTasks`), а не отдельная задача.
- **Первый запуск:** ключа нет → пустой список; демо-задачи код не создаёт. Пустой набор сразу
  сохраняется (`useEffect` на монтировании).
- **Пустой массив** `[]` — валидные данные: удалил все задачи — набор остаётся пустым.
- **Старый демо-набор:** если в ключе лежат ровно 4 задачи с названиями `Return library books`,
  `Submit essay`, `Plan sister's birthday`, `Deep clean flat` (2 дедлайна + 2 длинные), `loadTasks`
  считает их демо-данными версии до 2026-11-20, пишет `console.info` и возвращает `[]`; далее
  пустой набор сохраняется. Любой набор с дополнительной или изменённой задачей не трогается.
- **Сброс:** кнопки `Reset demo` нет — сбрасывать нечего.
- **Время (ИДЗ2, 2026-12-12):** необязательное `time` у дедлайна, `HH:MM`; ключ, версия и
  остальные поля не менялись, старые наборы без `time` читаются как «весь день».
  Невалидное время отсеивает весь набор по общему правилу; при очистке поля свойство
  удаляется, а не записывается пустой строкой.
- **Ошибки:** битый JSON, чужая версия или невалидная задача → `console.warn` и пустой список;
  ошибка записи (квота, запрет) ловится `try/catch`, приложение живёт в памяти.
- **Mock-сессия:** отдельный ключ `planner:mock-session:v1`, значение
  `{ version: 1, email, signedInAt }`; пароля нет. Это не аккаунтные данные; удаление ключа =
  выход. `cute-planner:v1` не меняется.
- **Никакого сервера, IndexedDB и cookies.** Посмотреть руками: DevTools → Application →
  Local Storage → origin приложения (`https://shieruchu.github.io` или локальный адрес).
- **Внешние данные (§11):** праздники и погода не пишутся ни в один ключ `localStorage`;
  кеш — переменные модулей `holidays.ts` и `weather.ts` в памяти вкладки. В `localStorage`
  остаются только `cute-planner:v1` и (если вошли) `planner:mock-session:v1`.

## 6. Основное действие: «плюс» → сохранение задачи (схема 2)

Пример из PRD §9, проверка 1: длинная задача «Birthday prep», 10–19 ноября, 5 шагов.

```
[+] в шапке
  │  Header.tsx → onAdd
  ▼
App: editor = { task: null }                      App.tsx
  │
  ▼
TaskModal монтируется                            kind="deadline", date=выбранный день
  │  пользователь переключает на Multi-day
  ▼
kind="long", end=выбранный день, start=сегодня   дефолт
  │  (прошедший выбранный день → start = end)
  │  даты можно поправить; ввод: "Birthday prep", 10.11, 19.11, 5 строк
  ▼
превью «шаг → дата»                              distributeSteps: 10, 12, 15, 17, 19
  │
  ▼
Save → валидация                                 title не пуст, даты валидны, end ≥ start
  │
  ▼
App.handleSubmit → addLong(title, start, end, steps)         App.tsx
  │
  ▼
сборка объекта: id=UUID, createdAt=ISO,          useTasks.ts
steps[] с id и done=false
  │
  ▼
setTasks(prev => [...prev, task])                задача дописывается в конец
  │
  ▼
useEffect → saveTasks(tasks)                     storage.ts
  │
  ▼
localStorage["cute-planner:v1"] = JSON           запись целиком
  │
  ▼
перерисовка: чип в ячейке, полоса над неделей,   DayCell / MonthGrid
день дедлайна выбран и прокручен
```

Результат: задача видна в сетке (чипы в датах шагов, полоса 10–19 ноября), выбранным
остаётся день дедлайна (`end`), страница прокручивается к списку дня; после F5 всё на
месте, потому что запись уже в localStorage.

**Дефолты и просрочка.** У новой длинной задачи `end` = выбранный день, `start` = сегодня
(для прошедшего выбранного дня `start = end`); у новой задачи `Single day` дата = выбранный
день. Правка задачи дефолты не применяет. Секция **Overdue** считается от сегодняшнего дня
для любого выбранного дня, поэтому шаги свежей задачи не выглядят просроченными на её
дедлайне.

**Что получается в хранилище:**

```json
{
  "version": 1,
  "tasks": [
    {
      "id": "6f1c2a9e-3b47-4d1a-9f52-8c0e7a1d4b33",
      "kind": "long",
      "title": "Birthday prep",
      "start": "2026-11-10",
      "end": "2026-11-19",
      "steps": [
        { "id": "0b9d7c1e-5a2f-4c3b-9d61-7f2e1a0c4b01", "title": "Book venue",     "date": "2026-11-10", "done": false },
        { "id": "0b9d7c1e-5a2f-4c3b-9d61-7f2e1a0c4b02", "title": "Send invites",   "date": "2026-11-12", "done": false },
        { "id": "0b9d7c1e-5a2f-4c3b-9d61-7f2e1a0c4b03", "title": "Buy cake",       "date": "2026-11-15", "done": false },
        { "id": "0b9d7c1e-5a2f-4c3b-9d61-7f2e1a0c4b04", "title": "Order flowers",  "date": "2026-11-17", "done": false },
        { "id": "0b9d7c1e-5a2f-4c3b-9d61-7f2e1a0c4b05", "title": "Confirm guests", "date": "2026-11-19", "done": false }
      ],
      "createdAt": "2026-11-20T07:14:05.512Z"
    }
  ]
}
```

| Поле | Смысл |
|---|---|
| `version` | версия формата хранилища; не `1` — данные считаются чужими |
| `tasks` | весь набор задач; порядок = порядок добавления |
| `id` | UUID из браузера; ключ React и адрес для правки/удаления |
| `kind` | по нему код выбирает ветку: дедлайн или длинная задача |
| `start` / `end` | границы полосы и предел, за который шаг не перетащить |
| `steps[].date` | куда поставлен шаг; при правке дат пересчитывается заново |
| `steps[].done` | отметка чекбокса; прогресс считается, а не хранится |
| `createdAt` | момент создания в UTC; сейчас не используется |

## 7. Ограничения текущей реализации

1. **Один пользователь, одно устройство.** Нет реальных аккаунтов, серверной сессии и
   `userId`; данные принадлежат браузеру и origin. Есть только временный mock-вход (§10);
   реальный вход — предложение §9.4.
2. **Синхронная запись целым массивом** после каждого изменения: нет частичных
   обновлений, ретраев, очереди и откатов.
3. **Проверка «всё или ничего».** Одна невалидная задача → весь набор считается битым →
   пустой список, и `useEffect` сразу перезаписывает хранилище. Бэкапа и миграций версий нет.
4. **Запись на старте.** `useEffect` срабатывает при монтировании, поэтому пустой набор
   сохраняется сразу, ещё до действий пользователя.
5. **Нет асинхронных состояний.** `useTasks` не умеет `loading`/`error`; в интерфейсе
   нет места для ошибки сохранения — только `console.warn`.
6. **Выбор экрана не сохраняется.** После F5 месяц и день сбрасываются на сегодня,
   открытая шторка/полный день закрываются.
7. **Цвет зависит от названия**, а не от `id`: переименование меняет цвет полосы и шагов.
8. **Отображение:** в ячейке максимум 2 чипа и `+N`; полосы рисуются все (PRD §8 говорит
   про 2 дорожки в неделе — расхождение, см. §8).
9. **Перетаскивание** — только мышь (порог 6 px) и палец (долгое нажатие 380 мс);
   клавиатурного варианта нет.
10. **Тесты и CI (2026-12-12):** Vitest + Testing Library (54 теста) и Playwright (4 smoke);
    GitHub Actions запускает их, собирает и публикует только зелёную версию. Тестов на живые
    внешние API нет — проверяются парсеры и сценарий с недоступной сетью; проверка API
    остаётся ручной по PRD §9 проверка 7.
11. **Бандл одним чанком** 554.51 kB JS / 38.39 kB CSS (gzip 177.87 / 8.04); шрифты эмитятся всеми подмножествами.
12. **Данные не шифруются** и видны в DevTools; лимит localStorage — порядка 5 МБ на origin.
13. **Дефолты шторки** (`end` = выбранный день, `start` = сегодня) фиксируются при открытии:
    после полуночи дата не пересчитается, а повторное переключение на `Multi-day` снова
    подставит дефолты и сбросит ручные правки дат.
14. **Внешние данные требуют сети.** Без сети, при таймауте 6 с или ошибке API строка
    контекста скрывается; отдельного индикатора загрузки и кнопки «повторить» нет.
15. **Границы внешних данных:** праздники — только Россия и только год выбранной даты;
    погода — только Москва (геолокации нет) и 16 дней вперёд; прошлые даты обычно без погоды.
16. **Кеш внешних данных не переживает F5:** после перезагрузки оба запроса уходят заново;
    это осознанно, чтобы не добавлять ключи в `localStorage`.
17. **Внешние API — чужие сервисы:** лимиты, задержки и смена формата ответа скрывают строку;
    автотестов на сети нет, проверка ручная по PRD §9 проверка 7.
18. **Праздник в сетке меняет высоту ячейки:** неделя с праздником выше на строку чипа
    (при двух задачах ячейка 104 px на 390 px). Чип вне лимита `+N`, поэтому его нельзя
    спрятать, но и уменьшить ячейку нельзя.
19. **Пустой старт без демо-данных (2026-11-20):** демо-набора нет, `Reset demo` нет; старый
    демо-набор отсеивается только при точном совпадении четырёх названий, остальные наборы
    считаются пользовательскими.
20. **Время — только подпись (2026-12-12):** у дедлайна можно указать `HH:MM`, но
    длительности, часового пояса, напоминаний и проверки пересечений нет; просрочка
    считается по дате, а не по времени. Шаги длинных задач времени не имеют.
21. **Нагрузка — число пунктов, не часы (2026-12-12):** уровень зависит от количества
    дедлайнов и шагов дня (0 / 1–2 / 3–5 / 6+), выполненные входят в плановое число, полосы,
    праздники и Overdue не входят. Точной длительности задачи в модели нет, поэтому «занятые
    часы» не вычисляются.
22. **CSP только meta:** GitHub Pages не отдаёт HTTP-заголовки, поэтому `frame-ancestors`
    и HSTS задать нельзя; CSP вставляется в `<head>` production-сборки. Остаточные риски —
    в [SECURITY.md](SECURITY.md).

## 8. Известные расхождения с PRD

Фактическое поведение, отличающееся от текста спецификации; чинится отдельным решением.

| PRD | Код |
|---|---|
| §3 цвет «закреплён за задачей» | хеш **названия** (`palette.ts`) |
| §8 «в неделе видно до 2 дорожек» | рисуются все полосы (`MonthGrid`) |
| §3 секции «Deadlines → Steps today → Overdue» | порядок Overdue → Deadlines → **Steps** (`DayPanel`) |
| §3 строка «чекбокс, название, `2/5`, кнопки» | `2/5` в заголовке группы, чекбокс — в строке шага |
| §3 `overdue · from Nov 3` | бейдж `overdue` + отдельная дата `Nov 3` |

## 9. Предложения на будущее (не реализовано)

Порядок — по возрастанию риска; каждый пункт требует согласования PRD, потому что
меняет объём v1.

1. **Шов данных.** `src/data/repository.ts` с интерфейсом и двумя реализациями
   (`local` — текущая, `api` — будущая); `storage.ts` распадается на `schema`, `legacy`,
   `local`. UI и `plan.ts` при этом не меняются.
2. **Устойчивость.** Валидация по одной задаче, бэкап ключа перед перезаписью, `migrate()`
   по `version` вместо «чужая версия → пустой набор».
3. **Асинхронные мутации.** `status`/`error` в `useTasks`, оптимистичное обновление
   и откат; без визуальных изменений, пока сервера нет.
4. **Сервер, БД, вход.** Выбранный способ — email + password, Google позже; сессия в
   HttpOnly cookie, слой `data/repository`, вход без роутера (состояние в `App`, сброс —
   `?reset=`), `cute-planner:v1` не меняется, гостевые данные остаются локальными. Mock-вход уже
   реализован без сервера (§10); реальный вход и синхронизация — следующий этап. Подробно —
   [PLAN-2026-11-20-auth.md](PLAN-2026-11-20-auth.md). Таблицы `tasks` и `steps` вместо
   вложенности, `updatedAt`/`deletedAt`, `userId`, цвет в БД и политика конфликтов между
   устройствами остаются решениями следующего этапа.
5. **Гигиена.** Код-сплит, подмножества шрифтов, литеральные цвета в CSS → токены,
   удаление мёртвого кода (`.chip--step`, `ui/toggle.tsx`, `monthLabel`, `weekdayShort`,
   `WEEKDAY_LETTERS`), автотесты для `plan.ts` и миграций.

## 10. Mock-вход (временный, 2026-11-20)

**Это не аутентификация и не защита данных.** Слой существует только чтобы увидеть сценарий
входа, ошибки, F5 и выхода. Credentials лежат в коде и бандле, сессия — в `localStorage`,
задачи не разделяются по аккаунтам, письма не отправляются, Google нет. Любой с DevTools
может прочитать или подделать состояние; при реальном входе слой удаляется.

- **Файлы:** `src/lib/mockAuth.ts` (фиктивный аккаунт `anna@example.com` / `littleplans`,
  ключ `planner:mock-session:v1`, чтение/запись/очистка, `MockAuthError`),
  `src/hooks/useMockAuth.ts` (`user`, `signIn` с задержкой 450 мс, `signOut`),
  `src/components/AuthScreen.tsx` (полноэкранный вход, demo-блок, ошибки, глаз, Escape).
- **App:** `authOpen`/`signOutOpen`, `inert` на планере, футер гостя/вошедшего, confirm
  выхода; при открытом входе планер остаётся смонтированным, позиция скролла сохраняется.
  Кнопки `Reset demo` нет: приложение стартует с пустого списка.
- **Данные:** `cute-planner:v1`, `storage.ts`, `useTasks.ts`, `types.ts` не менялись. Сессия
  хранится отдельно, без пароля. Выход очищает только `planner:mock-session:v1`; задачи
  остаются.
- **Поведение:** вход `anna@example.com` / `littleplans` → `Signing in…` → футер
  `Mock · email` + `Sign out`; неверная пара → generic-ошибка, пароль очищается, сессии нет;
  F5 сохраняет вход; битый ключ удаляется; выход возвращает гостя.
- **Ограничения:** нет сервера, хеширования, срока сессии, rate limit, multi-tab и
  синхронизации; гость и mock-аккаунт видят один набор задач. Это не приватный режим и не
  production.

## 11. Внешние данные: праздники и погода (ИДЗ, 2026-11-20)

Две интеграции добавлены для итоговой сдачи ИДЗ, к объёму v1 не относятся и схему данных
не меняют. Обе — публичные API без ключа и регистрации, только чтение.

```
выбранный день (App.selectedDay)
  │
  ▼
useDayExtras(day)                     год дня; прогноз — один раз на вкладку
  ├─ fetchHolidays(year)              GET date.nager.at/api/v3/PublicHolidays/{year}/RU
  │     parseHolidays → только global, валидные date/name
  └─ fetchForecast()                  GET api.open-meteo.com/v1/forecast?…
        parseForecast → Map<"YYYY-MM-DD", DayWeather>
  │
  ▼
DayExtras { holiday, weather }        кеш в памяти модулей, inFlight-промис
  │
  ▼
DayContext                            пилюля праздника / иконка и подпись погоды
  │
  ▼
DayPanel и DayScreen                  под заголовком дня, без анимации

useMonthHolidays(viewMonth)           годы видимой сетки → Map<"YYYY-MM-DD", name>
  │
  ▼
MonthGrid → DayCell                   статичный чип .chip--holiday: первый, не таскается
```

| Источник | Запрос | Что берём | Ограничение |
|---|---|---|---|
| Nager.Date | `PublicHolidays/{год}/RU` | `date`, `name` (английский), `global !== false` | только Россия и только год выбранной даты |
| Open-Meteo | `/v1/forecast`, координаты Москвы, `timezone=Europe/Moscow` | `daily.time`, `weather_code`, `temperature_2m_max/min` | 16 дней, только Москва, без геолокации |

**Гарантии слоя:**

- `cute-planner:v1` не читается и не пишется: `Task` и `Step` не менялись, новых ключей
  `localStorage` нет, кеш живёт в памяти вкладки.
- Запросы не дублируются: кеш года и прогноза в модулях плюс `inFlight`-промис; двойной
  эффект StrictMode даёт один сетевой запрос.
- Сбой сети, таймаут (6 с через `AbortController`), не-2xx и битый JSON возвращают `null`;
  разбор даёт пустой список/карту, `DayContext` не рендерится, задачи работают. В консоль
  уходит одна `console.info`-запись на источник за сеанс.
- Один новый цвет: `--color-chip-turquoise` (`#D7EBE8`) для пилюли праздника, текст —
  `primary`. Погода новых токенов не получает: `primary` для иконки, `muted-foreground`
  для подписи.
- В сетке месяца праздник — не задача: `DayCell` рисует его обычным `span` (без
  `useDraggable` и без `payload`), он не входит в `DayEntry`, `tasksForDay`,
  `collectOverdue` и в `+N`; правка и удаление к нему неприменимы, потому что открывать
  нечего. Чип идёт первым, поэтому не скрывается задачами.

Проверка поведения и границы — PRD §9 проверка 7, ограничения — §7 п. 14–17.

## 12. Тесты, CI и публикация (ИДЗ2, 2026-12-12)

**Слои проверки.**

| Уровень | Где | Что проверяет |
|---|---|---|
| Чистые функции | `src/lib/*.test.ts` | даты и `isValidTime`, распределение шагов, прогресс, Overdue, `buildDayIndex`, `sortDeadlines`, `dayLoad`, валидация `parseTasks`, старый демо-набор, парсеры праздников и прогноза |
| Компоненты | `src/App.test.tsx` | пустой старт, создание дедлайна с временем и без, правка «All day», отметка, сохранение после перемонтирования, длинная задача и прогресс, пустое название, битое хранилище, XSS-payload |
| Браузер | `e2e/smoke.spec.ts` | главный сценарий и `F5` по собранному `dist`, ошибка формы, длинная задача, нагрузка `busy → heavy`, 320 px без переполнения, отсутствие `pageerror` |
| Публикация | job `smoke-live` | тот же браузерный сценарий по `https://shieruchu.github.io/planner/` |

**Команды:** `pnpm test` (Vitest, jsdom, `src/test/setup.ts` с заглушками `matchMedia`,
`ResizeObserver`, pointer capture и запретом сети), `pnpm test:e2e` (Playwright, поднимает
`vite preview` из `dist/`), `pnpm build` (`tsc --noEmit && vite build`), `pnpm typecheck`.

**Workflow** `.github/workflows/ci.yml` (Node 24, pnpm 11.28.5, `--frozen-lockfile`):

1. `verify` — `pnpm audit --prod --audit-level=high`, gitleaks 8.30.1 (бинарник скачивается
   с проверкой sha256, полная история, отказ при shallow clone), `pnpm test`, `pnpm build`,
   Chromium, `pnpm test:e2e`.
2. `deploy` — только `main` и только после `verify`: повторная сборка, `configure-pages`,
   `upload-pages-artifact` (`dist`), `deploy-pages`; окружение `github-pages`, ветка `main`.
3. `smoke-live` — ждёт ответа Pages и запускает `pnpm test:e2e` с
   `E2E_BASE_URL=${{ needs.deploy.outputs.page_url }}`; артефакты со скриншотами.

**Сборка для Pages:** `vite.config.ts` использует `base: './'`, поэтому одни и те же
относительные `assets/` работают и в корне preview, и в подпути `/planner/`. В production
в `<head>` до скриптов вставляется CSP-meta (`default-src 'self'; script-src 'self';
style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'
https://date.nager.at https://api.open-meteo.com; object-src 'none'; base-uri 'none';
form-action 'none'`), в dev её нет. `index.html` содержит `referrer: no-referrer`.

**Ссылки:** приложение — https://shieruchu.github.io/planner/, репозиторий —
https://github.com/shieruchu/planner, запуски — https://github.com/shieruchu/planner/actions.
Аудит и остаточные риски — [SECURITY.md](SECURITY.md), шаги плана — [PLAN-2026-12-12-idz2.md](PLAN-2026-12-12-idz2.md).

## 13. Облако: Supabase, RLS и realtime (v3, ветка `feat/google-auth`)

**Слои.** `src/lib/supabase.ts` (клиент, env, `appBaseUrl`) → `src/hooks/useAuth.ts`
(Google OAuth PKCE, демо email/password, сессия) и `src/lib/cloudStore.ts`
(`load`/`save`/`subscribe`) → `src/hooks/useCloudTasks.ts` (оптимистичные мутации, очередь
сохранений, realtime reload) → `App` выбирает `guest` (`useTasks`) или `cloud`.

**Схема.** `cute-planner:v1`, `version: 1` и `Task`/`Step` не меняются. Облако хранит один
JSONB-документ `tasks` на пользователя:

```
supabase/migrations/001_planner_state.sql
  planner_state(user_id uuid pk → auth.users, tasks jsonb, updated_at timestamptz)
  RLS: for all to authenticated using (auth.uid() = user_id) with check (...)
  trigger updated_at; replica identity full; publication supabase_realtime
```

**Поток входа.** `signInWithOAuth({ provider: 'google', redirectTo: appBaseUrl(),
queryParams: { prompt: 'select_account' } })`; возврат на `/planner/` или
`127.0.0.1:5173/`; Supabase JS обменивает PKCE-код, `onAuthStateChange` ставит сессию;
OAuth-параметры вычищаются. Демо-вход — `signInWithPassword` для заранее созданных A/B.

**Синхронизация.** Загрузка: `select tasks where user_id = auth.uid()`; нет строки →
`insert({ user_id, tasks: [] })`. Мутация → состояние сразу, затем очередь `upsert` с
`onConflict: 'user_id'` (debounce 300 мс). Realtime: канал `planner_state:<uid>` на
`postgres_changes` с фильтром `user_id`; событие вызывает debounce-reload (150 мс).
Last-write-wins, документ не мержится; при ошибке сохранения — `Sync error · Retry`.

**Гость/аккаунт.** Гость — `cute-planner:v1`, без сети. Аккаунт — облако; в `localStorage`
только Supabase-сессия и `planner:imported:<uid>`. Импорт — копия гостевых задач, локальная
копия остаётся; выход возвращает к гостю.

**Env/CSP.** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (публичный anon key; защита RLS).
`vite.config.ts` через `loadEnv` добавляет `https://<host>` и `wss://<host>` в `connect-src`.
Без env приложение guest-only, вход скрыт; CI на `main` требует env, иначе деплой падает.

**Ограничения.** Сессия в `localStorage` (SPA); last-write-wins; Google consent в Testing
пускает только test users; Supabase free tier засыпает; RLS проверяется вручную/демо A/B
([SUPABASE.md](SUPABASE.md) §6), сервисный ключ в клиенте отсутствует.
