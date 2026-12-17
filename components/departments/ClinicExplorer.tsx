"use client";

import { useQuery } from "@tanstack/react-query";
import { Building2, MapPin, Phone } from "lucide-react";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DEPARTMENTS } from "@/constants/departments";
import { getClinics } from "@/services/departments.service";

function departmentName(slug: string): string {
  return DEPARTMENTS.find((d) => d.slug === slug)?.name ?? slug;
}

function ClinicCardSkeleton() {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <Skeleton className="h-5 w-40" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <div className="flex gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
    </div>
  );
}

/** Clinics & diagnostic centres fetched from the backend. */
export function ClinicExplorer() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["clinics"],
    queryFn: () => getClinics(),
  });

  return (
    <section aria-labelledby="clinics-heading" className="mt-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-xs font-semibold tracking-widest text-primary uppercase">
              Clinics & diagnostic centres
            </p>
            {data?.demo && <DemoNotice />}
          </div>
          <h2
            id="clinics-heading"
            className="mt-1 text-xl font-bold tracking-tight sm:text-2xl"
          >
            Partner medical centres
          </h2>
        </div>
        <p className="max-w-md text-sm text-muted-foreground">
          Every listed centre meets CareSync&apos;s verification standards for
          hygiene, licensing and specialist availability.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <ClinicCardSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Clinics could not be loaded."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : data && data.data.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.data.map((clinic) => (
            <article
              key={clinic.id}
              className="flex flex-col rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="h-5 w-5" />
                </span>
                <h3 className="text-sm leading-tight font-semibold">
                  {clinic.name}
                </h3>
              </div>

              <p className="mt-3 flex-1 text-sm text-muted-foreground">
                {clinic.description ??
                  "Verified care partner offering scheduled consultations through CareSync."}
              </p>

              <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                  {clinic.location}
                </p>
                {clinic.phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                    {clinic.phone}
                  </p>
                )}
              </div>

              {clinic.departments && clinic.departments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3">
                  {clinic.departments.slice(0, 3).map((slug) => (
                    <a
                      key={slug}
                      href={`/find-specialists?department=${slug}`}
                      className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      {departmentName(slug)}
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title="No clinics listed yet"
          description="Partner clinics and diagnostic centres will appear here once they are onboarded."
        />
      )}
    </section>
  );
}
