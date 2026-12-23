"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE } from "@/constants/site";
import { saveInvoicePdf } from "@/lib/invoice-pdf";
import { formatBdt, formatDate } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { getMyAppointments } from "@/services/appointments.service";
import { getDoctor } from "@/services/doctors.service";
import { getMyPayments } from "@/services/payments.service";
import type { Appointment, Payment } from "@/types";

/** Build a standalone printable receipt (HTML) and download it. */
function downloadReceipt(payment: Payment) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Receipt ${payment.transactionId}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0c1a20; margin: 40px; }
  .card { max-width: 640px; margin: auto; border: 1px solid #e2eceb; border-radius: 12px; padding: 32px; }
  h1 { font-size: 20px; color: #0d9488; margin: 0 0 4px; }
  .muted { color: #5b6b73; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  td { padding: 10px 0; border-bottom: 1px solid #e2eceb; font-size: 14px; }
  td:last-child { text-align: right; font-weight: bold; }
  .status { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #e7f6f4; color: #0f766e; font-size: 12px; font-weight: bold; text-transform: uppercase; }
  .foot { margin-top: 24px; font-size: 12px; color: #5b6b73; }
  @media print { .card { border: none; } }
</style>
</head>
<body>
  <div class="card">
    <h1>${SITE.name} — Payment Receipt</h1>
    <p class="muted">${SITE.tagline}</p>
    <p><span class="status">${payment.status}</span></p>
    <table>
      <tr><td>Transaction ID</td><td>${payment.transactionId}</td></tr>
      <tr><td>Booking reference</td><td>${payment.bookingRef}</td></tr>
      <tr><td>Amount</td><td>${formatBdt(payment.amount)} ${payment.currency ?? "BDT"}</td></tr>
      <tr><td>Method</td><td>${payment.method ?? "SSLCommerz"}</td></tr>
      <tr><td>Date</td><td>${formatDate(payment.paidAt ?? payment.createdAt)}</td></tr>
    </table>
    <p class="foot">Generated on ${formatDate(new Date().toISOString())}. This receipt reflects backend-verified payment status.</p>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `caresync-receipt-${payment.transactionId}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  toast.success("Receipt downloaded.");
}

/**
 * Generate the A4 PDF invoice (Task 2). The invoice shows the payment
 * status exactly as the backend reports it — an unpaid transaction is
 * never rendered as paid. Appointment context and the doctor's
 * registration number are fetched when available.
 */
async function buildInvoice(
  payment: Payment,
  patientName: string,
): Promise<void> {
  let appointment: Appointment | null = null;
  let doctorRegistration: string | undefined;

  if (payment.appointmentId) {
    try {
      const appointments = await getMyAppointments("all", 1, 100);
      appointment =
        appointments.data.find((item) => item.id === payment.appointmentId) ??
        null;
    } catch {
      /* Invoice still builds without appointment context. */
    }
    if (appointment?.doctor?.id) {
      try {
        const doctorRes = await getDoctor(appointment.doctor.id);
        doctorRegistration = doctorRes.data?.registrationNo;
      } catch {
        /* Registration number is optional ("when available"). */
      }
    }
  }

  saveInvoicePdf({
    payment,
    appointment,
    doctorRegistration,
    patientName,
  });
}

function PaymentRowSkeleton() {
  return (
    <div className="space-y-2 rounded-xl border bg-card p-4">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

/** Patient payment history with downloadable receipts and PDF invoices. */
export function PaymentsPanel() {
  const [page, setPage] = useState(1);
  const [invoiceFor, setInvoiceFor] = useState<string | null>(null);
  const { user } = useAuth();

  async function downloadInvoicePdf(payment: Payment) {
    setInvoiceFor(payment.id);
    try {
      await buildInvoice(payment, user?.name ?? "Patient");
      toast.success("Invoice PDF downloaded.");
    } catch {
      toast.error("Could not generate the invoice PDF.");
    } finally {
      setInvoiceFor(null);
    }
  }

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["payments", "me", page],
    queryFn: () => getMyPayments(page, 10),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          All transactions processed through SSLCommerz. Statuses are
          backend-verified.
        </p>
        {data?.meta?.demo && <DemoNotice />}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <PaymentRowSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Payment history could not be loaded."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : data && data.data.length > 0 ? (
        <>
          <div className="rounded-xl border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Booking ref</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-xs sm:text-sm">
                      {payment.transactionId}
                    </TableCell>
                    <TableCell className="font-medium">
                      {payment.bookingRef}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatBdt(payment.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(payment.paidAt ?? payment.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          title="Printable PDF invoice"
                          disabled={invoiceFor === payment.id}
                          onClick={() => void downloadInvoicePdf(payment)}
                        >
                          <FileText className="h-4 w-4" />
                          {invoiceFor === payment.id ? "Building…" : "PDF"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          title="Download HTML receipt"
                          onClick={() => downloadReceipt(payment)}
                        >
                          <Download className="h-4 w-4" />
                          Receipt
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            onPageChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          icon={Wallet}
          title="No payments yet"
          description="Once you complete a booking, every transaction and downloadable receipt will appear here."
          actionLabel="Browse specialists"
          actionHref="/find-specialists"
        />
      )}
    </div>
  );
}
