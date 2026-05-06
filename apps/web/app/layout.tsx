import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "German SDK v1.0 — EdwinFom",
  description:
    "Premium AI-powered components for German language learning. Hören, Sprechen, Schreiben, Lesen — OSD/Goethe standard.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
