import { api, ApiEnvelope, type Paginated, type QueryParams } from "@/lib/api-client";
import type { Slot } from "@/types";

export interface SlotPayload {
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: "in-person" | "online";
}

/**
 * Operator schedule management. Doctor identity, clinic affiliation and the
 * doctor name are injected by the backend from the session token — the
 * operator never types them.
 */
export async function getMySlots(
  date?: string,
): Promise<Paginated<Slot>> {
  const query: QueryParams = { date: date || undefined, limit: 100 };
  return api.get<Paginated<Slot>>("/slots/me", { query });
}

export async function createSlot(
  payload: SlotPayload,
): Promise<ApiEnvelope<Slot>> {
  return api.post<ApiEnvelope<Slot>>("/slots", payload);
}

export async function updateSlot(
  id: string,
  payload: Partial<SlotPayload>,
): Promise<ApiEnvelope<Slot>> {
  return api.patch<ApiEnvelope<Slot>>(`/slots/${id}`, payload);
}

export async function deleteSlot(id: string): Promise<ApiEnvelope<null>> {
  return api.delete<ApiEnvelope<null>>(`/slots/${id}`);
}
