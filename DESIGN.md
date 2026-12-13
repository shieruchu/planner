---
version: alpha
name: Little Plans
description: Warm editorial planner for phones — ivory paper, espresso ink, petal-rose accents, one serif voice for dates, hairlines instead of shadows.
---

# Little Plans — Design System

## Overview

Little Plans — мобильный планер, который должен ощущаться как аккуратный бумажный
ежедневник: тёплая слоновая кость, эспрессо-чернила, пыльно-розовая лента. Аудитория —
женщины, которые планируют и мелкие дела, и длинные многошаговые проекты, поэтому
интерфейс обязан оставаться спокойным и читаемым при плотном списке: тактильным и
личным, но не детским и не корпоративным.

Иерархия держится на бумажных тонах и волосяных линиях, а не на тенях. Один серифный
голос отдан датам и месяцу, всё функциональное набрано нейтральным гротеском. Розовый
акцент один и обозначает действие и выбранный день. Плотность средняя: сетка месяца и
список дня живут на одном экране. Декор согревает страницу и никогда не спорит с задачами.

Шапка оформлена как обложка книжки: квадратная плитка-обложка с искрой, надстрочное
название издания и короткий серифный девиз. Месяц подаётся крупным «героем»: название
эспрессо и год пыльно-розовым.

## Colors

Три бренд-цвета взяты из [карточки палитры](docs/references/palette-deep-espresso.jpg);
композиция и настроение — из [календарного референса](docs/references/calendar-october-book.jpg).
Розовый акцент и набор пастели для чипов выведены из календарного образца.

