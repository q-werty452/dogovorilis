"use client";

import { useEffect, useRef, useState } from "react";
import { requestSummary } from "@/lib/api";
import { ERROR_MESSAGES } from "@/lib/errors";
import { MAX_TEXT_LENGTH, type MeetingResult } from "@/lib/types";
import { KeyField } from "./KeyField";
import { ResultPanel } from "./ResultPanel";
import { TranscriptPanel } from "./TranscriptPanel";

export type Status =
  | { name: "idle" }
  | { name: "loading" }
  | { name: "error"; message: string }
  | { name: "done"; result: MeetingResult; source: string; demo: boolean };

const DRAFT_KEY = "meeting-text";

export function Workspace() {
  const [text, setText] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState<Status>({ name: "idle" });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [editing, setEditing] = useState(true);
  const [activeTask, setActiveTask] = useState<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  // Черновик живёт в этой вкладке: случайное обновление страницы не стирает текст
  useEffect(() => {
    setText(sessionStorage.getItem(DRAFT_KEY) ?? "");
    return () => request.current?.abort();
  }, []);

  function changeText(value: string) {
    setText(value);
    setFieldError(null);
    try {
      sessionStorage.setItem(DRAFT_KEY, value);
    } catch {
      // Хранилище может быть выключено, приложение работает и без него
    }
  }

  async function submit() {
    if (status.name === "loading") return;
    if (text.trim() === "") return setFieldError(ERROR_MESSAGES.empty);
    if (text.length > MAX_TEXT_LENGTH) return setFieldError(ERROR_MESSAGES.too_long);

    const controller = new AbortController();
    request.current = controller;
    setFieldError(null);
    setActiveTask(null);
    setStatus({ name: "loading" });
    if (window.matchMedia("(max-width: 959px)").matches) {
      resultRef.current?.scrollIntoView({ block: "start" });
    }

    try {
      const response = await requestSummary(text, apiKey, controller.signal);
      if (response.ok) {
        setStatus({ name: "done", result: response.result, source: text, demo: response.demo });
        setEditing(false);
      } else {
        setStatus({ name: "error", message: response.message });
      }
    } catch {
      setStatus({ name: "idle" }); // пользователь отменил запрос
    }
  }

  function reset() {
    changeText("");
    setStatus({ name: "idle" });
    setEditing(true);
    setActiveTask(null);
  }

  return (
    <>
      <div className="workspace">
        <TranscriptPanel
          text={text}
          status={status}
          editing={editing}
          error={fieldError}
          activeTask={activeTask}
          onChange={changeText}
          onSubmit={submit}
          onEdit={() => setEditing(true)}
          onReset={reset}
          onSelectTask={setActiveTask}
        />
        <ResultPanel
          ref={resultRef}
          status={status}
          stale={status.name === "done" && status.source !== text}
          activeTask={activeTask}
          onSelectTask={(index) => {
            setActiveTask(index);
            // Подсветка видна только в режиме чтения того же текста
            if (status.name === "done" && status.source === text) setEditing(false);
          }}
          onRetry={submit}
          onCancel={() => request.current?.abort()}
        />
      </div>
      <KeyField value={apiKey} onChange={setApiKey} />
    </>
  );
}
