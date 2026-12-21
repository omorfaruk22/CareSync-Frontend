"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck,
  ClipboardList,
  FilePenLine,
  History,
  Loader2,
  MonitorPlay,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { formatDate, getInitials } from "@/lib/utils";
import {
  getPatientHistory,
  getScheduleQueue,
  markAttendance,
  updateAppointmentProgress,
  type PatientHistory,
} from "@/services/appointments.service";
import {
  createPrescription,
} from "@/services/prescriptions.service";
import {
  prescriptionSchema,
  type PrescriptionFormValues,
} from "@/schemas/prescription.schema";
import type { Appointment, AppointmentStatus } from "@/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type QueueFilter = "all" | "pending" | "in-progress" | "completed";

const FILTERS: { key: QueueFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "in-progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

/* ------------------------------------------------------------------ */
/* Patient history dialog                                             */
/* ------------------------------------------------------------------ */

function HistoryDialog({
  appointment,
  open,
  onOpenChange,
}: {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["patient-history", appointment?.id],
    queryFn: () => getPatientHistory(appointment!),
    enabled: open && Boolean(appointment?.id),
  });

  const history: PatientHistory | undefined = data?.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Patient history — {appointment?.patient.name}
          </DialogTitle>
          <DialogDescription>
            Authorized medical context for this appointment only.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : isError ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "History could not be loaded."}
          </p>
        ) : history ? (
          <div className="space-y-4 text-sm">
            <section className="rounded-lg border bg-muted/40 p-4">
              <h4 className="font-semibold">Medical history</h4>
              <p className="mt-1.5 whitespace-pre-line text-muted-foreground">
                {history.medicalHistory ||
                  "No recorded medical history for this patient."}
              </p>
            </section>

            <section>
              <h4 className="font-semibold">Symptom logs</h4>
              {history.symptomLogs && history.symptomLogs.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {history.symptomLogs.map((log, index) => (
                    <li
                      key={`${log.date}-${index}`}
                      className="rounded-lg border p-3"
                    >
                      <p className="text-xs font-medium text-primary">
                        {formatDate(log.date)}
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        {log.symptoms}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-muted-foreground">
                  No symptom logs recorded.
                </p>
              )}
            </section>

            <section>
              <h4 className="font-semibold">Previous consultations</h4>
              {history.previousAppointments &&
              history.previousAppointments.length > 0 ? (
                <ul className="mt-2 space-y-1.5">
                  {history.previousAppointments.map((previous, index) => (
                    <li
                      key={`${previous.date}-${index}`}
                      className="flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <span>
                        {formatDate(previous.date)} · {previous.doctorName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {previous.diagnosis ?? "—"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-muted-foreground">
                  First recorded consultation.
                </p>
              )}
            </section>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Prescription dialog                                                */
/* ------------------------------------------------------------------ */

function emptyMedicine() {
  return { name: "", dosage: "", frequency: "", duration: "", instructions: "" };
}

function PrescriptionDialog({
  appointment,
  open,
  onOpenChange,
}: {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      diagnosis: "",
      medicines: [emptyMedicine()],
      advice: "",
      notes: "",
    },
    mode: "onBlur",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "medicines",
  });

  const {
    formState: { isSubmitting },
  } = form;

  async function onSubmit(values: PrescriptionFormValues) {
    if (!appointment) return;
    try {
      await createPrescription({
        appointmentId: appointment.id,
        diagnosis: values.diagnosis,
        medicines: values.medicines,
        advice: values.advice || undefined,
        notes: values.notes || undefined,
      });
      toast.success(
        `Prescription issued for ${appointment.patient.name}.`,
      );
      form.reset({
        diagnosis: "",
        medicines: [emptyMedicine()],
        advice: "",
        notes: "",
      });
      onOpenChange(false);
      await queryClient.invalidateQueries({
        queryKey: ["prescriptions", "me"],
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not issue the prescription.",
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Digital prescription — {appointment?.patient.name}
          </DialogTitle>
          <DialogDescription>
            Issue medicines with consultation notes. The patient receives it in
            their dashboard.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="diagnosis"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Diagnosis / working impression</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Acute viral pharyngitis"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel>Medicines</FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append(emptyMedicine())}
                  disabled={fields.length >= 20}
                >
                  + Add medicine
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Medicine {index + 1}
                    </span>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="cursor-pointer text-xs font-medium text-destructive hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <FormField
                    control={form.control}
                    name={`medicines.${index}.name`}
                    render={({ field: medicineField }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder="Medicine name (e.g. Paracetamol)"
                            {...medicineField}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name={`medicines.${index}.dosage`}
                      render={({ field: medicineField }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Dosage (500mg)"
                              {...medicineField}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`medicines.${index}.frequency`}
                      render={({ field: medicineField }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Frequency (2x daily)"
                              {...medicineField}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`medicines.${index}.duration`}
                      render={({ field: medicineField }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Duration (5 days)"
                              {...medicineField}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              ))}
            </div>

            <FormField
              control={form.control}
              name="advice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Advice (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="e.g. Rest, hydrate, follow up if fever persists beyond 3 days"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Consultation notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Clinical observations, follow-up plan…"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Issuing…
                  </>
                ) : (
                  <>
                    <FilePenLine className="h-4 w-4" />
                    Issue prescription
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Queue panel                                                         */
/* ------------------------------------------------------------------ */

function QueueRowSkeleton() {
  return (
    <div className="space-y-2 rounded-xl border bg-card p-4">
      <div className="flex gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <Skeleton className="h-4 w-full" />
    </div>
  );
}

/** Operator patient queue with attendance, progress and prescriptions. */
export function QueuePanel() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [historyFor, setHistoryFor] = useState<Appointment | null>(null);
  const [prescribing, setPrescribing] = useState<Appointment | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["appointments", "queue", filter],
    queryFn: () =>
      getScheduleQueue(filter === "all" ? undefined : (filter as AppointmentStatus)),
  });

  const appointments = data?.data ?? [];

  async function runAction(
    appointment: Appointment,
    action: () => Promise<unknown>,
    successMessage: string,
  ) {
    setBusyId(appointment.id);
    try {
      await action();
      toast.success(successMessage);
      await queryClient.invalidateQueries({ queryKey: ["appointments", "queue"] });
    } catch (actionError) {
      toast.error(
        actionError instanceof Error
          ? actionError.message
          : "Action failed. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Queue filters">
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

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <QueueRowSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "The patient queue could not be loaded."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : appointments.length > 0 ? (
        <div className="space-y-3">
          {appointments.map((appointment) => {
            const busy = busyId === appointment.id;
            // The backend only allows Confirmed (paid) appointments to
            // move into In-Progress.
            const canStart = appointment.status === "confirmed";
            const canComplete = appointment.status === "in-progress";

            return (
              <article
                key={appointment.id}
                className="rounded-xl border bg-card p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-11 w-11">
                      <AvatarImage
                        src={appointment.patient.avatar}
                        alt={appointment.patient.name}
                      />
                      <AvatarFallback className="text-xs">
                        {getInitials(appointment.patient.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {appointment.patient.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {appointment.patient.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={appointment.status} />
                    {appointment.attended !== undefined && (
                      <Badge variant={appointment.attended ? "success" : "muted"}>
                        {appointment.attended ? "Attended" : "Not attended"}
                      </Badge>
                    )}
                  </div>
                </div>

                <dl className="mt-3 grid gap-3 border-t pt-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">Schedule</dt>
                    <dd className="mt-0.5 font-medium">
                      {formatDate(appointment.slot?.date)} ·{" "}
                      {appointment.slot?.startTime}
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
                      {appointment.mode === "online" ? "Online" : "In-person"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Reported symptoms
                    </dt>
                    <dd className="mt-0.5 truncate font-medium">
                      {appointment.symptoms || "—"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setHistoryFor(appointment)}
                  >
                    <History className="h-4 w-4" />
                    Medical history
                  </Button>

                  {(canStart || canComplete) && (
                    <Button
                      variant={appointment.attended ? "success" : "outline"}
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          appointment,
                          () =>
                            markAttendance(appointment.id, !appointment.attended),
                          appointment.attended
                            ? "Attendance cleared — patient marked as not attended."
                            : "Attendance marked — patient attended this consultation.",
                        )
                      }
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CalendarCheck className="h-4 w-4" />
                      )}
                      {appointment.attended
                        ? "Mark not attended"
                        : "Mark attendance"}
                    </Button>
                  )}

                  {canStart && (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          appointment,
                          () =>
                            updateAppointmentProgress(
                              appointment.id,
                              "in-progress",
                            ),
                          "Consultation started — status is now In Progress.",
                        )
                      }
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ClipboardList className="h-4 w-4" />
                      )}
                      Start consultation
                    </Button>
                  )}

                  {canComplete && (
                    <Button
                      variant="success"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          appointment,
                          () =>
                            updateAppointmentProgress(appointment.id, "completed"),
                          "Appointment marked as completed.",
                        )
                      }
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserCheck className="h-4 w-4" />
                      )}
                      Mark completed
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant={appointment.prescription ? "outline" : "default"}
                    onClick={() => setPrescribing(appointment)}
                  >
                    <FilePenLine className="h-4 w-4" />
                    {appointment.prescription
                      ? "View / update prescription"
                      : "Write prescription"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title={filter === "all" ? "Queue is empty" : `No ${filter} appointments`}
          description="Scheduled patients appear here as soon as they book your slots."
        />
      )}

      <HistoryDialog
        appointment={historyFor}
        open={Boolean(historyFor)}
        onOpenChange={(open) => !open && setHistoryFor(null)}
      />
      <PrescriptionDialog
        appointment={prescribing}
        open={Boolean(prescribing)}
        onOpenChange={(open) => !open && setPrescribing(null)}
      />
    </div>
  );
}
