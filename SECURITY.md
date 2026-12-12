# Безопасность Planner

- **Дата аудита:** 2026-12-13 (v3: Supabase Auth + облако + realtime)
- **Приложение:** https://shieruchu.github.io/planner/
- **Код:** https://github.com/shieruchu/planner
- **Приватность:** [PRIVACY.md](PRIVACY.md) · **Настройка Supabase:** [SUPABASE.md](SUPABASE.md)

## 1. Модель угроз

| Аспект | Факт |
|---|---|
| Гость | задачи только в `localStorage` (`cute-planner:v1`), на сервер не уходят |
| Аккаунт | Supabase Auth (Google; демо email/password), задачи в Postgres `planner_state.tasks` |
| Изоляция | Postgres RLS: `auth.uid() = user_id`; anon-пользователь не читает чужие строки |
| Секреты | в клиенте только публичный anon key; service role key не используется и не коммитится |
| Сессия | Supabase-токен в `localStorage` (стандарт SPA на статическом хостинге), auto-refresh, PKCE |
| OAuth | Google scopes `openid`, `email`, `profile`; redirect через `https://<project>.supabase.co/auth/v1/callback` |
| Публикация | GitHub Pages, HTTPS; CSP-meta в production; Supabase host добавляется в `connect-src` |
| Внешние API | Nager.Date и Open-Meteo — только чтение, без ключей; данные задач туда не уходят |

## 2. Находки и исправления

| Находка | Критичность | Исправление |
|---|---|---|
| Нет CSP / защиты от кликджекинга | Средняя | CSP-meta до `<script>`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://date.nager.at https://api.open-meteo.com https://<supabase-host> wss://<supabase-host>; object-src 'none'; base-uri 'none'; form-action 'none'`. `frame-ancestors` в meta недоступен — см. §3. |
| Утечка Referer на внешние API | Низкая | `<meta name="referrer" content="no-referrer">`. |
| Mock-вход выглядел как защита | Высокая для доверия | Удалён; теперь настоящий Supabase Auth. Демо-аккаунты — реальные пользователи Supabase с синтетическими данными, не «подделка» входа. |
| Чужие задачи могли бы читаться при неверной политике | Критическая | RLS включён; политика `for all to authenticated using/with check (auth.uid() = user_id)`. Проверка A/B обязательна (SUPABASE.md §6). |
| Service role key мог бы попасть в клиент | Критическая | Service role не используется; в клиенте только anon key; `.env*` в `.gitignore`; gitleaks в CI. |
| XSS через названия/шаги | Высокая, если бы были | React-экранирование, нет `dangerouslySetInnerHTML`; тест с `<img onerror>`; CSP второй линией. |
| Токен сессии в `localStorage` | Средняя | Стандарт для Supabase SPA; нет сторонних скриптов, strict CSP; риск XSS описан в §3. Альтернатива — серверные cookies — вне объёма. |
| Google OAuth consent в Testing | Средняя для проверяющих | Guest работает без входа; демо A/B для проверки облака; публичный вход требует публикации/проверки Google. |
| Публичные демо-креды | Низкая | Только синтетические данные и отдельные аккаунты; rate limits Supabase; пароли не в репозитории. |
| Уязвимости зависимостей | Средняя | `pnpm audit --prod --audit-level=high` в CI; на 2026-12-13 — без high. |
| Секреты в истории Git | Высокая, если бы были | gitleaks 8.30.1 с sha256 по всей истории; `.gitleaks.toml` разрешает только синтетическую демо-пару. |
| Утечка задач через ошибки/логи | Низкая | Клиент не логирует содержимое задач; Supabase не пишет данные задач в аналитику; ошибки generic. |
| Supabase free project paused | Доступность | Guest работает; перед проверкой разбудить проект в dashboard. |

## 3. Остаточные риски

1. **`localStorage` не шифруется.** Гостевые задачи видит любой скрипт origin; аккаунтные задачи в облаке, но Supabase-токен лежит в `localStorage`. Не храните в задачах секреты; на общем устройстве выходите из аккаунта.
2. **XSS.** CSP и отсутствие третьих скриптов снижают риск, но не устраняют его: любой XSS на origin получит доступ к токену и задачам.
3. **Last-write-wins.** Облачный документ сохраняется целиком; одновременная правка на двух устройствах может перезаписать друг друга. Realtime обновляет вкладки, но конфликты не мержатся.
4. **Google OAuth.** Consent screen в Testing пускает только test users; публичный вход может требовать проверки Google. Для проверяющих — guest и демо A/B.
5. **Демо-аккаунты.** Пароли общие, данные синтетические; не используйте эти аккаунты для личных задач. Rate limits Supabase — единственная защита от перебора.
6. **Кликджекинг.** `frame-ancestors` в `<meta>` не поддерживается, GitHub Pages не даёт HTTP-заголовки. Для планера без платежей риск низкий; при переезде на хостинг с заголовками добавить `X-Frame-Options: DENY` / `frame-ancestors 'none'`.
7. **Supabase free tier.** Проект может заснуть после простоя; вход временно недоступен, guest работает.
8. **Удаление аккаунта.** В UI пока нет кнопки; удаление через Supabase dashboard/issue, каскад удалит `planner_state`. Экспорт JSON — следующий шаг.
9. **Внешние API.** Nager.Date и Open-Meteo получают только дату/координаты; при сбое строки скрываются.

## 4. Как проверить

```powershell
pnpm audit --prod --audit-level=high
pnpm test        # валидация схемы, XSS, auth UI, cloud store
pnpm build       # CSP-meta; Supabase host в connect-src при env
```

- gitleaks в CI сканирует всю историю; локально — бинарником 8.30.1.
- В приватном окне открыть https://shieruchu.github.io/planner/: guest-сценарий, вход демо A/B, второй аккаунт не видит задачи первого, F5, выход.
- В DevTools → Application → Local Storage: `cute-planner:v1` (guest), `sb-<ref>-auth-token` (после входа), `planner:imported:<uid>` (после импорта). Аккаунтные задачи в `localStorage` **не** дублируются.
- В Supabase REST под аккаунтом A: `select user_id, tasks from planner_state` возвращает только A; попытка вставить `user_id` B отклоняется RLS (`403`, `42501`). Проверено 2026-12-13 на demo A/B.
- В консоли опубликованной страницы нет CSP-нарушений при входе и realtime.

## 5. Что не считается защитой

- Гостевой режим и `localStorage` — удобство, не приватность от человека с доступом к браузеру.
- Демо-аккаунты — демонстрация, не приватный аккаунт.
- Клиентская валидация `parseTaskList` защищает от битых данных, но не заменяет RLS.
- Google-вход подтверждает email, но не шифрует задачи.
