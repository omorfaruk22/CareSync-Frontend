import { api, ApiEnvelope, type Paginated } from "@/lib/api-client";
import { mapPrescription, paginate } from "@/lib/mappers";
import type { Medicine, Prescription } from "@/types";

export interface PrescriptionPayload {
  appointmentId: string;
  diagnosis?: string;
  medicines: Medicine[];
  advice?: string;
  notes?: string;
}

/**
 * Operator: issue a digital prescription for an appointment.
 * The backend stores three free-text columns — the structured
 * { diagnosis, medicines } document is kept as JSON inside `details`
 * (round-trips losslessly through GET /prescriptions/:id).
 */
export async function createPrescription(
  payload: PrescriptionPayload,
): Promise<ApiEnvelope<Prescription>> {
  const res = await api.post<ApiEnvelope<Record<string, unknown>>>(
    "/prescriptions",
    {
      appointmentId: payload.appointmentId,
      details: JSON.stringify({
        diagnosis: payload.diagnosis ?? "",
        medicines: payload.medicines,
      }),
      ...(payload.advice
        ? { medicationInstructions: payload.advice }
        : {}),
      ...(payload.notes ? { consultationNotes: payload.notes } : {}),
    },
  );
  return { ...res, data: mapPrescription(res.data ?? {}) };
}

/**
 * Prescriptions issued to the signed-in patient
 * (backend: GET /prescriptions/mine, role User).
 */
export async function getMyPrescriptions(): Promise<Paginated<Prescription>> {
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/prescriptions/mine",
  );
  return paginate((res.data ?? []).map(mapPrescription), 1, 50);
}

/** Fetch one prescription for printing / download. */
export async function getPrescription(
  id: string,
): Promise<ApiEnvelope<Prescription>> {
  const res = await api.get<ApiEnvelope<Record<string, unknown>>>(
    `/prescriptions/${id}`,
  );
  return { ...res, data: mapPrescription(res.data ?? {}) };
}
