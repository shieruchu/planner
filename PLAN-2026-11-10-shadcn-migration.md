# План миграции на shadcn/ui

- **Статус:** реализовано 2026-11-10 (в составе применения DESIGN.md)
- **Связь с правкой 2026-11-20:** [PLAN-2026-11-20-long-task-defaults.md](PLAN-2026-11-20-long-task-defaults.md) — дефолты шторки и просрочка от сегодня; этот план не менялся.
- **Сверено с кодом:** 2026-11-20 — план выполнен; известные отклонения реализации — [ARCHITECTURE.md](ARCHITECTURE.md) §8
- **Связанные документы:** [PRD.md](PRD.md), [PLAN-2026-11-10-layout-v2.md](PLAN-2026-11-10-layout-v2.md)
- **Ограничения задачи:** не менять компоновку, не добавлять функции, сохранить тексты, сценарий и данные в `localStorage`

## 1. Проверка доступности

| Проверка | Результат |
|---|---|
| npm-реестр | `shadcn` 4.23.0 (Node ≥20.18.1, у нас 24.21), `tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5 |
| Совместимость с Vite 8 | peer `@tailwindcss/vite`: `^5.2 \|\| ^6 \|\| ^7 \|\| ^8` — текущий Vite 8.3.7 подходит |
| Radix | `react-slot` 1.5.0, `react-checkbox` 1.4.1, `react-dialog` 1.3.1, `react-progress` 1.2.1, `react-toggle-group` 1.2.1, `react-toggle` 1.2.1, `react-label` 2.1.17, `react-separator` 1.2.0, `react-alert-dialog` 1.2.1 — peer `react ^19` есть |
| Реестр компонентов | `https://ui.shadcn.com/r/index.json` → 200 (60 KB); `…/r/styles/new-york/<name>.json` → 200, без авторизации |
| CLI | во временной папке: `shadcn --version` → 4.23.0; `add --dry-run/--yes/--cwd/--overwrite`, `init -t vite --base radix --css-variables` |
| Сборка стека | временное приложение React 19 + Vite 8 + `@tailwindcss/vite`: `vite build` exit 0, утилиты в CSS сгенерированы |
| Ограничение песочницы | `pnpm dlx shadcn` падает (dlx-кэш вне workspace) → CLI ставится devDependency и вызывается через `pnpm exec`; при EPERM на `child_process` зависимости ставятся отдельно, а файлы компонентов забираются из registry JSON |

Компоненты shadcn копируются в репозиторий как исходники (MIT).

## 2. Инвентаризация и маппинг

| Сейчас | Где | Компонент | Что сохраняется |
|---|---|---|---|
| `nav-btn` ‹ › | Header | `Button` variant=outline size=icon + `ChevronLeft/Right` | 44×44, рамка, позиция |
| `today-btn` «Today» | Header | `Button` variant=outline | текст, размер |
| `btn` «Open day» | DayPanel | `Button` variant=outline | текст, место |
| `btn--primary` «Save» | TaskModal | `Button` | цвет `#7a5cd0` через токен |
| `btn--ghost` «Cancel» | TaskModal | `Button` variant=ghost | — |
| `icon-btn` ✕ | TaskModal | `Button` ghost icon + `DialogClose` | 44 px |
| `ds-back` ‹ | DayScreen | `Button` outline icon | 44 px |
| `icon-btn` ✎ / ✕ | TaskRow | `Button` ghost icon + `Pencil` / `X` | aria-label, 44 px |
| `link-btn` «Reset demo» | футер | `Button` variant=link | текст, место |
| `fab` + | App / DayScreen | `Button` size=icon + `Plus`, класс `.fab` | 56 px, круглая, позиция |
| `tap-check` + `.check` | TaskRow | `Checkbox` в обёртке 44 px | отметка, aria, зачёркивание |
| `<input>` Title | TaskModal | `Input` | placeholder, 16 px |
| `<input type="date">` ×3 | TaskModal | `Input type="date"` | нативный пикер |
| `<textarea>` Steps | TaskModal | `Textarea` | 96 px, resize |
| `<span>` подписи | TaskModal | `Label` | Title / Date / Start / End / Steps |
| `type-toggle` | TaskModal | `ToggleGroup` type=single | «Single day / Multi-day», disabled при правке |
| `.progress` | TaskRow / DayScreen | `Progress` | высота 4 px, ширина 44 px, подпись `1/5` |
| `overdue` / `Today` / `In 2 days` | TaskRow / DayScreen | `Badge` | тексты и цвета |
| `.modal` + `.modal__sheet` | App | `Dialog` (overlay/content) + стили шторки | нижняя шторка на мобиле, центрирование на десктопе |
| `.panel-section` | DayPanel / DayScreen | `Card` (Header/Title/Content) | секции Deadlines / Steps / Long tasks |
| `window.confirm` | App | `AlertDialog` | удаление задачи и Reset demo |

**Остаётся кастомным:** сетка месяца, ячейки дней, полосы длинных задач и дорожки недель, токены палитры, позиционирование FAB.

**Решения владельца:** модалка — `Dialog` со стилями текущей шторки; подтверждения — `AlertDialog`; секции — `Card`.

## 3. Зависимости

