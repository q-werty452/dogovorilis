import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summarize/route";
import { EXAMPLES } from "@/lib/examples";

const send = (body: string) =>
  POST(new Request("http://localhost/api/summarize", { method: "POST", body }));

afterEach(() => vi.unstubAllEnvs());

describe("POST /api/summarize", () => {
  it.each([
    ["не JSON", "привет", 400, "bad_request"],
    ["нет поля text", "{}", 400, "bad_request"],
    ["одни пробелы", JSON.stringify({ text: "  \n " }), 400, "empty"],
    ["слишком длинный текст", JSON.stringify({ text: "а".repeat(60_001) }), 413, "too_long"],
  ])("отклоняет запрос: %s", async (_, body, status, code) => {
    const response = await send(body);
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ ok: false, code });
  });

  it("без ключа отвечает понятной ошибкой", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const response = await send(JSON.stringify({ text: "Аня подготовит макет" }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: "not_configured" });
  });

  it("без ключа показывает готовый ответ для примера", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const response = await send(JSON.stringify({ text: EXAMPLES[0].text }));
    expect(await response.json()).toMatchObject({ ok: true, demo: true });
  });
});
