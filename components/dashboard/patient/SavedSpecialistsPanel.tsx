"use client";

import { useQueries } from "@tanstack/react-query";
import { Heart } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { getDoctor } from "@/services/doctors.service";
import { useSavedIds } from "@/lib/wishlist";

import { DoctorCard } from "@/components/doctors/DoctorCard";
import { SaveSpecialistButton } from "@/components/doctors/SaveSpecialistButton";

/**
 * "Saved Specialists" (Task 3 of the completion audit).
 *
 * Honest persistence: the backend has no wishlist endpoints yet, so saves
 * live on this device (clearly labelled). Each saved id is resolved
 * against the live verified-doctors API — nothing is faked when a
 * specialist disappears from the catalog.
 */
export function SavedSpecialistsPanel() {
  const savedIds = useSavedIds();

  const results = useQueries({
    queries: savedIds.map((id) => ({
      queryKey: ["doctor", id] as const,
      queryFn: () => getDoctor(id),
      staleTime: 30_000,
      retry: false,
    })),
  });

  const anyLoading = results.some((result) => result.isPending);

  if (savedIds.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No saved specialists yet"
        description="Tap Save on any specialist card to keep them here for quick booking later."
        actionLabel="Browse specialists"
        actionHref="/find-specialists"
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Saved on this device.</span>{" "}
          Server-side wishlist sync arrives with the backend wishlist API
          (contract documented in the README).
        </p>
      </div>

      {anyLoading && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {savedIds.map((id) => (
            <Skeleton key={id} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {results.map((result, index) => {
          const doctorId = savedIds[index];
          if (result.isPending) return null;
          const doctor = result.data?.data;
          if (result.isError || !doctor) {
            return (
              <div
                key={doctorId}
                className="rounded-xl border bg-card p-5 text-sm"
              >
                <p className="font-medium">Specialist unavailable</p>
                <p className="mt-1 text-muted-foreground">
                  This profile is no longer in the verified catalog.
                </p>
                <SaveSpecialistButton
                  doctorId={doctorId}
                  doctorName="this specialist"
                  className="mt-3"
                />
              </div>
            );
          }
          return (
            <DoctorCard
              key={doctorId}
              doctor={doctor}
              showBookAction={false}
            />
          );
        })}
      </div>

      {results.some((result) => result.isError) && !anyLoading && (
        <ErrorState
          title="Some saved profiles could not be loaded"
          message="Check your connection and retry — unavailable specialists stay listed above so you can remove them."
          onRetry={() => {
            for (const result of results) void result.refetch();
          }}
        />
      )}
    </div>
  );
}
