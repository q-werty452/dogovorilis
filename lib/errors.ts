import type { ErrorCode } from "./types";

/** Все тексты ошибок в одном месте: их видит пользователь, поэтому без технических слов */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  empty: "Поле пустое. Вставьте текст встречи, и мы соберём итог",
  too_long: "Текст слишком длинный. Разделите встречу на части и обработайте их по очереди",
  bad_request: "Сервер не смог прочитать запрос. Обновите страницу и попробуйте ещё раз",
  not_configured: "Для своего текста нужен ключ API Claude. Вставьте его в поле внизу страницы и повторите",
  bad_key: "Ключ API не подошёл. Проверьте, что он скопирован целиком и действует",
  busy: "Сейчас слишком много запросов. Подождите минуту и повторите",
  timeout: "Модель не ответила вовремя. Проверьте интернет и повторите запрос",
  refused: "Модель отказалась обрабатывать этот текст. Проверьте, что вставили запись встречи",
  failed: "Не получилось обработать текст. Повторите запрос, обычно это помогает",
};

export const ERROR_STATUS: Record<ErrorCode, number> = {
  empty: 400,
  too_long: 413,
  bad_request: 400,
  not_configured: 503,
  bad_key: 401,
  busy: 429,
  timeout: 504,
  refused: 422,
  failed: 502,
};

export class SummarizeError extends Error {
  constructor(readonly code: ErrorCode) {
    super(ERROR_MESSAGES[code]);
  }
}
