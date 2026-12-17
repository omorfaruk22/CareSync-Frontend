import { api, ApiEnvelope, ApiError } from "@/lib/api-client";
import { DEMO_CLINICS } from "@/lib/demo-data";
import { mapClinic, mapDepartment } from "@/lib/mappers";
import { DEPARTMENTS } from "@/constants/departments";
import type { Clinic, Department } from "@/types";

/** Medical departments (backend first, static definitions as offline fallback). */
export async function getDepartments(): Promise<ApiEnvelope<Department[]>> {
  try {
    const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
      "/departments",
    );
    return { ...res, data: (res.data ?? []).map(mapDepartment) };
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      return {
        data: DEPARTMENTS.map((d) => ({
          id: d.slug,
          name: d.name,
          slug: d.slug,
          description: d.description,
        })),
        demo: true,
      };
    }
    throw error;
  }
}

/** Partner clinics / diagnostic centres. */
export async function getClinics(): Promise<ApiEnvelope<Clinic[]>> {
  try {
    const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
      "/clinics",
    );
    return { ...res, data: (res.data ?? []).map(mapClinic) };
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      return { data: DEMO_CLINICS, demo: true };
    }
    throw error;
  }
}
