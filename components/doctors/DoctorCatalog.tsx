"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CalendarSearch,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { DoctorCard } from "@/components/doctors/DoctorCard";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEPARTMENTS } from "@/constants/departments";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { getDoctors, type DoctorSort } from "@/services/doctors.service";

const SORT_OPTIONS: { value: DoctorSort; label: string }[] = [
  { value: "rating", label: "Top rated" },
  { value: "fee-asc", label: "Fee: low to high" },
  { value: "fee-desc", label: "Fee: high to low" },
  { value: "experience", label: "Most experienced" },
  { value: "name", label: "Name (A–Z)" },
];

function CardSkeleton() {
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

/**
 * Specialist catalog: compound search, department/fee/location filters,
 * sorting and server-side pagination synced with the URL.
 */
export function DoctorCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [department, setDepartment] = useState(
    searchParams.get("department") ?? "all",
  );
  const [location, setLocation] = useState(searchParams.get("location") ?? "");
  const [minFee, setMinFee] = useState(searchParams.get("minFee") ?? "");
  const [maxFee, setMaxFee] = useState(searchParams.get("maxFee") ?? "");
  const [sort, setSort] = useState<DoctorSort>(
    (searchParams.get("sort") as DoctorSort) ?? "rating",
  );
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 450);
  const debouncedLocation = useDebounce(location, 450);
  const debouncedMinFee = useDebounce(minFee, 600);
  const debouncedMaxFee = useDebounce(maxFee, 600);

  // Any filter change returns the user to page one.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, department, debouncedLocation, debouncedMinFee, debouncedMaxFee, sort]);

  const numericMin = Number(debouncedMinFee);
  const numericMax = Number(debouncedMaxFee);

  const query = {
    search: debouncedSearch.trim() || undefined,
    department: department !== "all" ? department : undefined,
    location: debouncedLocation.trim() || undefined,
    minFee: debouncedMinFee && Number.isFinite(numericMin) ? numericMin : undefined,
    maxFee: debouncedMaxFee && Number.isFinite(numericMax) ? numericMax : undefined,
    sort,
    page,
    limit: 9,
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["doctors", "catalog", query],
    queryFn: () => getDoctors(query),
    placeholderData: keepPreviousData,
  });

  // Keep the URL shareable/bookmarkable without adding noise.
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
    if (department !== "all") params.set("department", department);
    if (debouncedLocation.trim()) params.set("location", debouncedLocation.trim());
    if (debouncedMinFee) params.set("minFee", debouncedMinFee);
    if (debouncedMaxFee) params.set("maxFee", debouncedMaxFee);
    if (sort !== "rating") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, department, debouncedLocation, debouncedMinFee, debouncedMaxFee, sort, page]);

  const hasActiveFilters =
    department !== "all" ||
    Boolean(debouncedLocation.trim()) ||
    Boolean(debouncedMinFee) ||
    Boolean(debouncedMaxFee) ||
    Boolean(debouncedSearch.trim());

  const clearFilters = () => {
    setSearch("");
    setDepartment("all");
    setLocation("");
    setMinFee("");
    setMaxFee("");
    setSort("rating");
    setPage(1);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
      {/* Filters */}
      <div>
        <div className="lg:hidden">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {filtersOpen ? "Hide filters" : "Show filters"}
            {hasActiveFilters && (
              <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">
                !
              </span>
            )}
          </Button>
        </div>

        <aside
          aria-label="Specialist filters"
          className={cn(
            "mt-3 space-y-5 rounded-xl border bg-card p-5 lg:sticky lg:top-20 lg:mt-0 lg:block",
            filtersOpen ? "block" : "hidden",
          )}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide uppercase">
              Filters
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          {/* Department */}
          <div className="space-y-2">
            <Label htmlFor="filter-department">Department</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger id="filter-department" className="w-full">
                <SelectValue placeholder="All departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departments</SelectItem>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept.slug} value={dept.slug}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="filter-location">Location / city</Label>
            <div className="relative">
              <MapPin className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="filter-location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. Dhaka"
                className="pl-9"
              />
            </div>
          </div>

          {/* Fee range */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Consultation fee (৳)</legend>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                aria-label="Minimum fee"
                value={minFee}
                onChange={(event) => setMinFee(event.target.value)}
                placeholder="Min"
              />
              <span className="text-muted-foreground">–</span>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                aria-label="Maximum fee"
                value={maxFee}
                onChange={(event) => setMaxFee(event.target.value)}
                placeholder="Max"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Filter by minimum and maximum consultation fee.
            </p>
          </fieldset>

          <Button
            variant="secondary"
            className="w-full lg:hidden"
            onClick={() => setFiltersOpen(false)}
          >
            Apply filters
          </Button>
        </aside>
      </div>

      {/* Results */}
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, condition or specialty (e.g. migraine, cardiologist)"
              aria-label="Search specialists"
              className="h-11 pl-9"
            />
          </div>

          <Select
            value={sort}
            onValueChange={(value) => setSort(value as DoctorSort)}
          >
            <SelectTrigger className="h-11 w-full sm:w-52" aria-label="Sort specialists">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {isLoading
              ? "Searching specialists…"
              : data
                ? `${data.meta.total} specialist${data.meta.total === 1 ? "" : "s"} found`
                : ""}
          </p>
          {data?.meta?.demo && <DemoNotice />}
        </div>

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <CardSkeleton key={index} />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load specialists"
            message={
              error instanceof Error
                ? error.message
                : "Please try again in a moment."
            }
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        ) : data && data.data.length > 0 ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {data.data.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} />
              ))}
            </div>
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              onPageChange={(next) => {
                setPage(next);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </>
        ) : (
          <EmptyState
            icon={CalendarSearch}
            title="No specialists match your filters"
            description="Try a different specialty, widen the fee range or clear the filters to see everyone."
            actionLabel={hasActiveFilters ? "Clear filters" : undefined}
            onAction={hasActiveFilters ? clearFilters : undefined}
          />
        )}
      </div>
    </div>
  );
}
