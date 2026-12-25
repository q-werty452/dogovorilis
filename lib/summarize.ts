import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { SummarizeError } from "./errors";
import { normalizeResult } from "./normalize";
import { SYSTEM_PROMPT } from "./prompt";
import type { MeetingResult } from "./types";

const MODEL = "claude-opus-5-6";
/** Общий предел на все попытки: хостинг обрывает запрос через 60 секунд */
const TIME_LIMIT_MS = 55_000;

/** Модель обязана ответить в этой форме, поэтому не нужно разбирать свободный текст */
const ResultSchema = z.object({
  summary: z.string(),
  tasks: z.array(
    z.object({
      title: z.string(),
      assignee: z.string().nullable(),
      deadline: z.string().nullable(),
      quote: z.string().nullable(),
    }),
  ),
});

export async function summarizeMeeting(
  text: string,
  apiKey: string,
  timeLimit = TIME_LIMIT_MS,
): Promise<MeetingResult> {
  const client = new Anthropic({ apiKey, maxRetries: 1 });

  try {
    const response = await client.messages.parse(
      {
        model: MODEL,
        max_tokens: 16_000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: `<meeting>\n${text}\n</meeting>` }],
        output_config: { effort: "medium", format: zodOutputFormat(ResultSchema) },
      },
      { signal: AbortSignal.timeout(timeLimit) },
    );

    if (response.stop_reason === "refusal") throw new SummarizeError("refused");
    if (response.stop_reason !== "end_turn" || !response.parsed_output) {
      throw new SummarizeError("failed");
    }
    return normalizeResult(response.parsed_output, text);
  } catch (error) {
    throw toSummarizeError(error);
  }
}

function toSummarizeError(error: unknown): SummarizeError {
  if (error instanceof SummarizeError) return error;
  console.error("Ошибка запроса к модели:", error instanceof Error ? error.message : error);

  if (error instanceof Anthropic.AuthenticationError) return new SummarizeError("bad_key");
  if (error instanceof Anthropic.PermissionDeniedError) return new SummarizeError("bad_key");
  if (error instanceof Anthropic.RateLimitError) return new SummarizeError("busy");
  if (error instanceof Anthropic.APIUserAbortError) return new SummarizeError("timeout");
  if (error instanceof Anthropic.APIConnectionError) return new SummarizeError("timeout");
  return new SummarizeError("failed");
}
