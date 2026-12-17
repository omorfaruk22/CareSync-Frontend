import { api, ApiEnvelope, type Paginated, type QueryParams } from "@/lib/api-client";
import type { Doctor, Payment, Role, User } from "@/types";

export interface DoctorApplication extends Doctor {
  submittedAt?: string;
  licenseDocuments?: { label: string; url: string }[];
  status?: "pending" | "approved" | "rejected";
  isSuspended?: boolean;
}

/** Admin: pending doctor applications awaiting verification. */
export async function getPendingDoctors(): Promise<
  Paginated<DoctorApplication>
> {
  return api.get<Paginated<DoctorApplication>>("/admin/doctors/pending");
}

/** Admin: full application detail including license documents. */
export async function getDoctorApplication(
  id: string,
): Promise<ApiEnvelope<DoctorApplication>> {
  return api.get<ApiEnvelope<DoctorApplication>>(`/admin/doctors/${id}`);
}

/** Admin: approve or reject a doctor listing. */
export async function reviewDoctor(
  id: string,
  action: "approve" | "reject",
  note?: string,
): Promise<ApiEnvelope<DoctorApplication>> {
  return api.patch<ApiEnvelope<DoctorApplication>>(
    `/admin/doctors/${id}/review`,
    { action, note },
  );
}

/** Admin: toggle the public "Verified" badge on a specialist. */
export async function toggleDoctorVerification(
  id: string,
  verified: boolean,
): Promise<ApiEnvelope<Doctor>> {
  return api.patch<ApiEnvelope<Doctor>>(
    `/admin/doctors/${id}/verification`,
    { verified },
  );
}

/** Admin: suspend or reactivate a doctor account. */
export async function toggleDoctorSuspension(
  id: string,
  suspended: boolean,
): Promise<ApiEnvelope<Doctor>> {
  return api.patch<ApiEnvelope<Doctor>>(`/admin/doctors/${id}/suspension`, {
    suspended,
  });
}

/** Admin: platform users with optional role filter. */
export async function getUsers(params: {
  search?: string;
  role?: Role | "all";
  page?: number;
} = {}): Promise<Paginated<User>> {
  const query: QueryParams = {
    search: params.search,
    role: params.role && params.role !== "all" ? params.role : undefined,
    page: params.page,
    limit: 20,
  };
  return api.get<Paginated<User>>("/admin/users", { query });
}

/** Admin: change a user's platform role. */
export async function updateUserRole(
  id: string,
  role: Role,
): Promise<ApiEnvelope<User>> {
  return api.patch<ApiEnvelope<User>>(`/admin/users/${id}/role`, { role });
}

/** Admin: all payment transactions (SSLCommerz / Stripe audit). */
export async function getTransactions(params: {
  search?: string;
  status?: "paid" | "unpaid" | "failed" | "refunded" | "all";
  page?: number;
} = {}): Promise<Paginated<Payment>> {
  const query: QueryParams = {
    search: params.search,
    status: params.status && params.status !== "all" ? params.status : undefined,
    page: params.page,
    limit: 15,
  };
  return api.get<Paginated<Payment>>("/admin/transactions", { query });
}
