import type { Task } from "./types";

export type Range = { start: number; end: number };
export type Segment = { text: string; tasks: number[] };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Ищет цитату в тексте. Модель может поменять перенос строки на пробел,
 * кавычки или тире, поэтому эти символы считаем одинаковыми.
 */
export function findQuote(text: string, quote: string): Range | null {
  const words = quote.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const pattern = words
    .map((word) =>
      escape(word)
        .replace(/["«»„“”]/g, '["«»„“”]')
        .replace(/[-–—]/g, "[-–—]")
        .replace(/[её]/gi, "[её]"),
    )
    .join("\\s+");

  const match = new RegExp(pattern, "iu").exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

/** Делит текст на куски и помечает, к каким задачам относится каждый кусок */
export function splitByQuotes(text: string, tasks: Task[]): Segment[] {
  const ranges = tasks.map((task) => (task.quote ? findQuote(text, task.quote) : null));
  const points = new Set([0, text.length]);
  for (const range of ranges) {
    if (range) points.add(range.start).add(range.end);
  }

  const sorted = [...points].sort((a, b) => a - b);
  return sorted.slice(0, -1).map((start, i) => {
    const end = sorted[i + 1];
    return {
      text: text.slice(start, end),
      tasks: ranges.flatMap((r, index) => (r && r.start <= start && r.end >= end ? [index] : [])),
    };
  });
}
