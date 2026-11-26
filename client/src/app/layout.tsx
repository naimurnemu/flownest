import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans, Public_Sans } from "next/font/google";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

const publicSansHeading = Public_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
});

const notoSans = Noto_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Flow Nest | Team & Project Workspace",
  description:
    "Collaborative workspace for teams to organize projects, assign tasks, and deliver work together.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const fontClasses = [
    "h-full",
    "antialiased",
    "font-sans",
    geistSans.variable,
    geistMono.variable,
    notoSans.variable,
    publicSansHeading.variable,
  ].join(" ");

  return (
    <html lang="en" className={fontClasses}>
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
