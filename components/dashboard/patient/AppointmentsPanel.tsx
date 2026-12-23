"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck,
  CalendarClock,
  CreditCard,
  FileText,
  Loader2,
  MonitorPlay,
  ShieldCheck,
  ShieldOff,
  Stethoscope,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt, formatDate, getInitials } from "@/lib/utils";
import {
  cancelAppointment,
  getMyAppointments,
  setHistoryConsent,
} from "@/services/appointments.service";
import { getDoctor } from "@/services/doctors.service";
import { getMyPayments, initiatePayment } from "@/services/payments.service";
import type { Appointment, Payment } from "@/types";
import { saveInvoicePdf } from "@/lib/invoice-pdf";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";

type FilterKey = "all" | "upcoming" | "completed" | "cancelled";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

function isUpcoming(appointment: Appointment): boolean {
  return appointment.status === "pending" || appointment.status === "confirmed";
}

function AppointmentCardSkeleton() {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-5">
      <div className="flex items-start gap-3">
        <Skeleton className="h-11 w-11 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-4 w-full" />
      <div className="flex gap-2">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-28" />
      </div>
    </div>
  );
}

/** Patient "My Appointments" panel with cancel + pay actions. */
export function AppointmentsPanel() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [cancelling, setCancelling] = useState<Appointment | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [consentBusyId, setConsentBusyId] = useState<string | null>(null);
  const [invoiceFor, setInvoiceFor] = useState<string | null>(null);
  const { user } = useAuth();

  /**
   * Task 2 — PDF invoice from an appointment: resolves the REAL payment
   * record (transaction id, status) first; if none exists the invoice is
   * not generated, so an unpaid booking can never look paid on paper.
   */
  async function handleInvoicePdf(appointment: Appointment) {
    setInvoiceFor(appointment.id);
    try {
      let payment: Payment | null = null;
      try {
        const payments = await getMyPayments(1, 500);
        payment =
          payments.data.find(
            (item) =>
              item.status === "paid" &&
              (item.appointmentId === appointment.id ||
                item.bookingRef === appointment.bookingRef),
          ) ?? null;
      } catch {
        /* handled below with an honest toast */
      }
      if (!payment) {
        toast.info(
          "No confirmed payment record found for this appointment yet.",
        );
        return;
      }
      let doctorRegistration: string | undefined;
      try {
        const doctorRes = await getDoctor(appointment.doctor.id);
        doctorRegistration = doctorRes.data?.registrationNo;
      } catch {
        /* Registration number is optional ("when available"). */
      }
      saveInvoicePdf({
        payment,
        appointment,
        doctorRegistration,
        patientName: user?.name ?? appointment.patient.name ?? "Patient",
      });
      toast.success("Invoice PDF downloaded.");
    } catch {
      toast.error("Could not generate the invoice PDF.");
    } finally {
      setInvoiceFor(null);
    }
  }

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["appointments", "me"],
    queryFn: () => getMyAppointments(undefined, 1, 50),
  });

  const appointments = data?.data ?? [];
  const filtered = appointments.filter((appointment) => {
    if (filter === "upcoming") return isUpcoming(appointment);
    if (filter === "completed") return appointment.status === "completed";
    if (filter === "cancelled") return appointment.status === "cancelled";
    return true;
  });

  async function confirmCancel() {
    if (!cancelling) return;
    setCancelBusy(true);
    try {
      await cancelAppointment(cancelling.id);
      toast.success("Appointment cancelled successfully.");
      setCancelling(null);
      await queryClient.invalidateQueries({ queryKey: ["appointments", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["payments", "me"] });
    } catch (cancelError) {
      toast.error(
        cancelError instanceof Error
          ? cancelError.message
          : "Could not cancel the appointment.",
      );
    } finally {
      setCancelBusy(false);
    }
  }

  async function handlePay(appointment: Appointment) {
    setPayingId(appointment.id);
    try {
      const result = await initiatePayment(appointment.id);
      const paymentUrl = result.data?.paymentUrl;
      if (paymentUrl) {
        window.location.assign(paymentUrl);
        return;
      }
      toast.error(
        "The backend did not return a payment URL. Please try again later.",
      );
    } catch (payError) {
      toast.error(
        payError instanceof Error
          ? payError.message
          : "Payment could not be started.",
      );
    } finally {
      setPayingId(null);
    }
  }

  /** Grant/revoke the consent operators need before viewing history. */
  async function handleConsent(appointment: Appointment) {
    setConsentBusyId(appointment.id);
    try {
      const next = !appointment.shareHistory;
      await setHistoryConsent(appointment.id, next);
      toast.success(
        next
          ? "Your specialist can now view your medical history for this appointment."
          : "History sharing revoked for this appointment.",
      );
      await queryClient.invalidateQueries({ queryKey: ["appointments", "me"] });
    } catch (consentError) {
      toast.error(
        consentError instanceof Error
          ? consentError.message
          : "Could not update history sharing.",
      );
    } finally {
      setConsentBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Appointment filters">
          {FILTERS.map((option) => (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={filter === option.key}
              onClick={() => setFilter(option.key)}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                filter === option.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {data?.meta?.demo && <DemoNotice />}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <AppointmentCardSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Your appointments could not be loaded."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : filtered.length > 0 ? (
        <ul className="space-y-4">
          {filtered.map((appointment) => {
            const needsPayment =
              appointment.payment?.status !== "paid" &&
              appointment.status !== "cancelled" &&
              appointment.status !== "completed";
            const canCancel = appointment.status === "pending";

            return (
              <li
                key={appointment.id}
                className="rounded-xl border bg-card p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar className="h-11 w-11">
                      <AvatarImage
                        src={appointment.doctor.photo}
                        alt={appointment.doctor.name}
                      />
                      <AvatarFallback className="text-xs">
                        {getInitials(appointment.doctor.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {appointment.doctor.name}
                      </p>
                      {appointment.doctor.specialty && (
                        <p className="truncate text-sm text-primary">
                          {appointment.doctor.specialty}
                        </p>
                      )}
                      {appointment.doctor.clinic && (
                        <p className="truncate text-xs text-muted-foreground">
                          {appointment.doctor.clinic}
                        </p>
                      )}
                    </div>
                  </div>

                  <StatusBadge status={appointment.status} />
                </div>

                <dl className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-xs text-muted-foreground">Date & time</dt>
                    <dd className="mt-0.5 font-medium">
                      {formatDate(appointment.slot?.date)} ·{" "}
                      {appointment.slot?.startTime}
                      {appointment.slot?.endTime
                        ? ` – ${appointment.slot.endTime}`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Mode</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-medium capitalize">
                      {appointment.mode === "online" ? (
                        <MonitorPlay className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <Stethoscope className="h-3.5 w-3.5 text-primary" />
                      )}
                      {appointment.mode === "online" ? "Online video" : "In-person"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Booking ref</dt>
                    <dd className="mt-0.5 font-medium">
                      {appointment.bookingRef || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Payment</dt>
                    <dd className="mt-1 flex items-center gap-2">
                      <StatusBadge status={appointment.payment?.status ?? "unpaid"} />
                      <span className="text-sm font-medium">
                        {formatBdt(appointment.fee)}
                      </span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/doctors/${appointment.doctor.id}`}>
                      View doctor
                    </Link>
                  </Button>

                  {appointment.payment?.status === "paid" && (
                    <Button
                      variant="outline"
                      size="sm"
                      title="Download the PDF invoice for this paid appointment"
                      disabled={invoiceFor === appointment.id}
                      onClick={() => void handleInvoicePdf(appointment)}
                    >
                      <FileText className="h-4 w-4" />
                      {invoiceFor === appointment.id
                        ? "Building…"
                        : "Invoice PDF"}
                    </Button>
                  )}

                  {needsPayment && (
                    <Button
                      size="sm"
                      disabled={payingId === appointment.id}
                      onClick={() => void handlePay(appointment)}
                    >
                      {payingId === appointment.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Redirecting…
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4" />
                          Complete payment
                        </>
                      )}
                    </Button>
                  )}

                  {canCancel && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setCancelling(appointment)}
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel appointment
                    </Button>
                  )}

                  {appointment.status !== "cancelled" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={
                        appointment.shareHistory
                          ? "text-primary"
                          : "text-muted-foreground"
                      }
                      disabled={consentBusyId === appointment.id}
                      onClick={() => void handleConsent(appointment)}
                      title="Allow your specialist to view your symptom logs and past prescriptions for this consultation"
                    >
                      {consentBusyId === appointment.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : appointment.shareHistory ? (
                        <ShieldCheck className="h-4 w-4" />
                      ) : (
                        <ShieldOff className="h-4 w-4" />
                      )}
                      {appointment.shareHistory
                        ? "History sharing on"
                        : "Share my history"}
                    </Button>
                  )}

                  {appointment.status === "confirmed" && (
                    <Badge variant="info" className="self-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      Arrive 10 minutes early
                    </Badge>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={CalendarCheck}
          title={
            filter === "all"
              ? "No appointments yet"
              : `No ${filter} appointments`
          }
          description={
            filter === "all"
              ? "Book your first consultation and it will appear here with live status updates."
              : "Appointments will appear here as their status changes."
          }
          actionLabel="Find a specialist"
          actionHref="/find-specialists"
        />
      )}

      {/* Cancellation confirmation — application dialog, never confirm() */}
      <Dialog
        open={Boolean(cancelling)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !cancelBusy) setCancelling(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this appointment?</DialogTitle>
            <DialogDescription>
              {cancelling &&
                `${cancelling.doctor.name} on ${formatDate(cancelling.slot?.date)} at ${cancelling.slot?.startTime}. This updates the backend immediately and frees the slot for other patients.`}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-muted-foreground">
            Paid appointments follow the platform refund policy. Pending
            appointments can be cancelled without charges.
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelling(null)}
              disabled={cancelBusy}
            >
              Keep appointment
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmCancel()}
              disabled={cancelBusy}
            >
              {cancelBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cancelling…
                </>
              ) : (
                "Yes, cancel appointment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
