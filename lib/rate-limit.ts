const WINDOW_MS = 60_000;
const MAX_REQUESTS = 8;

const requests = new Map<string, number[]>();

/**
 * Не больше 8 запросов в минуту с одного адреса, чтобы никто не потратил весь баланс ключа.
 * Счётчик живёт в памяти: для нескольких серверов нужен общий, например Redis.
 */
export function isAllowed(ip: string, now = Date.now()): boolean {
  const recent = (requests.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  const allowed = recent.length < MAX_REQUESTS;
  if (allowed) recent.push(now);
  requests.set(ip, recent);
  if (requests.size > 5_000) requests.clear();
  return allowed;
}
