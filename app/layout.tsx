import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ApaCakap — Malaysian Slang & Tone Translator",
  description:
    "Decode Manglish, local dialects, and cultural subtext, or adapt your message across 4 Malaysian tones.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#FAF8F5] text-[#1F1A17]">
        {children}
      </body>
    </html>
  );
}
