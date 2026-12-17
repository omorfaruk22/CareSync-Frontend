"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarSearch } from "lucide-react";
import Link from "next/link";

import { DoctorCard } from "@/components/doctors/DoctorCard";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getFeaturedDoctors } from "@/services/doctors.service";

function DoctorCardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border bg-card p-5">
      <div className="flex items-start gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="mt-auto flex items-end justify-between border-t pt-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-6 w-20" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>
    </div>
  );
}

/** Homepage section: top-rated verified specialists fetched from the backend. */
export function FeaturedDoctors() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["doctors", "featured"],
    queryFn: () => getFeaturedDoctors(6),
  });

  return (
    <section aria-labelledby="featured-heading" className="container-page py-14 sm:py-18">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <p className="text-xs font-semibold tracking-widest text-primary uppercase">
              Featured specialists
            </p>
            {data?.meta?.demo && <DemoNotice />}
          </div>
          <h2
            id="featured-heading"
            className="text-2xl font-bold tracking-tight sm:text-3xl"
          >
            Meet top-rated verified doctors
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Hand-picked consultants with proven ratings, transparent fees and
            same-week availability.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/find-specialists">
            View all specialists
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <DoctorCardSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "We could not load featured specialists."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : data && data.data.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.data.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CalendarSearch}
          title="No specialists listed yet"
          description="Verified doctor profiles will appear here as soon as they are approved by CareSync admins."
          actionLabel="Browse departments"
          actionHref="/departments"
        />
      )}
    </section>
  );
}
