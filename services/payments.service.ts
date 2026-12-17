import { api, ApiEnvelope, ApiError, type Paginated } from "@/lib/api-client";
import { mapPayment, paginate } from "@/lib/mappers";
import type { Payment } from "@/types";

/** sessionStorage key holding the in-flight gateway transaction. */
const PENDING_PAYMENT_KEY = "caresync:pending-payment";

interface PendingPayment {
  transactionId: string;
  appointmentId?: string;
  at: number;
}

function readPendingPayment(): PendingPayment | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingPayment;
    return parsed && typeof parsed.transactionId === "string"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/**
 * Payment workflow. The frontend NEVER marks a payment as successful on its
 * own: it asks the backend (`GET /payments/mine`, backed by server-side
 * gateway validation) to confirm the transaction. The backend's browser
 * redirect carries no query parameters, so the transaction reference is
 * remembered in sessionStorage when the gateway is opened.
 */
export async function initiatePayment(
  appointmentId: string,
): Promise<ApiEnvelope<{ paymentUrl?: string; transactionId?: string }>> {
  const res = await api.post<
    ApiEnvelope<{ transactionId?: string; gatewayUrl?: string }>
  >("/payments/initialize", { appointmentId });

  const transactionId = res.data?.transactionId;
  const paymentUrl = res.data?.gatewayUrl;
  if (transactionId && typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(
        PENDING_PAYMENT_KEY,
        JSON.stringify({ transactionId, appointmentId, at: Date.now() }),
      );
    } catch {
      /* Storage unavailable — verification can still use URL params. */
    }
  }

  return {
    ...res,
    data: { paymentUrl, transactionId },
  };
}

/**
 * Verify a gateway callback against the backend. Accepts an explicit
 * transaction id (URL params) or falls back to the reference stored when
 * the payment was initiated; then reads the backend's own payment record.
 */
export async function verifyPayment(params: {
  transaction_id?: string | null;
  val_id?: string | null;
  appointmentId?: string | null;
}): Promise<ApiEnvelope<Payment>> {
  const transactionId =
    params.transaction_id ??
    readPendingPayment()?.transactionId ??
    null;

  if (!transactionId) {
    throw new ApiError(
      "No transaction reference was found for this return. Check your payment history for the confirmed status.",
      404,
    );
  }

  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/payments/mine",
  );
  const raw = (res.data ?? []).find(
    (row) => String(row.transactionId ?? "") === transactionId,
  );
  if (!raw) {
    throw new ApiError(
      "This transaction has not reached the backend yet. Please wait a moment and retry, or check your payment history.",
      404,
    );
  }

  const payment = mapPayment(raw);
  if (payment.status === "paid" && typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(PENDING_PAYMENT_KEY);
    } catch {
      /* Ignore storage cleanup failures. */
    }
  }
  return { ...res, data: payment };
}

/** Patient: payment history with receipts. */
export async function getMyPayments(
  page = 1,
  limit = 10,
): Promise<Paginated<Payment>> {
  const res = await api.get<ApiEnvelope<Record<string, unknown>[]>>(
    "/payments/mine",
  );
  return paginate((res.data ?? []).map(mapPayment), page, limit);
}

/** Patient: single transaction (backend receipt endpoint). */
export async function getPayment(
  id: string,
): Promise<ApiEnvelope<Payment>> {
  const res = await api.get<
    ApiEnvelope<{ payment?: Record<string, unknown> }>
  >(`/payments/${id}/receipt`);
  const raw = res.data?.payment ?? {};
  return { ...res, data: mapPayment(raw) };
}
