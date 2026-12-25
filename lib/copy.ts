import type { MeetingResult } from "./types";

/** Итог обычным текстом, чтобы вставить в чат или письмо */
export function resultToText({ summary, tasks }: MeetingResult): string {
  const lines = tasks.map(({ title, assignee, deadline }) => {
    const main = assignee ? `${assignee}: ${title[0].toLowerCase()}${title.slice(1)}` : title;
    return `• ${main}${deadline ? ` (${deadline})` : ""}`;
  });
  return [
    "Резюме встречи",
    summary,
    "",
    "Задачи",
    ...(lines.length > 0 ? lines : ["На встрече задачи не обсуждали"]),
  ].join("\n");
}
