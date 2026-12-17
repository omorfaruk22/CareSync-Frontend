import { api, ApiEnvelope } from "@/lib/api-client";
import type { AdminAnalytics, OperatorAnalytics } from "@/types";

/**
 * Backend aggregation endpoints ($match / $group / $project pipelines):
 * - GET /analytics/operator → revenue, appointment volume, avg ratings
 * - GET /analytics/admin    → platform-wide revenue, users, top specialties
 */
export async function getOperatorAnalytics(): Promise<
  ApiEnvelope<OperatorAnalytics>
> {
  return api.get<ApiEnvelope<OperatorAnalytics>>("/analytics/operator");
}

export async function getAdminAnalytics(): Promise<ApiEnvelope<AdminAnalytics>> {
  return api.get<ApiEnvelope<AdminAnalytics>>("/analytics/admin");
}
