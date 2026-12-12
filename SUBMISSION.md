# Сдача ИДЗ2 + v3: ссылки, комментарий, peer review

- **Дата:** 2026-12-13
- **Приложение:** https://shieruchu.github.io/planner/
- **Репозиторий:** https://github.com/shieruchu/planner
- **PR v3:** https://github.com/shieruchu/planner/pull/1
- **Успешный CI (merge → deploy → smoke-live):** https://github.com/shieruchu/planner/actions/runs/49039327602
- **PR-проверка (guest + demo auth):** https://github.com/shieruchu/planner/actions/runs/49038851777
- **Безопасность:** [SECURITY.md](SECURITY.md) · **Приватность:** [PRIVACY.md](PRIVACY.md) · **Настройка:** [SUPABASE.md](SUPABASE.md)

## 1. Комментарий к сдаче

Готовый текст для формы — вставить как есть или сократить:

> Planner — мобильный планер-календарь: месяц сверху, список выбранного дня снизу, длинная
> задача раскладывается на шаги по дням. После ИДЗ1 проект опубликован: код —
> https://github.com/shieruchu/planner, приложение — https://shieruchu.github.io/planner/
> (GitHub Pages, HTTPS). Репозиторий публичный, история начинается с базового среза ИДЗ1
> (tag `idz1`), дальше — отдельные коммиты про тесты, CI, время, нагрузку, Supabase-вход,
> безопасность и документацию.
>
> **Что изменили после ИДЗ1.** Добавили автотесты (Vitest + Testing Library — 73 теста,
> Playwright — 6 smoke/E2E), CI/CD (audit, gitleaks, тесты, сборка, публикация, затем smoke
> по опубликованной ссылке), CSP и `referrer: no-referrer`, README/SECURITY/PRIVACY,
> `.env.example` без секретов. Из функций: необязательное время у однодневной задачи и
> индикатор нагрузки дня. Сверх этого — настоящий вход: **Google OAuth через Supabase**
> и демо-аккаунты A/B, облачное хранение задач в Postgres с **RLS**, realtime между
> вкладками/устройствами, импорт гостевых задач, выход обратно в гостевой режим. Гость
> остаётся основным режимом: без входа всё работает на `localStorage` `cute-planner:v1`
> (схема и версия не менялись).
>
> **Как проверили.** Локально: Google-вход в браузере, demo A/B, F5, RLS (попытка вставить
> чужой `user_id` → 403), realtime в двух вкладках, импорт гостевых задач, 73 Vitest + 6
> Playwright — зелёные. По публичной ссылке: guest-сценарий, demo A/B, второй аккаунт не
> видит задачи первого, F5, realtime, CSP в консоли, 390/320 px. CI на merge — зелёный,
> включая `smoke-live`.
>
> **Вход.** Основной сценарий не требует входа. Для проверки облака: `Sign in` →
> `Continue with Google` (если Google покажет Testing/access blocked, используй демо) или
> `Use a reviewer demo account` с кредами демо A/B из формы. Демо-аккаунты созданы в
> Supabase, данные синтетические; пароли — только в форме, не в репозитории.
>
> **Ограничения.** Нет сервера бизнес-логики и платежей. Google-приложение может быть в
> Testing — тогда внешний Google-вход ограничен test users; демо A/B и guest работают
> всегда. Last-write-wins: одновременные правки на двух устройствах не мержатся. Токен
> Supabase хранится в `localStorage` (стандарт SPA), CSP снижает XSS-риск. Supabase free
> tier засыпает при простое. Аккаунтные задачи не кэшируются в `localStorage`. Не проверены
> долгое нажатие/IOS Safari на живом телефоне и `prefers-reduced-motion` на устройстве.
>
> **Сверх основного.** Google-вход + облачная синхронизация + realtime + импорт гостевых
> данных + RLS-изоляция, плюс автоматический smoke опубликованной версии и проверки
> безопасности в CI. Как повторить: открыть публичную ссылку, guest-сценарий; затем
> demo A/B — A видит свою задачу, B — нет; два окна A показывают realtime; импорт гостевой
> задачи в пустой аккаунт.

Ссылки для формы:

| Что | Ссылка |
|---|---|
| Приложение | https://shieruchu.github.io/planner/ |
| Код | https://github.com/shieruchu/planner |
| PR v3 | https://github.com/shieruchu/planner/pull/1 |
| Успешный CI на `main` | https://github.com/shieruchu/planner/actions/runs/49039327602 |
| PR-проверка | https://github.com/shieruchu/planner/actions/runs/49038851777 |
| Первый упавший запуск (история) | https://github.com/shieruchu/planner/actions/runs/49006036370 |

## 2. Как проверяющему войти

- **Основной сценарий** — без входа.
- **Google:** `Sign in` → `Continue with Google`. Если Google-приложение в Testing и аккаунт
  не добавлен в Test users — Google покажет отказ; это ограничение consent screen, не кода.
- **Демо A/B:** `Sign in` → `Use a reviewer demo account`; логин/пароль — в форме сдачи
  (синтетические аккаунты Supabase, не личные данные).
  - A: одна демо-задача;
  - B: пустой, не видит задачу A;
  - после входа — `Cloud` + email в футере, `Sign out` — назад к гостевым задачам.

## 3. Чек-лист критериев

| Критерий | Где смотреть |
|---|---|
| Git: публичный репозиторий, история, README | https://github.com/shieruchu/planner — baseline `idz1`, PR #1, merge, 73 теста |
| Тесты: важное поведение + smoke | `pnpm test` (73), `pnpm test:e2e` (6), CI + `smoke-live` |
| Публикация автоматизирована | `.github/workflows/ci.yml`: `verify` → `deploy` → `smoke-live`; HTTPS Pages |
| Работа и безопасность | [SECURITY.md](SECURITY.md), [PRIVACY.md](PRIVACY.md), CSP, RLS, demo A/B |
| Peer review | два ревью по шаблону до 18.12 (см. §5) |

## 4. Что проверено в публичной версии

- Guest: пустой старт, задачи, время, нагрузка, F5, 390/320.
- Demo A/B: вход, облачные задачи, F5, изоляция B от A.
- Realtime: два окна A получают изменения.
- Импорт гостевых задач; выход к гостевым задачам.
- Google-вход: локально и на публичной ссылке подтверждён владельцем (после настройки Supabase URL Configuration).
- CSP: `connect-src` с `https://<ref>.supabase.co` и `wss://`; консоль без нарушений.
- RLS: `select` чужой строки пуст, вставка с чужим `user_id` → `403 42501`.
- Live E2E 2026-12-13: 6/6 (guest, demo A/B, persistence, isolation, realtime).
- CI: PR #1 зелёный, merge-run на `main` — зелёный.

## 5. Peer review (до 18.12)

1. Открыть опубликованную ссылку и репозиторий каждой работы, пройти сценарий.
2. Выделить 2–3 удачных отличия от своего решения.
3. Дать 2–3 конкретные рекомендации.
4. Проверить, что ссылки открываются без входа; зафиксировать поломки.
5. Отправить оба ревью в форму и позже сравнить с оценкой.

## 6. Перед отправкой

- [ ] Открыть приложение и репозиторий в приватном окне.
- [ ] Пройти guest + demo A/B + F5 + 320/390.
- [ ] Скопировать финальный зелёный run (merge) и проверить, что `smoke-live` успешен.
- [ ] Убедиться, что в тексте нет паролей/секретов (демо-креды — только в форме).
- [ ] Проверить, что `.env.local`/`.env.test.local` не в репозитории.
