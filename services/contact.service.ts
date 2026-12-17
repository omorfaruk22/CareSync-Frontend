import { api, ApiEnvelope } from "@/lib/api-client";
import type { ContactPayload, SupportTicket } from "@/types";

/** Submit a support ticket through the contact form. */
export async function submitContact(
  payload: ContactPayload,
): Promise<ApiEnvelope<SupportTicket>> {
  const res = await api.post<ApiEnvelope<{ id?: string }>>(
    "/contact",
    payload,
  );
  const id = res.data?.id ?? "";
  return { ...res, data: { id, ticketId: id } };
}
