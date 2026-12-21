import { api, ApiEnvelope } from "@/lib/api-client";
import type { AdminAnalytics, OperatorAnalytics } from "@/types";

interface RawOperatorStats {
  totals?: {
    appointments?: number;
    completedAppointments?: number;
    pendingAppointments?: number;
    revenue?: number;
  };
  monthly?: { month?: string; appointments?: number; revenue?: number }[];
  ratings?: { averageRating?: number; count?: number };
}

interface RawAdminStats {
  totalRevenue?: number;
  totalUsers?: number;
  activeAppointments?: number;
  topSpecialties?: { department?: string; appointments?: number }[];
}

/**
 * Backend aggregation endpoints ($match / $group / $project pipelines):
 * - GET /analytics/operator → { totals, monthly, ratings }
 * - GET /analytics/admin    → { totalRevenue, totalUsers, … }
 * Shapes are mapped onto the dashboard's domain types here.
 */
export async function getOperatorAnalytics(): Promise<
  ApiEnvelope<OperatorAnalytics>
> {
  const res = await api.get<ApiEnvelope<RawOperatorStats>>(
    "/analytics/operator",
  );
  const raw = res.data ?? {};
  return {
    ...res,
    data: {
      totalAppointments: raw.totals?.appointments ?? 0,
      // Split counts from the same $group pipeline (status breakdown).
      completedAppointments: raw.totals?.completedAppointments ?? 0,
      pendingAppointments: raw.totals?.pendingAppointments ?? 0,
      totalRevenue: raw.totals?.revenue ?? 0,
      averageRating: raw.ratings?.averageRating ?? 0,
      monthly: (raw.monthly ?? []).map((row) => ({
        month: row.month ?? "",
        appointments: row.appointments ?? 0,
        // The backend aggregates monthly volume only (no per-month revenue).
        revenue: row.revenue ?? 0,
      })),
    },
  };
}

export async function getAdminAnalytics(): Promise<ApiEnvelope<AdminAnalytics>> {
  const res = await api.get<ApiEnvelope<RawAdminStats>>("/analytics/admin");
  const raw = res.data ?? {};
  return {
    ...res,
    data: {
      totalRevenue: raw.totalRevenue ?? 0,
      totalUsers: raw.totalUsers ?? 0,
      activeAppointments: raw.activeAppointments ?? 0,
      topSpecialties: (raw.topSpecialties ?? []).map((row) => ({
        name: row.department ?? "Specialty",
        count: row.appointments ?? 0,
      })),
      // The backend does not expose a monthly revenue series for admins.
      monthlyRevenue: undefined,
    },
  };
}
