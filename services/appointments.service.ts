import {
  api,
  ApiEnvelope,
  type Paginated,
  type QueryParams,
} from "@/lib/api-client";
import type { Appointment, AppointmentStatus, ConsultationMode } from "@/types";

export interface BookAppointmentPayload {
  doctorId: string;
  slotId: string;
  date: string;
  mode: ConsultationMode;
  symptoms?: string;
}

/** Create a new appointment (payment is initiated separately). */
export async function bookAppointment(
  payload: BookAppointmentPayload,
): Promise<ApiEnvelope<Appointment>> {
  return api.post<ApiEnvelope<Appointment>>("/appointments", payload);
}

/** Patient: list my appointments, optionally filtered by status. */
export async function getMyAppointments(
  status?: AppointmentStatus | "all",
  page = 1,
  limit = 10,
): Promise<Paginated<Appointment>> {
  const query: QueryParams = {
    status: status && status !== "all" ? status : undefined,
    page,
    limit,
  };
  return api.get<Paginated<Appointment>>("/appointments/me", { query });
}

/** Patient: cancel a pending appointment (real-time backend update). */
export async function cancelAppointment(
  id: string,
): Promise<ApiEnvelope<Appointment>> {
  return api.patch<ApiEnvelope<Appointment>>(
    `/appointments/${id}/cancel`,
  );
}

/** Operator: scheduled patients queue for the authenticated specialist. */
export async function getScheduleQueue(
  status?: AppointmentStatus | "all",
): Promise<Paginated<Appointment>> {
  return api.get<Paginated<Appointment>>("/appointments/queue", {
    query: {
      status: status && status !== "all" ? status : undefined,
      limit: 50,
    },
  });
}

/** Operator: advance appointment progress — Pending → In-Progress → Completed. */
export async function updateAppointmentProgress(
  id: string,
  status: Exclude<AppointmentStatus, "cancelled">,
): Promise<ApiEnvelope<Appointment>> {
  return api.patch<ApiEnvelope<Appointment>>(
    `/appointments/${id}/status`,
    { status },
  );
}

/** Operator: mark patient attendance for a scheduled slot. */
export async function markAttendance(
  id: string,
  attended: boolean,
): Promise<ApiEnvelope<Appointment>> {
  return api.patch<ApiEnvelope<Appointment>>(
    `/appointments/${id}/attendance`,
    { attended },
  );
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

/** Operator: authorized view of a patient's medical history & symptom logs. */
export async function getPatientHistory(
  appointmentId: string,
): Promise<ApiEnvelope<PatientHistory>> {
  return api.get<ApiEnvelope<PatientHistory>>(
    `/appointments/${appointmentId}/patient-history`,
  );
}
