import { ERROR_MESSAGES, ERROR_STATUS, SummarizeError } from "@/lib/errors";
import { EXAMPLES } from "@/lib/examples";
import { isAllowed } from "@/lib/rate-limit";
import { summarizeMeeting } from "@/lib/summarize";
import { MAX_TEXT_LENGTH, type ErrorCode, type SummarizeResponse } from "@/lib/types";

export const maxDuration = 60;

const reply = (body: SummarizeResponse, status = 200) => Response.json(body, { status });
const fail = (code: ErrorCode) =>
  reply({ ok: false, code, message: ERROR_MESSAGES[code] }, ERROR_STATUS[code]);

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const { text, apiKey } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  // Клиент проверяет это сам, но серверу нельзя полагаться на клиента
  if (typeof text !== "string") return fail("bad_request");
  if (text.trim() === "") return fail("empty");
  if (text.length > MAX_TEXT_LENGTH) return fail("too_long");

  // Ключ из формы важнее ключа сервера. Без ключа отвечаем только на примеры, готовыми ответами
  const key = (typeof apiKey === "string" && apiKey.trim()) || process.env.ANTHROPIC_API_KEY;
  if (!key) {
    const example = EXAMPLES.find((item) => item.text === text.trim());
    return example ? reply({ ok: true, result: example.result, demo: true }) : fail("not_configured");
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (!isAllowed(ip)) return fail("busy");

  try {
    return reply({ ok: true, result: await summarizeMeeting(text, key), demo: false });
  } catch (error) {
    return fail(error instanceof SummarizeError ? error.code : "failed");
  }
}
