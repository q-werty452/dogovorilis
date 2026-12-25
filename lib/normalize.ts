import { findQuote } from "./quotes";
import type { MeetingResult } from "./types";

const EMPTY_VALUE = /^(не (указан|назван|определ[её]н|уточн)\S*|нет|неизвестно|null|-|–|—)$/i;

const clean = (value: string | null) => {
  const text = value?.trim() ?? "";
  return text === "" || EMPTY_VALUE.test(text) ? null : text;
};

/**
 * Проверяет ответ модели перед показом. Главное: цитата должна
 * действительно быть в тексте встречи, иначе мы её не показываем.
 */
export function normalizeResult(raw: MeetingResult, source: string): MeetingResult {
  return {
    summary: raw.summary.trim(),
    tasks: raw.tasks
      .filter((task) => task.title.trim() !== "")
      .map((task) => {
        const quote = clean(task.quote);
        return {
          title: task.title.trim().replace(/\.$/, ""),
          assignee: clean(task.assignee),
          deadline: clean(task.deadline),
          quote: quote && findQuote(source, quote) ? quote : null,
        };
      }),
  };
}
