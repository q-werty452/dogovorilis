export const MAX_TEXT_LENGTH = 60_000;

export type Task = {
  title: string;
  assignee: string | null;
  deadline: string | null;
  /** Дословная фраза из текста встречи, на которой основана задача */
  quote: string | null;
};

export type MeetingResult = {
  summary: string;
  tasks: Task[];
};

export type ErrorCode =
  | "empty"
  | "too_long"
  | "bad_request"
  | "not_configured"
  | "bad_key"
  | "busy"
  | "timeout"
  | "refused"
  | "failed";

export type SummarizeResponse =
  | { ok: true; result: MeetingResult; demo: boolean }
  | { ok: false; code: ErrorCode; message: string };
