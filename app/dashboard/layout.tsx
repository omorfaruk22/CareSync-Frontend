"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { DashboardChrome } from "@/components/dashboard/DashboardChrome";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardPathFor, useAuth } from "@/providers/AuthProvider";
import type { Role } from "@/types";

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-64 border-r bg-card p-4 lg:block">
        <Skeleton className="h-9 w-32" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="mt-6 h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

/**
 * Role-based route protection for /dashboard/*.
 * Restores the session, bounces unauthenticated visitors to /login and
 * enforces each role's own dashboard route.
 */
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    const expected = dashboardPathFor(user.role);
    if (pathname !== expected) {
      const search = window.location.search;
      router.replace(`${expected}${search}`);
    }
  }, [user, isLoading, pathname, router]);

  if (isLoading || !user || pathname !== dashboardPathFor(user.role as Role)) {
    return <DashboardSkeleton />;
  }

  return (
    <DashboardChrome user={user} onLogout={() => void logout()}>
      {children}
    </DashboardChrome>
  );
}
