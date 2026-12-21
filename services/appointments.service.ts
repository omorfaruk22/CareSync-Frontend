import { api, ApiEnvelope, type Paginated } from "@/lib/api-client";
import { mapAppointment, paginate, prescriptionDiagnosis } from "@/lib/mappers";
import type { Appointment, AppointmentStatus } from "@/types";

export interface BookAppointmentPayload {
  doctorId: string;
  slotId: string;
  date: string;
  mode: "in-person" | "online";
  symptoms?: string;
}

/** Backend appointment status vocabulary (Mongo enum) → UI statuses. */
const TO_BACKEND_STATUS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  "in-progress": "In-Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

/**
 * Create a new appointment (payment is initiated separately).
 * The backend accepts a strict `{ slotId, doctorId }` body — date/mode are
 * implied by the reserved slot itself.
 */
export async function bookAppointment(
  payload: BookAppointmentPayload,
): Promise<ApiEnvelope<Appointment>> {
  const res = await api.post<ApiEnvelope<Record<string, unknown>>>(
    "/appointments",
    { slotId: payload.slotId, doctorId: payload.doctorId },
  );
  return { ...res, data: mapAppointment(res.data ?? {}) };
}

/** Patient: list my appointments, optionally filtered by status. */
export async function getMyAppointments(
  status?: AppointmentStatus | "all",
  page = 1,
  limit = 10,
): Promise<Paginated<Appointment>> {
  // The backend returns the patient's appointments (up to 500, unpaginated);
  // filtering and pagination are applied here so the UI contract stays stable.
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/appointments/mine",
  );
  let rows = (res.data ?? []).map(mapAppointment);
  if (status && status !== "all") {
    rows = rows.filter((appointment) => appointment.status === status);
  }
  return paginate(rows, page, limit);
}

/** Patient: cancel a pending unpaid appointment. */
export async function cancelAppointment(
  id: string,
  reason?: string,
): Promise<ApiEnvelope<Appointment>> {
  const res = await api.post<ApiEnvelope<Record<string, unknown>>>(
    `/appointments/${id}/cancel`,
    reason ? { reason } : {},
  );
  return { ...res, data: mapAppointment(res.data ?? {}) };
}

/** Operator: scheduled patients queue for the authenticated specialist. */
export async function getScheduleQueue(
  status?: AppointmentStatus | "all",
): Promise<Paginated<Appointment>> {
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/appointments/queue",
  );
  let rows = (res.data ?? []).map(mapAppointment);
  if (status && status !== "all") {
    rows = rows.filter((appointment) => appointment.status === status);
  }
  return paginate(rows, 1, 50);
}

/**
 * Operator: advance appointment progress — Confirmed → In-Progress →
 * Completed (backend requires the paid transition chain).
 */
export async function updateAppointmentProgress(
  id: string,
  status: Exclude<AppointmentStatus, "cancelled" | "pending" | "confirmed">,
): Promise<ApiEnvelope<Appointment>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/appointments/${id}/progress`,
    { status: TO_BACKEND_STATUS[status] ?? status },
  );
  return { ...res, data: mapAppointment(res.data ?? {}) };
}

/** Patient: grant/revoke per-appointment medical-history sharing (consent). */
export async function setHistoryConsent(
  id: string,
  shareHistory: boolean,
): Promise<ApiEnvelope<{ id: string; shareHistory: boolean }>> {
  return api.patch(`/appointments/${id}/history-consent`, { shareHistory });
}

/**
 * Operator: set attendance for a paid Confirmed/In-Progress appointment
 * (backend PATCH /appointments/:id/attendance { attended } — colliding
 * states answer 409, which surfaces as a toast).
 */
export async function markAttendance(
  id: string,
  attended: boolean,
): Promise<ApiEnvelope<Appointment>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/appointments/${id}/attendance`,
    { attended },
  );
  return { ...res, data: mapAppointment(res.data ?? {}) };
}

/**
 * Patient: best-effort symptom log saved alongside a booking so the
 * specialist can see it (consent-gated) in the history dialog. Failures
 * never block the booking/payment flow.
 */
export async function logSymptoms(symptoms: string): Promise<boolean> {
  try {
    await api.post("/records/symptoms", { symptoms });
    return true;
  } catch {
    return false;
  }
}

export interface PatientHistory {
  patientName: string;
  medicalHistory?: string;
  symptomLogs?: { date: string; symptoms: string }[];
  previousAppointments?: {
    date: string;
    doctorName: string;
    diagnosis?: string;
  }[];
}

interface HistoryPayload {
  symptoms?: Record<string, unknown>[];
  prescriptions?: Record<string, unknown>[];
}

/**
 * Operator: consent-gated view of a patient's symptom logs and issued
 * prescriptions (`GET /records/patients/:patientId/history`). The backend
 * requires an active `shareHistory` consent on a recent consultation —
 * otherwise it answers 403, which the dialog surfaces verbatim.
 */
export async function getPatientHistory(
  appointment: Pick<Appointment, "id" | "patient">,
): Promise<ApiEnvelope<PatientHistory>> {
  const res = await api.get<ApiEnvelope<HistoryPayload>>(
    `/records/patients/${appointment.patient.id}/history`,
  );
  const symptoms = res.data?.symptoms ?? [];
  const prescriptions = res.data?.prescriptions ?? [];

  const diagnoses = prescriptions
    .map((raw) => prescriptionDiagnosis(raw))
    .filter((value): value is string => Boolean(value));

  return {
    ...res,
    data: {
      patientName: appointment.patient.name,
      medicalHistory: diagnoses.length
        ? [...new Set(diagnoses)].join("\n")
        : undefined,
      symptomLogs: symptoms.map((raw) => ({
        date: String(raw.createdAt ?? ""),
        symptoms: String(raw.symptoms ?? ""),
      })),
      previousAppointments: prescriptions.map((raw) => ({
        date: String(raw.issuedAt ?? raw.createdAt ?? ""),
        doctorName: "CareSync specialist",
        diagnosis: prescriptionDiagnosis(raw),
      })),
    },
  };
}
