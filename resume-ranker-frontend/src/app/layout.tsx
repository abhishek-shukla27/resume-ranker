import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

/**
 * Self-hosted fonts (design.md §3).
 * TTF files in /public/fonts/ — fetched once from Google Fonts at setup.
 * Using next/font/local because the sandbox build environment has no
 * outbound network access to fonts.googleapis.com.
 */
const bricolage = localFont({
  variable: "--font-bricolage",
  display: "swap",
  src: [
    {
      path: "../../public/fonts/BricolageGrotesque-600.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/BricolageGrotesque-800.ttf",
      weight: "800",
      style: "normal",
    },
  ],
});

const figtree = localFont({
  variable: "--font-figtree",
  display: "swap",
  src: [
    {
      path: "../../public/fonts/Figtree-400.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/Figtree-500.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/Figtree-600.ttf",
      weight: "600",
      style: "normal",
    },
  ],
});

export const metadata: Metadata = {
  title: "Resume Ranker — See your resume against the job, line by line",
  description:
    "Upload your resume and paste a job description. Get an estimated ATS score, what to fix, and a rewritten Word file.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${figtree.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Skip to main content — accessibility */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
