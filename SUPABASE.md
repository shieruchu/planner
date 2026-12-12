# SUPABASE — настройка аккаунтов, Google-входа и синхронизации

- **Статус:** реализация v3 идёт в ветке `feat/google-auth`; `main` остаётся стабильной сдачей ИДЗ2.
- **Приложение:** https://shieruchu.github.io/planner/
- **Репозиторий:** https://github.com/shieruchu/planner
- **Секреты:** Client Secret, service role key, пароли демо-аккаунтов и Google не коммитить и не присылать в чат.

## 1. Проект Supabase

1. Войди на https://supabase.com/dashboard и создай проект (регион ближе к тебе, например Frankfurt).
2. **Settings → API**:
   - `Project URL` → `VITE_SUPABASE_URL`;
   - `anon public` → `VITE_SUPABASE_ANON_KEY`.
   Оба значения публичные: anon key попадает в клиентский бандл, защита — RLS.
3. **SQL Editor** → выполни файл [`supabase/migrations/001_planner_state.sql`](supabase/migrations/001_planner_state.sql).
4. **Authentication → URL Configuration**:
   - Site URL: `https://shieruchu.github.io/planner/`;
   - Redirect URLs: `https://shieruchu.github.io/planner/**`, `http://127.0.0.1:5173/**`, `http://localhost:5173/**`.

## 2. Google OAuth

1. https://console.cloud.google.com/ → новый проект.
2. **APIs & Services → OAuth consent screen**:
   - User type: External;
   - App name: `Planner`, support email;
   - Scopes: `openid`, `email`, `profile`;
   - Authorized domains: `shieruchu.github.io` (если консоль требует; при необходимости подтверди домен через Search Console), `supabase.co` не добавляй как свой;
   - Privacy policy: `https://github.com/shieruchu/planner/blob/main/PRIVACY.md`;
   - Homepage: `https://shieruchu.github.io/planner/`.
   - Для теста можно оставить Testing и добавить свой Google-аккаунт в **Test users**. Публичный вход без предупреждения Google может потребовать публикации/проверки; для проверяющих есть демо-аккаунты (§3).
3. **Credentials → Create OAuth client ID → Web application**:
   - Authorized JavaScript origins: `https://shieruchu.github.io`, `http://127.0.0.1:5173`, `http://localhost:5173`;
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback` (точный callback Supabase покажет в Providers → Google).
4. **Supabase → Authentication → Providers → Google**:
   - Enable;
   - Client ID / Client Secret из Google;
   - Скопируй callback URL и сверь с Google.
5. **Authentication → Settings**: Email provider оставь включённым (нужен для демо-аккаунтов); sign-up через email в приложении не показывается.

## 3. Демо-аккаунты для проверяющих

1. **Authentication → Users → Add user** (auto-confirm):
   - `planner-demo-a@example.com` — потом войди в приложение и создай одну демо-задачу;
   - `planner-demo-b@example.com` — оставь пустым.
2. Пароли — сильные, синтетические; не в репозиторий. Для локальных E2E положи в `.env.test.local`:

```dotenv
E2E_DEMO_A_EMAIL=planner-demo-a@example.com
E2E_DEMO_A_PASSWORD=...
E2E_DEMO_B_EMAIL=planner-demo-b@example.com
E2E_DEMO_B_PASSWORD=...
```

3. В форме сдачи укажи эти креды и пометку «synthetic demo accounts, no personal data».

## 4. Переменные

`.env.local` (gitignored):

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

GitHub → Settings → Secrets and variables → Actions:

| Тип | Имя | Значение |
|---|---|---|
| Variable | `SUPABASE_URL` | Project URL |
| Variable | `SUPABASE_ANON_KEY` | anon key |
| Secret | `DEMO_A_EMAIL` / `DEMO_A_PASSWORD` | демо A |
| Secret | `DEMO_B_EMAIL` / `DEMO_B_PASSWORD` | демо B |

CI: `verify` собирает с переменными; на `main` шаг `Require cloud configuration` падает, если URL/ключ не заданы. E2E auth-тесты `skip`, если демо-секретов нет.

## 5. Локальный запуск

```powershell
$deps = '%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies'
$env:PATH = "$deps\node\bin;$env:PATH"
$pnpm = "$deps\pnpm\bin\pnpm.mjs"

node $pnpm dev --host 127.0.0.1   # после создания .env.local перезапусти dev
node $pnpm test
node $pnpm build
node $pnpm test:e2e               # demo auth-тесты — при .env.test.local
```

После изменения `.env.local` dev-сервер нужно перезапустить: Vite читает env при старте.

## 6. Проверка

1. **Guest:** без входа календарь работает; `cute-planner:v1` не изменился.
2. **Google:** `Sign in` → `Continue with Google` → consent → возврат на `/planner/`; футер `Cloud` + email; F5 сохраняет вход.
3. **Демо A/B:** вход по email, A видит свою задачу, B — нет; `select` чужой строки через REST пуст.
4. **Импорт:** гостевые задачи → вход → `Bring my tasks` → копия в аккаунте, локальные остаются.
5. **Realtime:** два окна одной учётной записи; создать/отметить в одном — появляется в другом.
6. **Выход:** `Sign out` → guest; облачные задачи не в памяти; локальные на месте.
7. **Ошибки:** отключить сеть → сохранение показывает `Sync error · Retry`; перезагрузка с сессией и без сети → карточка Retry/Sign out, не пустой календарь.

RLS-проверка вручную (демо A/B):

```js
// в DevTools после входа A
const { data } = await supabase.from('planner_state').select('user_id, tasks');
// вернутся только строки A; подмена user_id в фильтре не даёт чужих строк
```

Для проверки через REST используй access token сессии A/B; service role не нужен и в клиент не попадает.

## 7. Частые проблемы

| Симптом | Причина | Что сделать |
|---|---|---|
| `Sign in` не появляется | нет `VITE_SUPABASE_URL`/ключа на сборке или dev не перезапущен | проверить `.env.local`, перезапустить Vite, пересобрать |
| Google: «redirect_uri_mismatch» | callback в Google не совпадает с Supabase | скопировать точный `https://<ref>.supabase.co/auth/v1/callback` |
| Google: «Access blocked» / app not verified | consent screen в Testing или нет проверки | добавить аккаунт в Test users или отправить приложение на публикацию; для проверяющих — демо A/B |
| Возврат на `localhost` вместо Pages | Site URL/Redirect URLs | добавить `https://shieruchu.github.io/planner/**` |
| `row-level security` при сохранении | нет сессии/чужой `user_id` | войти заново, проверить RLS-политику |
| Realtime не приходит | таблица не в publication | выполнить `alter publication supabase_realtime add table public.planner_state;` |
| Проект «paused» | free tier после простоя | разбудить проект в dashboard до проверки |
| CSP-ошибка на Supabase | host не попал в `connect-src` | проверить `VITE_SUPABASE_URL` при сборке и `dist/index.html` |

## 8. Безопасность

- anon key публичный; **никогда** не используй service role key на клиенте.
- RLS включён на `planner_state`; политика разрешает только `auth.uid() = user_id`.
- Пароли демо-аккаунтов — общие и синтетические; не храни в репозитории, не используй личные данные.
- Supabase session token хранится в `localStorage` (стандарт SPA); CSP и отсутствие сторонних скриптов снижают XSS-риск, но не устраняют его.
- Удаление аккаунта: удали пользователя в Supabase Auth (каскадно удалит строку) либо попроси через issue репозитория; «Delete all my plans» появится в UI в следующем шаге.
