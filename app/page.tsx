import { Workspace } from "@/components/Workspace";

export default function Page() {
  return (
    <div className="page">
      <header className="top">
        <p className="logo">
          <span className="logo-mark">Договорились</span>
        </p>
        <p className="top-note">Мы не храним текст. Он уходит на обработку в Claude</p>
      </header>
      <main>
        <div className="intro">
          <h1>Что решили и кто что делает</h1>
          <p>
            Вставьте расшифровку встречи. Получите краткое резюме и задачи, а рядом с каждой задачей
            фразу из разговора, откуда она взята.
          </p>
        </div>
        <Workspace />
      </main>
    </div>
  );
}
