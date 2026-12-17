import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminDashboard } from "@/components/dashboard/admin/AdminDashboard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description:
    "CareSync administration — doctor verification, platform analytics, user roles and transaction audit.",
  robots: { index: false },
};

function Fallback() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-40 rounded-full" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

/** /dashboard/admin */
export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <AdminDashboard />
    </Suspense>
  );
}
