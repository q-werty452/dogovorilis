import { useEffect, useMemo, useRef } from "react";
import { CircleAlert, Pencil, X } from "lucide-react";
import { EXAMPLES } from "@/lib/examples";
import { splitByQuotes } from "@/lib/quotes";
import { MAX_TEXT_LENGTH } from "@/lib/types";
import type { Status } from "./Workspace";

type Props = {
  text: string;
  status: Status;
  editing: boolean;
  error: string | null;
  activeTask: number | null;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onEdit: () => void;
  onReset: () => void;
  onSelectTask: (index: number) => void;
};

const formatNumber = (value: number) => value.toLocaleString("ru-RU");

export function TranscriptPanel(props: Props) {
  const { text, status, editing, error, onChange, onSubmit, onEdit, onReset } = props;
  const field = useRef<HTMLTextAreaElement>(null);
  const loading = status.name === "loading";
  const reading = !editing && status.name === "done";

  useEffect(() => {
    if (error) field.current?.focus();
  }, [error]);

  return (
    <section className="panel transcript" aria-label="Текст встречи">
      <div className="panel-head">
        <h2>{reading ? "Текст встречи" : <label htmlFor="meeting">Текст встречи</label>}</h2>
        {reading ? (
          <button type="button" className="quiet" onClick={onEdit}>
            <Pencil size={16} strokeWidth={1.5} aria-hidden />
            Изменить
          </button>
        ) : (
          <span className={text.length > MAX_TEXT_LENGTH ? "count over" : "count"}>
            {formatNumber(text.length)} из {formatNumber(MAX_TEXT_LENGTH)}
          </span>
        )}
      </div>

      {reading ? (
        <ReadingView {...props} />
      ) : (
        <textarea
          id="meeting"
          ref={field}
          value={text}
          readOnly={loading}
          aria-invalid={error !== null}
          aria-describedby={error ? "meeting-error" : undefined}
          placeholder={"Марина: Давайте по запуску…\nТимур: Я подключу календарь до среды…"}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              onSubmit();
            }
          }}
        />
      )}

      {error && (
        <p className="field-error" id="meeting-error" role="alert">
          <CircleAlert size={16} strokeWidth={1.5} aria-hidden />
          {error}
        </p>
      )}

      {text === "" && (
        <div className="examples">
          <span>Попробовать на примере</span>
          {EXAMPLES.map((example) => (
            <button key={example.id} type="button" onClick={() => onChange(example.text)}>
              {example.label}
            </button>
          ))}
        </div>
      )}

      <div className="panel-foot">
        {reading ? (
          <button type="button" className="secondary" onClick={onReset}>
            Новая встреча
          </button>
        ) : (
          <>
            <button type="button" className="primary" onClick={onSubmit} disabled={loading}>
              {loading ? "Собираем итог" : "Собрать итог"}
            </button>
            <span className="shortcut" aria-hidden>
              <kbd>Ctrl</kbd>
              <kbd>Enter</kbd>
            </span>
            {text !== "" && !loading && (
              <button type="button" className="quiet push" onClick={onReset}>
                <X size={16} strokeWidth={1.5} aria-hidden />
                Очистить
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/** Текст встречи, в котором маркером отмечены фразы, ставшие задачами */
function ReadingView({ status, activeTask, onSelectTask }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const segments = useMemo(
    () => (status.name === "done" ? splitByQuotes(status.source, status.result.tasks) : []),
    [status],
  );

  useEffect(() => {
    const mark = box.current?.querySelector("mark.active");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    mark?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [activeTask]);

  return (
    <div className="reading" ref={box} tabIndex={0} role="region" aria-label="Текст с отмеченными фразами">
      {segments.map((segment, index) =>
        segment.tasks.length === 0 ? (
          <span key={index}>{segment.text}</span>
        ) : (
          <mark
            key={index}
            className={activeTask !== null && segment.tasks.includes(activeTask) ? "active" : undefined}
            onClick={() => onSelectTask(segment.tasks[0])}
          >
            {segment.text}
          </mark>
        ),
      )}
    </div>
  );
}
