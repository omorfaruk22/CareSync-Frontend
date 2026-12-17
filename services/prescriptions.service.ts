import { api, ApiEnvelope, type Paginated } from "@/lib/api-client";
import type { Medicine, Prescription } from "@/types";

export interface PrescriptionPayload {
  appointmentId: string;
  diagnosis?: string;
  medicines: Medicine[];
  advice?: string;
  notes?: string;
}

/** Operator: issue a digital prescription for an appointment. */
export async function createPrescription(
  payload: PrescriptionPayload,
): Promise<ApiEnvelope<Prescription>> {
  return api.post<ApiEnvelope<Prescription>>("/prescriptions", payload);
}

/** Operator: prescriptions issued by the authenticated specialist. */
export async function getMyPrescriptions(): Promise<Paginated<Prescription>> {
  return api.get<Paginated<Prescription>>("/prescriptions/me", {
    query: { limit: 50 },
  });
}

/** Fetch one prescription for printing / download. */
export async function getPrescription(
  id: string,
): Promise<ApiEnvelope<Prescription>> {
  return api.get<ApiEnvelope<Prescription>>(`/prescriptions/${id}`);
}
