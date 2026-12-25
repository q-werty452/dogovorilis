import { ERROR_MESSAGES } from "./errors";
import type { ErrorCode, SummarizeResponse } from "./types";

const CLIENT_TIMEOUT_MS = 65_000;

const failure = (code: ErrorCode): SummarizeResponse => ({
  ok: false,
  code,
  message: ERROR_MESSAGES[code],
});

/** Никогда не бросает ошибку, кроме отмены: интерфейс получает готовый текст для показа */
export async function requestSummary(text: string, apiKey: string, signal: AbortSignal): Promise<SummarizeResponse> {
  try {
    const response = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, apiKey }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CLIENT_TIMEOUT_MS)]),
    });
    // Хостинг при сбое может вернуть HTML вместо JSON
    return (await response.json().catch(() => failure("failed"))) as SummarizeResponse;
  } catch (error) {
    if (signal.aborted) throw error;
    return failure("timeout");
  }
}
