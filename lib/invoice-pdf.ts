import { jsPDF } from "jspdf";

import { SITE } from "@/constants/site";
import { formatBdt, formatDate } from "@/lib/utils";
import type { Appointment, Payment } from "@/types";

/** Brand teal (#0d9488) — matches the CareSync design system. */
const BRAND: [number, number, number] = [13, 148, 136];
const INK: [number, number, number] = [12, 26, 32];
const MUTED: [number, number, number] = [91, 107, 115];
const OK: [number, number, number] = [22, 163, 74];
const WARN: [number, number, number] = [217, 119, 6];
const BAD: [number, number, number] = [220, 38, 38];

const STATUS_LABEL: Record<Payment["status"], string> = {
  paid: "PAID — confirmed with the payment gateway",
  unpaid: "UNPAID — not confirmed as paid",
  pending: "PENDING — not confirmed as paid",
  failed: "FAILED — not confirmed as paid",
  refunded: "REFUNDED",
};

function statusColor(status: Payment["status"]): [number, number, number] {
  if (status === "paid") return OK;
  if (status === "refunded") return WARN;
  if (status === "failed") return BAD;
  return WARN;
}

interface InvoiceInput {
  payment: Payment;
  /** When available, enriches the invoice with appointment context. */
  appointment?: Appointment | null;
  /** Doctor registration number, when it could be fetched. */
  doctorRegistration?: string;
  /** Name shown as the invoice recipient (from the signed-in session). */
  patientName: string;
}

/**
 * Build a printable A4 PDF invoice from backend-verified payment data.
 * The confirmation line is derived ONLY from `payment.status` — an unpaid
 * or uncertain transaction is never presented as paid.
 */
export function buildInvoicePdf({
  payment,
  appointment,
  doctorRegistration,
  patientName,
}: InvoiceInput): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = 210;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // ---- Header band -------------------------------------------------
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageWidth, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(SITE.name, margin, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Secure telehealth & specialist bookings", margin, 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("PAYMENT INVOICE", pageWidth - margin, 14, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Generated ${formatDate(new Date().toISOString())}`, pageWidth - margin, 21, {
    align: "right",
  });

  // ---- Status banner ----------------------------------------------
  let y = 40;
  const statusText = STATUS_LABEL[payment.status];
  const color = statusColor(payment.status);
  doc.setFillColor(...color);
  doc.rect(margin, y, contentWidth, 10, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(statusText, margin + 4, y + 6.4);
  y += 16;

  // ---- Detail rows -------------------------------------------------
  doc.setTextColor(...INK);
  const rows: Array<[string, string]> = [
    ["Invoice number", `INV-${payment.transactionId || payment.id}`],
    ["Booking reference", payment.bookingRef || "—"],
    ["Patient", patientName || "—"],
  ];
  if (appointment) {
    rows.push(["Doctor", appointment.doctor.name || "—"]);
    if (doctorRegistration) rows.push(["Registration no.", doctorRegistration]);
    rows.push(["Department", appointment.doctor.specialty || "—"]);
    rows.push([
      "Appointment",
      `${formatDate(appointment.slot.date)} · ${appointment.slot.startTime}–${appointment.slot.endTime}`,
    ]);
    rows.push([
      "Consultation mode",
      appointment.mode === "online" ? "Online (video)" : "In-person",
    ]);
  }
  rows.push(["Consultation fee", formatBdt(appointment?.fee ?? payment.amount)]);
  if (appointment && appointment.fee !== payment.amount) {
    rows.push(["Total charged", formatBdt(payment.amount)]);
    rows.push([
      "Difference",
      `${payment.amount > appointment.fee ? "+" : "−"}${formatBdt(Math.abs(payment.amount - appointment.fee))} (gateway/adjustment as recorded)`,
    ]);
  } else {
    rows.push(["Additional charges", "None"]);
  }
  rows.push(["Transaction ID", payment.transactionId || "—"]);
  rows.push(["Payment method", payment.method || "SSLCommerz"]);
  rows.push([
    "Payment confirmed",
    payment.status === "paid" ? "Yes — verified with the gateway" : "No — not confirmed as paid",
  ]);
  rows.push([
    "Payment timestamp",
    payment.status === "paid" && payment.paidAt
      ? formatDate(payment.paidAt)
      : "—",
  ]);

  const labelWidth = 62;
  for (const [label, value] of rows) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    doc.text(label, margin, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...INK);
    const wrapped = doc.splitTextToSize(String(value), contentWidth - labelWidth - 4);
    doc.text(wrapped, margin + labelWidth, y);
    y += Math.max(7, wrapped.length * 5 + 3);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y - 3, pageWidth - margin, y - 3);
  }

  // ---- Footer ------------------------------------------------------
  if (y > 245) {
    doc.addPage();
    y = 20;
  }
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const footer = doc.splitTextToSize(
    `Generated ${formatDate(new Date().toISOString())} by ${SITE.name}. This invoice reflects backend-verified payment data and ${SITE.name}'s booking records. It is not a medical record and not a tax document.`,
    contentWidth,
  );
  doc.text(footer, margin, Math.min(y + 6, 282));

  return doc;
}

/** Build and trigger the download of the invoice PDF. */
export function saveInvoicePdf(input: InvoiceInput): void {
  const doc = buildInvoicePdf(input);
  doc.save(`caresync-invoice-${input.payment.transactionId || input.payment.id}.pdf`);
}
