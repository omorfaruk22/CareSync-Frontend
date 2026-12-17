import type { Metadata } from "next";
import { Suspense } from "react";

import { OperatorDashboard } from "@/components/dashboard/operator/OperatorDashboard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Specialist Dashboard",
  description:
    "Manage consultation slots, patient queue, prescriptions and earnings on CareSync.",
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
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

/** /dashboard/operator */
export default function OperatorDashboardPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <OperatorDashboard />
    </Suspense>
  );
}