- **Deep Espresso (#3E2723)** — весь основной текст, числа дней, заголовки. Никогда не чистый чёрный.
- **Petal Reverie (#F4C9D6)** — мягкая подложка: заливка выбранного дня, плитка-обложка, пустые состояния.
- **Terra Rose (#9C5560)** — единственный интерактивный цвет: главные кнопки, кнопка добавления в шапке, круг выбранного дня, заливка прогресса, фокус-кольцо. Нажатое состояние темнее.
- **Ivory Hearth (#F5F0E6)** — фон страницы. Карточки на полшага светлее, внутренние колодцы на полшага темнее.
- **Год (#B27B7A)** — пыльно-розовый только для года в «герое месяца».
- **Пастель для чипов** — мята, лаванда, сливочный, румяный, шалфей; у каждой заливки свой тёмный текст, проходящий AA. **Шаг длинной задачи носит цвет своей задачи** (тот же, что у полосы), поэтому по цвету видно, к какой задаче он относится; дедлайны всегда румяные. Пастель обозначает задачи и никогда не используется как UI-акцент.
- **Бирюза праздника (#D7EBE8)** — седьмая пастель, единственное добавление 2026-11-20: пилюля государственного праздника в строке контекста дня. Пастель держит эспрессо-текст (`primary`), как и остальные чипы; никакой другой элемент её не использует.
- **Семантика** — просрочка: румяная заливка с глубоким розовым текстом; выполнено: приглушённые чернила с зачёркиванием.

```yaml
colors:
  primary: "#3E2723"
  primary-soft: "#5C463C"
  secondary: "#F4C9D6"
  secondary-wash: "rgba(244, 201, 214, 0.40)"
  tertiary: "#9C5560"
  tertiary-strong: "#7E414B"
  overdue: "#8E3F49"
  year: "#B27B7A"
  neutral: "#F5F0E6"
  surface: "#FFFCF6"
  surface-muted: "#F0E9DC"
  line: "#E6DCCD"
  muted: "#6F6055"
  on-primary: "#FFF6F2"
  tile: "#F6D7DE"
  tile-ink: "#9C5560"
  chip-mint: "#DDEBE1"
  chip-mint-ink: "#3F6B52"
  chip-lavender: "#E7E1F1"
  chip-lavender-ink: "#5B4B7A"
  chip-butter: "#F6ECD2"
  chip-butter-ink: "#7A6234"
  chip-blush: "#FADEE6"
  chip-blush-ink: "#8E3F49"
  chip-sage: "#E3EADF"
  chip-sage-ink: "#4F6350"
  chip-turquoise: "#D7EBE8"
  done: "#9A8B7C"
```

## Typography

Два голоса. **Playfair Display** — дисплейная антиква, только месяц-«герой» (одна
строка: название и год рядом), дата в полноэкранном дне и крупные цифры пустых
состояний. **Inter** — все функциональные строки, подписи, чипы, кнопки. Надписи
набраны капсом с широкой разрядкой; цифры в сетке табличные, чтобы колонки не
«дрожали». Начертаний на экране не больше двух.

```yaml
typography:
  display-month:
    fontFamily: Playfair Display
    fontSize: 42px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.02em
  display-year:
    fontFamily: Playfair Display
    fontSize: 42px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: -0.01em
  display-day:
    fontFamily: Playfair Display
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.15
  tagline:
    fontFamily: Playfair Display
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: -0.01em
  eyebrow:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.18em
  nav-month:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.45
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
  label-caps:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.14em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
  cell-num:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1
    fontFeature: "tnum"
  chip:
    fontFamily: Inter
    fontSize: 9px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.01em
  button:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1
  caption:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.3
```

## Layout

Одна колонка, мобильный первый, на широких экранах центрируется на 560 px. Поле
страницы 16 px, внутренний отступ карточек 14 px, между блоками 10 px.

Сверху вниз: шапка-обложка (плитка 44 px + надстрочное название + девиз, справа круглая
кнопка добавления 52 px), карточка календаря с «героем месяца» **в одну строку 42 px**
(название месяца эспрессо, год рядом розовым), ряд управления (пилюля `Today`, две
круглые стрелки), строка дней недели, недели с волосяными линиями, список выбранного
дня. Сетка — 7 равных колонок, ячейка не ниже 60 px. Дорожки длинных задач — 14 px под
линией недели. Все управляющие элементы сохраняют зону 44 px, поля ввода — 16 px, чтобы
iOS не зумил. Шторка задачи — во всю ширину с отступом под safe-area. В полноэкранном дне
добавление — иконочная кнопка 44 px в шапке экрана.

**Прокрутка.** Месяц и список дня — одна страница: карточка календаря идёт сверху,
список выбранного дня начинается сразу под ней и открывается обычной прокруткой вниз.
Вложенных прокручиваемых областей внутри календаря нет; тело страницы остаётся
единственным скроллом.

```yaml
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  page: 16px
  card: 14px
  gap: 10px
  hero-gap: 12px
  cell-min-height: 60px
  lane-height: 14px
  tap-target: 44px
  column-max: 560px
```

## Elevation & Depth

Глубина — **слои бумаги**, а не тень. Страница — Ivory Hearth, карточки на шаг светлее,
колодцы на шаг темнее, разделение — волосяная линия 1 px. Тень разрешена только шторке
задачи: тёплая и слабая (`rgba(62, 39, 35, 0.16)`, размытие не больше 24 px). Никакого
стекла, градиентов и цветных свечений. Плавающей кнопки над контентом нет: добавление
живёт в шапке.

## Shapes

Контейнеры — мягкие бумажные блоки, управление — пилюли и круги. Острых углов в
интерфейсе нет.

```yaml
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  section: 24px
  card: 28px
  sheet: 28px
  full: 9999px
```

## Components

Кнопки — пилюли: главная Terra Rose с тёплым белым текстом, контурная — пилюля на
`surface` с волосяной рамкой, призрачная — только текст, иконочные — круги 44 px.
Кнопка добавления — круг 52 px Terra Rose в правом верхнем углу шапки, с той же иконкой
«плюс» в тёплом белом. Плитка-обложка — квадрат 44 px с заливкой Petal Reverie и розовой
искрой. Чипы событий — пилюли 8 px с пастельной заливкой и тёмным текстом, могут нести
точку 4 px; полосы длинных задач — дорожки 14 px, пастельная заливка, тёмная подпись,
прямые края на стыке недель. Выбранный день — круг Terra Rose под числом и заливка Petal
Reverie по ячейке; «сегодня» сохраняет волосяное кольцо, видимое и при выбранном дне.
Секции-карточки несут заголовок в `label-caps`. Поля ввода 44 px с волосяной рамкой и
розовым фокус-кольцом. Прогресс — линия 4 px. Просрочка — румяный бейдж. Строка внешнего
контекста дня — пилюля праздника в бирюзовой пастели с эспрессо-текстом и погода:
контурная иконка 18 px в эспрессо, подпись 11 px в `muted`; строка не интерактивна,
не анимируется и исчезает целиком, если данных нет. Тот же бирюзовый токен рисует чип
праздника в ячейке сетки месяца: первый чип, 9 px, ellipsis, курсор обычный — праздник
не задача, его нельзя перетащить или открыть на правку.

**Аккаунт и облако (2026-12-13, v3).** `AuthScreen` повторяет полноэкранный `day-screen`,
но содержит одну основную кнопку `Continue with Google` (пилюля Terra Rose, монохромная `G`
в круге — осознанное исключение из запрета многоцветных иконок), под ней текстовая ссылка
`Use a reviewer demo account`, раскрывающая email/password для синтетических демо-аккаунтов.
Новых цветов нет. Вошедший футер: бейдж `Cloud`, email (truncate) и `Sign out`; статус
`Saving…` / `Sync error · Retry` — `caption` в `muted`, без анимации. `Cloud` — контурный
бейдж, как `Mock` раньше; демо-подпись не выдаёт себя за защиту.

**Нагрузка дня (2026-12-12).** Индикатор — три мини-пипса 4×3 px с шагом 2 px под чипами
ячейки: заполнено 1/2/3 для light/busy/heavy, у free пипсов нет. Пустой пипс — `line`,
заполненный — `muted`; это чернильный измеритель, а не пастельный чип, пастель остаётся
задачам. В панели дня и полном дне тот же смысл передаёт текст `Busy day · 4 items ·
2 timed` в `caption`/`muted`; уровень не анимируется. В строке дедлайна время `09:00`
набрано 11 px tabular-nums в `muted` слева от чекбокса и не сдвигает зону тапа.

Перетаскивание (dnd-kit): долгое нажатие 380 мс на чипе или полосе (мышь — сразу),
перетаскиваемый элемент гаснет до 35 %, «призрак» чипа следует за указателем с лёгким
наклоном и тенью, цель подсвечивается `secondary-wash` с кольцом `primary`. Анимация
входа/выхода задач — Motion, 180 мс; при `prefers-reduced-motion` мгновенно.

```yaml
components:
  logo-tile:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.tile-ink}"
    rounded: "{rounded.lg}"
    size: 44px
  hero-month:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    typography: "{typography.display-month}"
  hero-year:
    backgroundColor: transparent
    textColor: "{colors.year}"
    typography: "{typography.display-year}"
  eyebrow-label:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    typography: "{typography.eyebrow}"
  tagline-text:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    typography: "{typography.tagline}"
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 44px
    padding: 16px
  button-primary-pressed:
    backgroundColor: "{colors.tertiary-strong}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 44px
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 44px
  button-icon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 44px
  button-add:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 52px
  button-add-inline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    size: 44px
  account-badge:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    border: "{colors.line}"
  google-sign-in:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 44px
  chip-deadline:
    backgroundColor: "{colors.chip-blush}"
    textColor: "{colors.chip-blush-ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.sm}"
    padding: 4px
  chip-step:
    backgroundColor: "{colors.chip-lavender}"
    textColor: "{colors.chip-lavender-ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.sm}"
    padding: 4px
  chip-holiday:
    backgroundColor: "{colors.chip-turquoise}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 6px
  drop-target:
    backgroundColor: "{colors.secondary-wash}"
    rounded: "{rounded.md}"
  band-long:
    backgroundColor: "{colors.chip-mint}"
    textColor: "{colors.chip-mint-ink}"
    typography: "{typography.chip}"
    rounded: "{rounded.sm}"
    height: 14px
  day-cell:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    typography: "{typography.cell-num}"
    rounded: "{rounded.md}"
    height: 60px
  day-cell-selected:
    backgroundColor: "{colors.secondary-wash}"
    textColor: "{colors.primary}"
  day-late-dot:
    backgroundColor: "{colors.overdue}"
    rounded: "{rounded.full}"
    size: 6px
  day-circle-selected:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 30px
  card-section:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 44px
  sheet:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.sheet}"
    padding: "{spacing.lg}"
  badge-overdue:
    backgroundColor: "{colors.chip-blush}"
    textColor: "{colors.chip-blush-ink}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: 6px
  day-load:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    rounded: "{rounded.full}"
    size: 3px
  day-load-empty:
    backgroundColor: "{colors.line}"
  day-load-filled:
    backgroundColor: "{colors.muted}"
  time-label:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    typography: "{typography.caption}"
  progress-track:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.full}"
    height: 4px
  progress-fill:
    backgroundColor: "{colors.tertiary}"
    rounded: "{rounded.full}"
    height: 4px
```

## Do's and Don'ts

- Do держать страницу на Ivory Hearth, а карточки на `surface`; не заливать экран чистым белым.
- Do использовать Playfair Display только для месяца-«героя», даты полного дня и крупных цифр; не набирать серифом списки и кнопки.
- Do оставлять Terra Rose одному действию на экран и выбранному дню; не вводить синий, фиолетовый и насыщенный зелёный как UI-акценты.
- Do разделять волосяными линиями и слоями бумаги; не добавлять тени карточкам.
- Do сохранять зоны 44 px и кегль полей 16 px; не ужимать контролы, чтобы влезло больше строк.
- Do держать пастель только в чипах и полосах, всегда с тёмным текстом; не красить пастелью кнопки и заголовки.
- Do красить чип шага цветом его задачи — тем же, что у полосы; дедлайн всегда румяный. Это единственный способ показать принадлежность шага.
- Do показывать нагрузку дня чернильными пипсами и подписью в `muted`; не кодировать её пастелью, не заменять ею чипы и не считать в неё праздник, полосы и Overdue.
- Do выводить время дедлайна подписью 11 px tabular-nums в `muted` слева от чекбокса; не сдвигать зону 44 px и не набирать время серифом.
- Do начинать перенос только долгим нажатием 380 мс; движение раньше — прокрутка. Перетаскивание — единственная неочевидная механика: подсвечивайте цель и не двигайте её без подтверждения пальцем.
- Don't делать праздник перетаскиваемым или редактируемым: он подпись дня, а не задача. В сетке это отдельный бирюзовый чип первым в ячейке; в лимит двух чипов задач и в `+N` он не входит, курсор над ним обычный.
- Don't менять цвет шага по типу или статусу — принадлежность важнее статуса, статус показывают зачёркивание и приглушение.
- Do сохранять мягкие углы; не смешивать острые и скруглённые формы в одном экране.
- Do держать иконки контурными 18–20 px в эспрессо; не использовать эмодзи и многоцветные иконки.
- Don't переносить из образца то, что не является частью продукта: кнопку поиска, переключатель вида `Month`, счётчики, декоративные подписи месяца.
- Don't копировать чужие брендовые строки: название издания и девиз принадлежат продукту, а не образцу.
- Do анимировать только появление и удаление задач (Motion, 180 мс, прозрачность + масштаб 0.92) и шторку (150 мс); всё остальное неподвижно. При `prefers-reduced-motion` движение отключается полностью.
- Don't анимировать навигацию, смену месяца, прокрутку и полосы длинных задач — эти изменения должны быть мгновенными.
- Do держать WCAG AA: 4.5:1 для обычного текста, 3:1 для крупного дисплейного.

## Iconography

Контурные иконки (Lucide), штрих 1.5 px, 18–20 px в строках и 20 px внутри иконочных
кнопок 44 px. Цвет всегда эспрессо; розовый — только для активного состояния. Плитка
обложки использует ту же искру-иконку в розовом. Заливных иконок и эмодзи нет.

## Implementation Notes

Токены ложатся на существующие CSS-переменные проекта, чтобы запланированные компоненты
shadcn/ui унаследовали оформление:

```css
:root {
  --background: #F5F0E6;
  --foreground: #3E2723;
  --card: #FFFCF6;
  --card-foreground: #3E2723;
  --primary: #9C5560;
  --primary-foreground: #FFF6F2;
  --secondary: #F4C9D6;
  --secondary-foreground: #3E2723;
  --muted: #F0E9DC;
  --muted-foreground: #6F6055;
  --border: #E6DCCD;
  --input: #E6DCCD;
  --ring: #9C5560;
  --radius: 28px;
}
```

- `Little Plans` — имя дизайн-системы. Продукт называется **Planner**; в интерфейсе бренд задают надстрочник `THE PLANNER BOOK` и девиз, отдельного заголовка `Planner` нет.
- **Реализовано 2026-11-10:** токены живут в `src/index.css` (`@theme inline`), компоненты — `src/components/ui` (shadcn/ui). «Герой» — одна строка 42 px; список дня идёт сразу под карточкой календаря и открывается прокруткой страницы. Поля ввода — 44 px, радиус 12 px (класс `.field-control`). Система применена целиком; последняя проверка — `pnpm build` и прогон сценариев PRD 1–9. Документация сверена с кодом 2026-11-20; визуальная перепроверка — после mock-входа 2026-11-20 (скриншоты 390/320), после внешних интеграций 2026-11-20 (390/320, праздник 4 ноября, погода, консоль чистая), после чипа праздника в сетке 2026-11-20 (`.review/grid-390-holiday.png`, `.review/grid-320-holiday.png`, `.review/grid-390-cell.png`) и после пустого старта 2026-11-20 (`.review/empty-390.png`, `.review/empty-320.png`); после ИДЗ2 2026-12-12 — время в строке и пипсы нагрузки (`.review/idz2-390-load.png`, `.review/idz2-320-load.png`).
- **Mock-вход (2026-11-20):** полноэкранный экран входа использует `day-screen`, `field-control`, `button-primary` и существующие токены; новых цветов, шрифтов и анимаций нет. Футер: `Demo sign in` у гостя, `Mock` + email + `Sign out` у вошедшего, ссылки 44 px. Кнопки `Reset demo` больше нет (2026-11-20): приложение стартует с пустого списка, сбрасывать нечего. Это временный слой без защиты данных; см. [PLAN-2026-11-20-auth.md](PLAN-2026-11-20-auth.md) §12.
- **Внешние данные — праздники и погода (2026-11-20, ИДЗ):** добавлен один токен `chip-turquoise` (`#D7EBE8`) и компонент `chip-holiday`; погода новых токенов не получает — иконка Lucide 18 px в `primary`, подпись `11 px` в `muted-foreground`, оба из DESIGN. Строка контекста живёт под заголовком дня в `DayPanel` и `DayScreen`, не интерактивна и не анимируется, поэтому зоны 44 px и правила Motion не затрагиваются. В сетке месяца праздник — чип `.chip--holiday` тем же токеном, без dnd-хука и без кнопок правки; он идёт первым и не входит в `+N`. Основание — [PLAN-2026-11-20-idz-final.md](PLAN-2026-11-20-idz-final.md), [PLAN-2026-11-20-holidays-month-grid.md](PLAN-2026-11-20-holidays-month-grid.md).
- **Пустой старт (2026-11-20):** демо-задач нет, календарь при открытии пустой, в футере `Demo sign in`; пустое состояние дня — существующий текст `Nothing for this day.` без новых компонентов. Проверка — `.review/empty-390.png`, `.review/empty-320.png`.
- **Время и нагрузка (2026-12-12, ИДЗ2):** новых цветов, шрифтов и анимаций нет. Время — `caption` в `muted`, tabular-nums. Пипсы нагрузки — 4×3 px, 3 шт., `line`/`muted`, без анимации; в панели и полном дне — текст `caption`. `chip-turquoise` и пастель задач не затронуты. Футер гостя переименован в `Demo sign in` (текст, не токен) после аудита безопасности.
- **Узкие экраны (2026-12-12):** «герой месяца» набирается `clamp(32px, 11vw, 42px)` — на 390 px это 42 px из токена, на 320 px около 35 px, чтобы год не обрезался. `+N` в выбранной ячейке остаётся `muted`, а не `on-primary`: на светлой розовой заливке белый текст был нечитаем.
- Фактическое устройство (слои, данные, ограничения) — [ARCHITECTURE.md](ARCHITECTURE.md).
- **Перетаскивание (2026-11-10):** `@dnd-kit/core` 6.3.1, сенсоры `MouseSensor` (6 px) и `TouchSensor` (380 мс, допуск 8 px), `pointerWithin`, `DragOverlay`; цель — `useDroppable` по ISO-дате; шаг прижимается к диапазону задачи, полоса сдвигает задачу и шаги. Клавиатурный drag не поддержан: чипы живут внутри кнопки дня, вложенные интерактивные элементы невалидны.
- **Анимации (2026-11-10):** `motion` 14.10.1, `AnimatePresence`, 180 мс, `opacity` + `scale 0.92`; `useReducedMotion` отключает. Анимируются чипы в сетке и строки в непустых списках; карточка секции при удалении последней задачи исчезает мгновенно.
- Playfair Display и Inter подключаются npm-пакетами шрифтов и хостятся локально; сетевых запросов шрифтов в рантайме нет.
- Пять существующих цветов длинных задач один-в-один отображаются на токены чипов, детерминированность цвета сохраняется.
- «Герой месяца» требует разделить подпись месяца на название и год и вывести их в одну строку — при реализации.
- **Обязательно:** у ячеек дня и чипов `min-width: 0`. Чипы с `white-space: nowrap` иначе распирают 1fr-колонки, и карточка календаря становится шире экрана (проверено на эскизе).
- Брендовые строки шапки задаются продуктом: надстрочник `THE PLANNER BOOK` и девиз `little plans, lovely days` взяты как рабочий вариант и меняются одной строкой.
- Компоновка верха меняется осознанно: шапка-обложка и «герой-месяц» в одну строку 42 px; список дня идёт сразу под календарём и открывается прокруткой страницы.
- Кнопка добавления переносится из плавающей в шапку (решение 2026-11-10): круг 52 px справа от девиза. В полноэкранном дне остаётся иконочная кнопка 44 px в шапке экрана. Поиск из образца не переносится.

### Известные отклонения от токенов (2026-11-20)

Сверка с кодом нашла места, где реализация расходится с этим документом. Токены остаются
целью, отклонения чинятся при следующей правке интерфейса — не задним числом в спецификации.

- Полоса длинной задачи: в токене `band-long` радиус `8px`, в коде — `3px` (`TaskBand`, `.band`).
- Тень шторки: в §Elevation — тёплая `rgba(62, 39, 35, 0.16)` с размытием ≤24 px; в коде `shadow-lg` у `DialogContent` и `AlertDialogContent`.
- Штрих иконок: в §Iconography — 1.5 px; в коде 1.6–2 px (`strokeWidth` у Lucide).
- Литералы вместо токенов: `#CFC3B2` (рамка чекбокса) отсутствует в палитре; `#ede2d2`, `#f0e5d6`, `#b9a997` заданы прямо в `src/index.css`; `#7E414B` повторён в четырёх местах вместо токена `tertiary-strong`.
