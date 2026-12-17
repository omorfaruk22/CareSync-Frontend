"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarCheck,
  CircleDollarSign,
  Star,
  TrendingUp,
} from "lucide-react";

import { ErrorState } from "@/components/shared/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt } from "@/lib/utils";
import { getOperatorAnalytics } from "@/services/analytics.service";

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground/70">{hint}</p>}
      </CardContent>
    </Card>
  );
}

/** Operator analytics: appointments, revenue, ratings and monthly chart. */
export function AnalyticsPanel() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["analytics", "operator"],
    queryFn: () => getOperatorAnalytics(),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Analytics unavailable"
        message={
          error instanceof Error
            ? error.message
            : "Backend aggregation could not be reached."
        }
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }

  const stats = data?.data;
  const monthly = stats?.monthly ?? [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={CalendarCheck}
          label="Total appointments"
          value={String(stats?.totalAppointments ?? 0)}
          hint="MongoDB aggregation across all slots"
        />
        <StatCard
          icon={CircleDollarSign}
          label="Revenue generated"
          value={formatBdt(stats?.totalRevenue ?? 0)}
          hint="From backend-verified payments"
        />
        <StatCard
          icon={Star}
          label="Average patient rating"
          value={(stats?.averageRating ?? 0).toFixed(1)}
          hint="Across completed consultations"
        />
        <StatCard
          icon={TrendingUp}
          label="Completed appointments"
          value={
            stats?.completedAppointments !== undefined
              ? String(stats.completedAppointments)
              : "—"
          }
          hint={
            stats?.pendingAppointments !== undefined
              ? `${stats.pendingAppointments} still pending`
              : "Not tracked by the backend aggregation"
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly appointment volume</CardTitle>
        </CardHeader>
        <CardContent>
          {monthly.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthly} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "var(--foreground)",
                  }}
                  formatter={(value) => [value, "Appointments"]}
                />
                <Bar
                  dataKey="appointments"
                  fill="#0d9488"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No monthly data yet — statistics appear after your first
              appointments are recorded.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
