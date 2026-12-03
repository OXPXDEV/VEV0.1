import type { Metadata } from "next";
import "./globals.css";
import {LocaleBootstrap} from "../lib/i18n/react";

export const metadata: Metadata = {
  title: "Veio Eterno · Sua próxima descoberta está lá embaixo",
  description: "Uma expedição idle em pixel art. Cem minas, vinte mineradores e um mundo para descobrir.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased"><LocaleBootstrap/>{children}</body>
    </html>
  );
}
