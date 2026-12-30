import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CVAlyzz | AI Resume Analyzer",
  description: "Get practical, job-specific resume feedback powered by Groq AI.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
