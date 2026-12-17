import type { Metadata } from "next";
import { Suspense } from "react";

import { DoctorCatalog } from "@/components/doctors/DoctorCatalog";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Find Specialists — Search verified doctors",
  description:
    "Search CareSync's catalog of verified medical specialists by name, department, medical condition, location and consultation fee. Sort results and book guaranteed slots.",
  alternates: { canonical: "/find-specialists" },
};

function CatalogFallback() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="space-y-4 rounded-xl border bg-card p-5">
          <div className="flex items-start gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

/** Find Specialists / all-doctors catalog page. */
export default function FindSpecialistsPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Find specialists"
        title="Search verified doctors"
        description="Filter by department, medical condition, city and consultation fee — results update instantly with server-side pagination."
      />
      <Suspense fallback={<CatalogFallback />}>
        <DoctorCatalog />
      </Suspense>
    </div>
  );
}
