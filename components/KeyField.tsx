type Props = { value: string; onChange: (value: string) => void };

/** Ключ живёт только в памяти страницы: после обновления его нужно вставить заново */
export function KeyField({ value, onChange }: Props) {
  return (
    <div className="key-field">
      <label htmlFor="api-key">Ключ API Claude</label>
      <input
        id="api-key"
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder="sk-ant-…"
        aria-describedby="api-key-note"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id="api-key-note">
        Нужен для своего текста, примеры работают без него. Мы не сохраняем ключ, он нужен только на время запроса
      </p>
    </div>
  );
}
