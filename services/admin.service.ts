import { api, ApiEnvelope, ApiError, type Paginated } from "@/lib/api-client";
import {
  docId,
  mapDepartment,
  mapDoctor,
  mapPayment,
  mapUser,
  paginate,
} from "@/lib/mappers";
import type { Department, Doctor, Payment, Role, User } from "@/types";

export interface DoctorApplication extends Doctor {
  submittedAt?: string;
  licenseDocuments?: { label: string; url: string }[];
  status?: "pending" | "approved" | "rejected";
  isSuspended?: boolean;
  /** Backend user id behind the doctor profile (needed for suspension). */
  userId?: string;
}

type RawDoctor = Record<string, unknown>;

/** Backend verification enum → application status vocabulary. */
function applicationStatus(verification: string): DoctorApplication["status"] {
  if (verification === "verified") return "approved";
  if (verification === "rejected") return "rejected";
  return "pending";
}

function mapApplication(raw: RawDoctor): DoctorApplication {
  const user = raw.user as Record<string, unknown> | undefined;
  const licenses = Array.isArray(raw.licenseDocuments)
    ? raw.licenseDocuments
        .map((url, index) =>
          typeof url === "string"
            ? { label: `License document ${index + 1}`, url }
            : null,
        )
        .filter((doc): doc is { label: string; url: string } => doc !== null)
    : [];

  return {
    ...mapDoctor(raw),
    submittedAt: typeof raw.createdAt === "string" ? raw.createdAt : undefined,
    licenseDocuments: licenses.length ? licenses : undefined,
    status: applicationStatus(String(raw.verification ?? "pending")),
    isSuspended: Boolean(user && user.status === "suspended"),
    userId: user ? docId(user) : undefined,
  };
}

/** Admin: pending doctor applications awaiting verification. */
export async function getPendingDoctors(): Promise<
  Paginated<DoctorApplication>
> {
  const res = await api.get<ApiEnvelope<RawDoctor[]>>(
    "/admin/doctor-applications",
  );
  const rows = (res.data ?? []).map(mapApplication);
  return paginate(rows, 1, Math.max(1, rows.length));
}

/** Admin: full application detail including license documents. */
export async function getDoctorApplication(
  id: string,
): Promise<ApiEnvelope<DoctorApplication>> {
  const res = await api.get<ApiEnvelope<RawDoctor[]>>(
    "/admin/doctor-applications",
  );
  const raw = (res.data ?? []).find((row) => docId(row) === id);
  if (!raw) throw new ApiError("Application not found.", 404);
  return { ...res, data: mapApplication(raw) };
}

/** Admin: approve or reject a doctor listing. */
export async function reviewDoctor(
  id: string,
  action: "approve" | "reject",
): Promise<ApiEnvelope<DoctorApplication>> {
  const res = await api.patch<ApiEnvelope<RawDoctor>>(
    `/admin/doctors/${id}/verification`,
    { verification: action === "approve" ? "verified" : "rejected" },
  );
  return { ...res, data: mapApplication(res.data ?? {}) };
}

/** Admin: toggle the public "Verified" badge on a specialist. */
export async function toggleDoctorVerification(
  id: string,
  verified: boolean,
): Promise<ApiEnvelope<Doctor>> {
  const res = await api.patch<ApiEnvelope<RawDoctor>>(
    `/admin/doctors/${id}/verification`,
    // Removing the badge returns the profile to `pending` (re-review), the
    // backend never allows self-verification.
    { verification: verified ? "verified" : "pending" },
  );
  return { ...res, data: mapDoctor(res.data ?? {}) };
}

