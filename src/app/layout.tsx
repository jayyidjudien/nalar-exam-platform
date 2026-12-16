import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NALAR — Examination Platform",
  description:
    "Platform ujian online dengan integritas server, manajemen soal, audio menyimak, dan penilaian terpadu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-white text-[#183D30]">{children}</body>
    </html>
  );
}
