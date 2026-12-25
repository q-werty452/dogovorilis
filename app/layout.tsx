import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/golos-text";
import "./globals.css";

export const metadata: Metadata = {
  title: "Договорились: итог встречи и список задач",
  description: "Вставьте текст встречи и получите краткое резюме и задачи с фразами, из которых они взяты",
};

export const viewport: Viewport = { themeColor: "#eef0ef" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
