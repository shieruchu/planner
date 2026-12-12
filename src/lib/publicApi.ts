// Сетевой слой внешних данных (праздники, погода). Только чтение: в
// `cute-planner:v1` ничего не пишется, ключей и аккаунтов у API нет.

const REQUEST_TIMEOUT_MS = 6000;

/** Одна подпись на источник за сеанс: офлайн — ожидаемое состояние, а не ошибка. */
const notedSources = new Set<string>();

function noteUnavailable(source: string): void {
  if (notedSources.has(source)) return;
  notedSources.add(source);
  console.info(`Planner: ${source} is unavailable — the block stays hidden.`);
}

/**
 * Читает JSON по адресу. Любой сбой (сеть, таймаут, не-2xx, битый JSON) — это
 * `null`: интерфейс просто не показывает блок, приложение работает дальше.
 */
export async function requestJson(url: string, source: string): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      noteUnavailable(source);
      return null;
    }
    return (await response.json()) as unknown;
  } catch {
    noteUnavailable(source);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
