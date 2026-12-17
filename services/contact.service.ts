import { api, ApiEnvelope } from "@/lib/api-client";
import type { ContactPayload, SupportTicket } from "@/types";

/** Submit a support ticket through the contact form. */
export async function submitContact(
  payload: ContactPayload,
): Promise<ApiEnvelope<SupportTicket>> {
  return api.post<ApiEnvelope<SupportTicket>>("/contact", payload);
}
