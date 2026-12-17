import type { Metadata } from "next";
import { Suspense } from "react";

import { PatientDashboard } from "@/components/dashboard/patient/PatientDashboard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Patient Dashboard",
  description:
    "Manage your CareSync appointments, complete payments and download receipts.",
  robots: { index: false },
};

function Fallback() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-36 rounded-full" />
        ))}
      </div>
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-44 w-full rounded-xl" />
      ))}
    </div>
  );
}

/** /dashboard/patient */
export default function PatientDashboardPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <PatientDashboard />
    </Suspense>
  );
}