**Runtime:** `@radix-ui/react-slot` ^1.5.0, `@radix-ui/react-checkbox` ^1.4.1, `@radix-ui/react-dialog` ^1.3.1, `@radix-ui/react-progress` ^1.2.1, `@radix-ui/react-toggle-group` ^1.2.1, `@radix-ui/react-toggle` ^1.2.1, `@radix-ui/react-label` ^2.1.17, `@radix-ui/react-alert-dialog` ^1.2.1, `class-variance-authority` ^0.7.1, `clsx` ^2.1.1, `tailwind-merge` ^3.7.0, `lucide-react` ^1.71.0.

**Dev:** `tailwindcss` ^4.3.5, `@tailwindcss/vite` ^4.3.5, `shadcn` ^4.23.0.

Ожидаемый прирост бандла — около 45–60 kB gzip (Radix + иконки), замер после миграции. Отдельного рантайма shadcn нет.

## 4. Настройка проекта

1. `components.json`: style `new-york`, `tailwind.css` → `src/index.css`, `baseColor: neutral`, `cssVariables: true`, алиасы `@/components`, `@/components/ui`, `@/lib/utils`, `@/lib`, `@/hooks`.
2. `src/lib/utils.ts` — `cn` на `clsx` + `tailwind-merge`.
3. `tsconfig.json`: `baseUrl` + `paths["@/*"] = ["./src/*"]`; `vite.config.ts`: `resolve.alias["@"] → /src`, плагин `tailwindcss()`.
4. `src/index.css`: `@import "tailwindcss";` в начале и `@theme inline` с маппингом палитры: `--color-primary #7a5cd0`, `--color-primary-foreground #fff`, `--color-background #f7f5fb`, `--color-foreground #241f2e`, `--color-card #fff`, `--color-border #e6e1ef`, `--color-muted-foreground #7c7488`, `--color-destructive #cf4636`, `--radius: 1rem`. Существующие правила остаются как есть.
5. Компоненты: `pnpm exec shadcn add button input textarea label checkbox progress badge toggle-group dialog card alert-dialog` → `src/components/ui/`. Fallback — те же файлы из registry JSON.

## 5. Порядок замен

1. Сначала Tailwind «вхолостую»: только импорт и токены, без замены элементов → сборка и скриншоты, проверка, что preflight ничего не сдвинул.
2. Header (`Button`, иконки).
3. DayPanel и DayScreen (`Button`, `Badge`, `Card`).
4. TaskRow (`Checkbox`, `Button`-иконки, `Badge`), Progress (`Progress`).
5. TaskModal (`Dialog`, `Input`, `Textarea`, `Label`, `ToggleGroup`, `Button`).
6. Fab (`Button` с классом `.fab`), футер (`Button` variant=link), подтверждения (`AlertDialog`).
7. Удаление мёртвого CSS только для заменённых элементов: `.btn*`, `.icon-btn`, `.tap-check`, `.check*`, `.type-toggle*`, `.progress*`, `.modal*`, `.panel-section`. Остаются `.fab`, `.cell*`, `.week*`, `.band*`, `.calendar*`.
8. Финальные замеры: сценарий §9 PRD, скриншоты 390×844, bundle size.

## 6. Риски

- **Tailwind preflight** меняет базовую типографику и границы → визуальный дифф; снимаем шагом 1 и правим базовый слой.
- **Уменьшение зон тапа:** у `Button` по умолчанию 36 px → задаём `h-11` (44 px), проверяем замером.
- **Dialog:** Radix управляет фокусом и порталом; нашу ручную блокировку скролла в `TaskModal` убираем, чтобы не было двойной. z-index: overlay 50 > экран дня 35 > FAB на экране дня 40 — открытие задачи из полного дня проверить отдельно.
- **Card** может изменить внутренние отступы секций → сравнение скриншотов.
- **CLI в песочнице:** `child_process` может дать EPERM → заранее ставим зависимости, компоненты берём из registry.
- **PRD §5** сейчас запрещает «библиотеки компонентов» — при реализации пункт переписывается под исключение для shadcn.
- **Bundle size** растёт; фиксируем до/после.

## 7. Критерии приёмки

1. На 390×844 компоновка, отступы и зоны тапа ≥44 px не изменились (сравнение скриншотов до/после).
2. Функции, тексты и сценарий §9 PRD без изменений; данные `cute-planner:v1` читаются без миграции.
3. Перечисленные элементы собраны из shadcn; их кастомные CSS-классы удалены.
4. `pnpm build` зелёный, консоль без ошибок, новых функций нет.

## 8. Что не меняется

Ключ и схема localStorage, набор текстов интерфейса, состав экранов и компоновка, правила распределения шагов и просрочки, палитра длинных задач, позиция FAB, отсутствие тестов на этом этапе.

## 9. Ход работ

- [ ] Зависимости и `components.json`, alias `@`, Tailwind + токены.
- [ ] Проверка preflight (скриншоты до/после).
- [ ] Header, DayPanel, DayScreen.
- [ ] TaskRow, Progress, Badge.
- [ ] TaskModal (Dialog + поля + ToggleGroup).
- [ ] Fab, футер, AlertDialog, Card для секций.
- [ ] Удаление мёртвого CSS.
- [ ] Сборка, замеры, скриншоты, обновление PRD.
