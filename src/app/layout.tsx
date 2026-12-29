import type { Metadata } from "next";
import { JetBrains_Mono, Manrope, Space_Grotesk } from "next/font/google";
import { ReactNode } from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "./context/ThemeContext";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Sachin Sudani — Full Stack Developer & AI Engineer",
  description:
    "Full Stack Developer & AI Engineer with 4+ years building production Node.js, TypeScript & AWS systems. Built and runs Xenett Brain, a production AI agent for accounting firms.",
  keywords: [
    "Full Stack Developer",
    "AI Engineer",
    "LLM",
    "AI Agents",
    "RAG",
    "NestJS",
    "MCP",
    "Node.js",
    "TypeScript",
    "React",
    "Next.js",
    "MongoDB",
    "AWS",
    "Backend",
  ],
  authors: [{ name: "Sachin Sudani" }],
  openGraph: {
    title: "Sachin Sudani — Full Stack Developer & AI Engineer",
    description:
      "Full Stack Developer & AI Engineer with 4+ years building production Node.js, TypeScript & AWS systems. Built and runs Xenett Brain, a production AI agent for accounting firms.",
    url: "https://sachinsudani.vercel.app",
    siteName: "Sachin Sudani",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sachin Sudani — Full Stack Developer & AI Engineer",
    description:
      "Full Stack Developer & AI Engineer with 4+ years building production Node.js, TypeScript & AWS systems. Built and runs Xenett Brain, a production AI agent for accounting firms.",
    creator: "@sachinsudani",
  },
  metadataBase: new URL("https://sachinsudani.vercel.app"),
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-theme="light">
      <body
        className={`${spaceGrotesk.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
      >
        <ThemeProvider>{children}</ThemeProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
