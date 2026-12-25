import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { summarizeMeeting } from "@/lib/summarize";

/** Вместо настоящей модели отвечает локальный сервер: тесты бесплатные и не требуют ключа */
type Reply = { status?: number; body?: unknown; hang?: boolean };
let server: Server;
let replies: Reply[] = [];
let received: any[] = [];
let usedKey: unknown;

const answer = (text: string, stop_reason = "end_turn"): Reply => ({
  body: {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-6",
    content: text ? [{ type: "text", text }] : [],
    stop_reason,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  },
});
const apiError = (status: number, type: string): Reply => ({
  status,
  body: { type: "error", error: { type, message: "test" } },
});

beforeAll(async () => {
  server = createServer((request, response) => {
    let raw = "";
    request.on("data", (chunk) => (raw += chunk));
    request.on("end", () => {
      received.push(JSON.parse(raw));
      usedKey = request.headers.authorization;
      const reply = replies.length > 1 ? replies.shift()! : replies[0];
      if (reply.hang) return;
      response.writeHead(reply.status ?? 200, { "content-type": "application/json" });
      response.end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
  vi.unstubAllEnvs();
});
beforeEach(() => {
  received = [];
});

const TEXT = "Выпускаем в пятницу. Аня подготовит макет.";
const GOOD = JSON.stringify({
  summary: "Выпуск в пятницу.",
  tasks: [{ title: "Подготовить макет", assignee: "Аня", deadline: null, quote: "Аня подготовит макет" }],
});

describe("summarizeMeeting", () => {
  it("отправляет текст модели и возвращает резюме с задачами", async () => {
    replies = [answer(GOOD)];
    expect(await summarizeMeeting(TEXT, "test-key")).toEqual(JSON.parse(GOOD));
    expect(usedKey).toBe("Bearer test-key");
    expect(received[0].model).toBe("claude-opus-5-6");
    expect(received[0].messages[0].content).toContain(TEXT);
    expect(received[0].output_config.format.type).toBe("json_schema");
  });

  it("сам повторяет запрос после временного сбоя", async () => {
    replies = [apiError(529, "overloaded_error"), answer(GOOD)];
    expect((await summarizeMeeting(TEXT, "test-key")).tasks).toHaveLength(1);
    expect(received).toHaveLength(2);
  });

  it.each([
    ["неверный ключ", apiError(401, "authentication_error"), "bad_key"],
    ["слишком много запросов", apiError(429, "rate_limit_error"), "busy"],
    ["сбой у провайдера", apiError(500, "api_error"), "failed"],
    ["отказ модели", answer("", "refusal"), "refused"],
    ["оборванный ответ", answer('{"summary": "Вып', "max_tokens"), "failed"],
  ])("%s", async (_, reply, code) => {
    replies = [reply];
    await expect(summarizeMeeting(TEXT, "test-key")).rejects.toMatchObject({ code });
  });

  it("прекращает ждать, когда вышло время", async () => {
    replies = [{ hang: true }];
    await expect(summarizeMeeting(TEXT, "test-key", 300)).rejects.toMatchObject({ code: "timeout" });
  });
});
