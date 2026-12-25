import { describe, expect, it } from "vitest";
import { EXAMPLES } from "@/lib/examples";
import { normalizeResult } from "@/lib/normalize";
import { findQuote, splitByQuotes } from "@/lib/quotes";
import { isAllowed } from "@/lib/rate-limit";

const task = { title: "Проверить форму", assignee: null, deadline: null, quote: null };

describe("findQuote", () => {
  it("находит фразу, даже если перенос строки стал пробелом", () => {
    const text = "Аня подготовит\nмакет завтра";
    expect(findQuote(text, "подготовит макет")).toEqual({ start: 4, end: 20 });
  });
  it("не путается в кавычках, тире и спецсимволах", () => {
    expect(findQuote("Берём «Альфу» — (срочно)?", 'Берём "Альфу" - (срочно)?')).not.toBeNull();
  });
  it("возвращает null, если такой фразы не было", () => {
    expect(findQuote("Борис проверит форму", "Борис купит торт")).toBeNull();
  });
});

describe("splitByQuotes", () => {
  it("не теряет ни одного символа, даже когда цитаты пересекаются", () => {
    const text = "Аня подготовит макет и отправит его Борису";
    const parts = splitByQuotes(text, [
      { ...task, quote: "Аня подготовит макет" },
      { ...task, quote: "макет и отправит" },
    ]);
    expect(parts.map((p) => p.text).join("")).toBe(text);
    expect(parts.find((p) => p.text === "макет")?.tasks).toEqual([0, 1]);
  });
});

describe("normalizeResult", () => {
  it("убирает выдуманную цитату и пустые значения", () => {
    const result = normalizeResult(
      { summary: " Итог ", tasks: [{ title: "Проверить форму.", assignee: "не указан", deadline: " ", quote: "этого не говорили" }] },
      "Борис проверит форму",
    );
    expect(result).toEqual({ summary: "Итог", tasks: [task] });
  });
});

describe("примеры", () => {
  it("каждая цитата есть в тексте встречи", () => {
    for (const example of EXAMPLES) {
      expect(normalizeResult(example.result, example.text)).toEqual(example.result);
    }
  });
});

describe("isAllowed", () => {
  it("пропускает 8 запросов в минуту и снова открывается через минуту", () => {
    const results = Array.from({ length: 9 }, () => isAllowed("1.1.1.1", 1000));
    expect(results).toEqual([...Array(8).fill(true), false]);
    expect(isAllowed("1.1.1.1", 62_000)).toBe(true);
  });
});
