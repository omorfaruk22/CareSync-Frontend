"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";

import { AuthProvider } from "./AuthProvider";
import { QueryProvider } from "./QueryProvider";

/**
 * Application-wide providers. Order matters:
 * theme (html class) → server state (TanStack Query) → auth session.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryProvider>
        <AuthProvider>
          <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        </AuthProvider>
      </QueryProvider>
    </NextThemesProvider>
  );
}
