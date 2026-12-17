import { api, ApiEnvelope, type Paginated } from "@/lib/api-client";
import type { Payment } from "@/types";

/**
 * Payment workflow. The frontend NEVER marks a payment as successful on its
 * own — /payments/verify asks the backend to confirm the gateway response.
 */
export async function initiatePayment(
  appointmentId: string,
): Promise<ApiEnvelope<{ paymentUrl?: string; transactionId?: string }>> {
  return api.post<
    ApiEnvelope<{ paymentUrl?: string; transactionId?: string }>
  >("/payments/initiate", { appointmentId });
}

/** Verify a gateway callback (transaction_id / val_id) with the backend. */
export async function verifyPayment(params: {
  transaction_id?: string | null;
  val_id?: string | null;
  appointmentId?: string | null;
}): Promise<ApiEnvelope<Payment>> {
  return api.get<ApiEnvelope<Payment>>("/payments/verify", {
    query: {
      transaction_id: params.transaction_id ?? undefined,
      val_id: params.val_id ?? undefined,
      appointmentId: params.appointmentId ?? undefined,
    },
  });
}

/** Patient: payment history with receipts. */
export async function getMyPayments(
  page = 1,
  limit = 10,
): Promise<Paginated<Payment>> {
  return api.get<Paginated<Payment>>("/payments/me", {
    query: { page, limit },
  });
}

/** Patient: single transaction used for receipt download. */
export async function getPayment(
  id: string,
): Promise<ApiEnvelope<Payment>> {
  return api.get<ApiEnvelope<Payment>>(`/payments/${id}`);
}
