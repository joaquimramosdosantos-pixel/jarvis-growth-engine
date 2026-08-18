import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jarvis Growth Engine — Dashboard",
  description: "Painel de marketing, vendas e métricas com IA",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="min-h-screen bg-bg font-sans text-white antialiased">
        {children}
      </body>
    </html>
  );
}
