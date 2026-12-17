import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { Toaster } from "sonner";

import { Providers } from "@/providers";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://caresync-health.vercel.app"),
  title: {
    default: "CareSync — Telehealth & Specialist Care Booking",
    template: "%s | CareSync",
  },
  description:
    "CareSync connects you with verified medical specialists for in-person and online consultations. Find doctors, book guaranteed slots, pay securely and get AI-guided health triage.",
  keywords: [
    "telehealth",
    "doctor booking",
    "specialist appointment",
    "online consultation",
    "CareSync",
  ],
  openGraph: {
    title: "CareSync — Telehealth & Specialist Care Booking",
    description:
      "Book verified specialists, consult online and manage your care in one place.",
    siteName: "CareSync",
    type: "website",
    locale: "en_US",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full">
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
