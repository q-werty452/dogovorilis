import { useEffect, useState, type Ref } from "react";
import { Check, CircleAlert, Copy, RotateCw } from "lucide-react";
import { resultToText } from "@/lib/copy";
import type { MeetingResult, Task } from "@/lib/types";
import type { Status } from "./Workspace";

type Props = {
  ref: Ref<HTMLElement>;
  status: Status;
  stale: boolean;
  activeTask: number | null;
  onSelectTask: (index: number) => void;
  onRetry: () => void;
  onCancel: () => void;
};

export function ResultPanel({ ref, status, stale, activeTask, onSelectTask, onRetry, onCancel }: Props) {
  return (
    <section className="panel result" ref={ref} aria-label="Итог встречи" aria-busy={status.name === "loading"}>
      <div className="panel-head">
        <h2>Итог</h2>
        {status.name === "done" && <CopyButton result={status.result} />}
      </div>
      <div className="result-body" aria-live="polite">
        {status.name === "idle" && <EmptyState />}
        {status.name === "loading" && <LoadingState onCancel={onCancel} />}
        {status.name === "error" && (
          <div className="message" role="alert">
            <CircleAlert size={18} strokeWidth={1.5} aria-hidden />
            <h3>Итог не собрался</h3>
            <p>{status.message}. Ваш текст на месте.</p>
            <button type="button" className="primary" onClick={onRetry}>
              <RotateCw size={16} strokeWidth={1.5} aria-hidden />
              Повторить
            </button>
          </div>
        )}
        {status.name === "done" && (
          <div className="done">
            {stale && <p className="notice">Текст изменился. Соберите итог заново, чтобы обновить задачи</p>}
            {status.demo && <p className="notice">Демо-режим: это заготовленный ответ, модель не вызывалась</p>}
            <h3>Резюме встречи</h3>
            <p className="summary">{status.result.summary}</p>
            <TaskList tasks={status.result.tasks} activeTask={activeTask} onSelect={onSelectTask} />
          </div>
        )}
      </div>
    </section>
  );
}

function TaskList(props: { tasks: Task[]; activeTask: number | null; onSelect: (index: number) => void }) {
  const { tasks, activeTask, onSelect } = props;
  if (tasks.length === 0) {
    return (
      <>
        <h3>Задачи</h3>
        <p className="no-tasks">На этой встрече задачи не обсуждали</p>
      </>
    );
  }
  return (
    <>
      <h3>
        Задачи <span className="amount">{tasks.length}</span>
      </h3>
      <ul className="tasks">
        {tasks.map((task, index) => (
          <li key={index} className={index === activeTask ? "task active" : "task"}>
            <p className={task.assignee ? "who" : "who unknown"}>
              {task.assignee ?? "Ответственного не назвали"}
            </p>
            <div className="what">
              <p className="title">{task.title}</p>
              {task.quote ? (
                <button
                  type="button"
                  className="quote"
                  aria-pressed={index === activeTask}
                  title="Показать в тексте встречи"
                  onClick={() => onSelect(index)}
                >
                  <span>{task.quote}</span>
                </button>
              ) : (
                <p className="no-quote">Точной фразы в тексте не нашли, проверьте эту задачу</p>
              )}
            </div>
            <p className={task.deadline ? "when" : "when unknown"}>{task.deadline ?? "Срок не назвали"}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function EmptyState() {
  return (
    <div className="empty">
      <p className="empty-line">
        Аня: Я <span className="stroke">подготовлю макет до среды</span>
      </p>
      <div className="empty-task" aria-hidden>
        <span>Аня</span>
        <b>Подготовить макет</b>
        <span>до среды</span>
      </div>
      <p className="empty-note">
        Так фраза из разговора становится задачей. Имя и срок появятся, только если их назвали на встрече.
      </p>
    </div>
  );
}

function LoadingState({ onCancel }: { onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="loading">
      <p role="status">{seconds < 15 ? "Читаем встречу" : "Текст большой, нужно ещё немного времени"}</p>
      <div className="reader" aria-hidden>
        {[92, 78, 86, 54, 90, 68].map((width, index) => (
          <i key={index} style={{ width: `${width}%`, animationDelay: `${index * 260}ms` }} />
        ))}
      </div>
      <div className="loading-foot">
        <span aria-hidden>{seconds} с</span>
        <button type="button" className="quiet" onClick={onCancel}>
          Отменить
        </button>
      </div>
    </div>
  );
}

function CopyButton({ result }: { result: MeetingResult }) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");
  useEffect(() => {
    if (state === "ready") return;
    const timer = setTimeout(() => setState("ready"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const Icon = state === "copied" ? Check : Copy;
  return (
    <button
      type="button"
      className="quiet"
      onClick={() =>
        navigator.clipboard.writeText(resultToText(result)).then(
          () => setState("copied"),
          () => setState("failed"),
        )
      }
    >
      <Icon size={16} strokeWidth={1.5} aria-hidden />
      {state === "copied" ? "Скопировано" : state === "failed" ? "Не удалось" : "Скопировать"}
    </button>
  );
}
