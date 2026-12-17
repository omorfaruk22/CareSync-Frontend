import { api, ApiEnvelope, type Paginated, type QueryParams } from "@/lib/api-client";
import { mapSlot, paginate } from "@/lib/mappers";
import type { Slot } from "@/types";

export interface SlotPayload {
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: "in-person" | "online";
}

/** Backend slot input: ISO-8601 timestamps with timezone + Title-Case mode. */
function toBackendSlot(payload: Partial<SlotPayload>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (payload.date && payload.startTime) {
    body.startAt = new Date(`${payload.date}T${payload.startTime}:00`).toISOString();
  }
  if (payload.date && payload.endTime) {
    body.endAt = new Date(`${payload.date}T${payload.endTime}:00`).toISOString();
  }
  if (payload.fee !== undefined) body.fee = payload.fee;
  if (payload.mode !== undefined) {
    body.mode = payload.mode === "online" ? "Online" : "In-Person";
  }
  return body;
}

/**
 * Operator schedule management. Doctor identity, clinic affiliation and the
 * doctor name are injected by the backend from the session token — the
 * operator never types them.
 */
export async function getMySlots(
  date?: string,
): Promise<Paginated<Slot>> {
  // GET /slots/mine returns the full schedule (up to 500); the date filter
  // and pagination envelope are applied client-side.
  const query: QueryParams = { limit: 100 };
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/slots/mine",
    { query },
  );
  let rows = (res.data ?? []).map(mapSlot);
  if (date) rows = rows.filter((slot) => slot.date === date);
  return paginate(rows, 1, Math.max(1, rows.length));
}

export async function createSlot(
  payload: SlotPayload,
): Promise<ApiEnvelope<Slot>> {
  const res = await api.post<ApiEnvelope<Record<string, unknown>>>(
    "/slots",
    toBackendSlot(payload),
  );
  return { ...res, data: mapSlot(res.data ?? {}) };
}

export async function updateSlot(
  id: string,
  payload: Partial<SlotPayload>,
): Promise<ApiEnvelope<Slot>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    `/slots/${id}`,
    toBackendSlot(payload),
  );
  return { ...res, data: mapSlot(res.data ?? {}) };
}

export async function deleteSlot(id: string): Promise<ApiEnvelope<null>> {
  return api.delete<ApiEnvelope<null>>(`/slots/${id}`);
}