/** Admin: suspend or reactivate a doctor's underlying user account. */
export async function toggleDoctorSuspension(
  userId: string,
  suspended: boolean,
): Promise<ApiEnvelope<User>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/admin/users/${userId}`,
    { status: suspended ? "suspended" : "active" },
  );
  return { ...res, data: mapUser(res.data ?? {}) };
}

const ROLE_TO_BACKEND: Record<Role, string> = {
  admin: "Admin",
  operator: "Operator",
  user: "User",
};

/** Admin: platform users with optional role filter (client-side over the
 *  backend's capped directory listing). */
export async function getUsers(params: {
  search?: string;
  role?: Role | "all";
  page?: number;
} = {}): Promise<Paginated<User>> {
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/admin/users",
  );
  let rows = (res.data ?? []).map(mapUser);

  const term = params.search?.trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (user) =>
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term),
    );
  }
  if (params.role && params.role !== "all") {
    rows = rows.filter((user) => user.role === params.role);
  }
  return paginate(rows, params.page ?? 1, 20);
}

/** Admin: change a user's platform role. */
export async function updateUserRole(
  id: string,
  role: Role,
): Promise<ApiEnvelope<User>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/admin/users/${id}`,
    { role: ROLE_TO_BACKEND[role] ?? "User" },
  );
  return { ...res, data: mapUser(res.data ?? {}) };
}

/** Admin: all payment transactions (SSLCommerz audit). */
export async function getTransactions(params: {
  search?: string;
  status?: "paid" | "unpaid" | "failed" | "refunded" | "all";
  page?: number;
} = {}): Promise<Paginated<Payment>> {
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/admin/payments",
  );
  let rows = (res.data ?? []).map(mapPayment);

  const term = params.search?.trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (payment) =>
        payment.transactionId.toLowerCase().includes(term) ||
        payment.bookingRef.toLowerCase().includes(term),
    );
  }
  if (params.status && params.status !== "all") {
    rows = rows.filter((payment) => payment.status === params.status);
  }
  return paginate(rows, params.page ?? 1, 15);
}

/* ------------------------------------------------------------------ */
/* Support tickets (contact form → admin queue)                        */
/* ------------------------------------------------------------------ */

export interface AdminTicket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "open" | "in-progress" | "closed";
  createdAt: string;
}

function mapTicket(raw: Record<string, unknown>): AdminTicket {
  const status = typeof raw.status === "string" ? raw.status : "open";
  return {
    id: String(raw._id ?? raw.id ?? ""),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    subject: String(raw.subject ?? ""),
    message: String(raw.message ?? ""),
    status: status === "in-progress" || status === "closed" ? status : "open",
    createdAt: String(raw.createdAt ?? ""),
  };
}

/** Admin: list all support tickets created through the contact form. */
export async function getTickets(): Promise<ApiEnvelope<AdminTicket[]>> {
  const res = await api.get<ApiEnvelope<unknown[]>>("/admin/tickets");
  const rows = Array.isArray(res.data) ? res.data : [];
  return {
    ...res,
    data: rows.map((row) => mapTicket(row as Record<string, unknown>)),
  };
}

/** Admin: move a ticket through open → in-progress → closed. */
export async function updateTicketStatus(
  id: string,
  status: AdminTicket["status"],
): Promise<ApiEnvelope<AdminTicket>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/admin/tickets/${id}`,
    { status },
  );
  return { ...res, data: mapTicket(res.data ?? {}) };
}

/* ------------------------------------------------------------------ */
/* Department categories (assignment: admin manages categories)        */
/* ------------------------------------------------------------------ */

export interface DepartmentPayload {
  name: string;
  description?: string;
  active?: boolean;
}

/** Admin: create a department category (strict backend body). */
export async function createDepartment(
  payload: DepartmentPayload,
): Promise<ApiEnvelope<Department>> {
  const res = await api.post<ApiEnvelope<Record<string, unknown>>>(
    "/admin/departments",
    payload,
  );
  return { ...res, data: mapDepartment(res.data ?? {}) };
}

/**
 * Admin: update a department. Setting `active: false` hides it from the
 * public catalog — the backend's public GET only returns active rows, so
 * it then also leaves this list (documented backend limitation: there is
 * no admin list-all endpoint and no delete).
 */
export async function updateDepartment(
  id: string,
  payload: DepartmentPayload,
): Promise<ApiEnvelope<Department>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/admin/departments/${id}`,
    payload,
  );
  return { ...res, data: mapDepartment(res.data ?? {}) };
}
