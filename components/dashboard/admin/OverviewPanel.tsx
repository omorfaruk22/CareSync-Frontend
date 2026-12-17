"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CircleDollarSign,
  Users,
  UserCheck,
} from "lucide-react";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { ErrorState } from "@/components/shared/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt } from "@/lib/utils";
import { getAdminAnalytics } from "@/services/analytics.service";

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${
            accent ? "bg-amber-500/12 text-amber-600" : "bg-primary/10 text-primary"
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <p className="mt-3 text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

/** Admin global overview: platform revenue, users, appointments, specialties. */
export function OverviewPanel() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["analytics", "admin"],
    queryFn: () => getAdminAnalytics(),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Platform analytics unavailable"
        message={
          error instanceof Error
            ? error.message
            : "The analytics endpoint could not be reached."
        }
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }

  const stats = data?.data;
  const specialties = stats?.topSpecialties ?? [];
  const maxCount = Math.max(1, ...specialties.map((item) => item.count));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Backend aggregation across bookings, users and payments.
        </p>
        <DemoNotice label="Backend stats" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={CircleDollarSign}
          label="Total platform revenue"
          value={formatBdt(stats?.totalRevenue ?? 0)}
        />
        <StatCard
          icon={Users}
          label="Registered users"
          value={String(stats?.totalUsers ?? 0)}
        />
        <StatCard
          icon={Activity}
          label="Active appointments"
          value={String(stats?.activeAppointments ?? 0)}
        />
        <StatCard
          icon={UserCheck}
          label="Specialty categories"
          value={String(specialties.length)}
          accent
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top specialties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {specialties.length > 0 ? (
              specialties.map((specialty) => (
                <div key={specialty.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{specialty.name}</span>
                    <span className="text-muted-foreground">
                      {specialty.count} bookings
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${Math.round((specialty.count / maxCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No booking data yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.monthlyRevenue && stats.monthlyRevenue.length > 0 ? (
              <ul className="space-y-2.5">
                {stats.monthlyRevenue.map((month) => (
                  <li
                    key={month.month}
                    className="flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm"
                  >
                    <span className="font-medium">{month.month}</span>
                    <span className="font-semibold text-primary">
                      {formatBdt(month.revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Revenue trends appear once payments are processed.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
