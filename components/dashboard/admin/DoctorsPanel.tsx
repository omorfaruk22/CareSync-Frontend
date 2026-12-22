"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  FileCheck2,
  FileX2,
  Loader2,
  Pencil,
  Plus,
  Stethoscope,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api-client";
import {
  adminDoctorSchema,
  splitLines,
  splitQualifications,
  type AdminDoctorFormValues,
} from "@/schemas/admin-doctor.schema";
import {
  createAdminDoctor,
  delistDoctor,
  getActiveOperators,
  getAdminDoctors,
  getPendingDoctors,
  reviewDoctor,
  updateAdminDoctor,
  type AdminDoctor,
  type AdminDoctorProfileInput,
} from "@/services/admin.service";
import { getDepartments } from "@/services/departments.service";
import type { Department } from "@/types";

type StatusFilter = "all" | "pending" | "verified" | "rejected";

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending review" },
  { key: "verified", label: "Listed" },
  { key: "rejected", label: "De-listed" },
];

function statusBadge(doctor: AdminDoctor) {
  if (doctor.verification === "verified") {
    return <Badge variant="success">Listed publicly</Badge>;
  }
  if (doctor.verification === "rejected") {
    return <Badge variant="secondary">De-listed</Badge>;
  }
  return <Badge variant="warning">Pending review</Badge>;
}

/**
 * Admin doctor management (docs/admin-doctor-management.md):
 * list all statuses, create a profile on an EXISTING active Operator
 * (always pending), edit (returns to pending), de-list (soft, reversible
 * — never deletes historical data) and review/restore via verification.
 */
export function DoctorsPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [profileDialog, setProfileDialog] = useState<
    { mode: "add" } | { mode: "edit"; doctor: AdminDoctor } | null
  >(null);
  const [delistTarget, setDelistTarget] = useState<AdminDoctor | null>(null);
  const [reviewTarget, setReviewTarget] = useState<AdminDoctor | null>(null);
  const [busy, setBusy] = useState(false);

  const doctorsQuery = useQuery({
    queryKey: ["admin", "doctors", "list", page],
    queryFn: () => getAdminDoctors(page, 20),
  });

  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: () => getDepartments(),
  });

  // License documents for the review dialog (pending applications only).
  const applicationsQuery = useQuery({
    queryKey: ["admin", "doctors", "pending"],
    queryFn: () => getPendingDoctors(),
    enabled: !!reviewTarget,
  });

  async function refreshAfterMutation() {
    await queryClient.invalidateQueries({ queryKey: ["admin", "doctors"] });
    await queryClient.invalidateQueries({ queryKey: ["doctors"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
  }

  async function runDelist() {
    if (!delistTarget) return;
    setBusy(true);
    try {
      await delistDoctor(delistTarget.id);
      toast.success(
        `${delistTarget.name} de-listed from public search. No records were deleted.`,
      );
      setDelistTarget(null);
      await refreshAfterMutation();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "De-listing failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runReview(action: "approve" | "reject") {
    if (!reviewTarget) return;
    setBusy(true);
    try {
      await reviewDoctor(reviewTarget.id, action);
      toast.success(
        action === "approve"
          ? reviewTarget.verification === "rejected"
            ? `${reviewTarget.name} restored to the public listing.`
            : `${reviewTarget.name} approved and published.`
          : `${reviewTarget.name}'s profile rejected — it stays hidden.`,
      );
      setReviewTarget(null);
      await refreshAfterMutation();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Review action failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const doctors = doctorsQuery.data?.data ?? [];
  const filtered =
    statusFilter === "all"
      ? doctors
      : doctors.filter((doctor) => doctor.verification === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Doctor profiles</h2>
          <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
            Lifecycle: create on an existing Operator → <b>pending</b> review →
            verified (public) → <b>de-listed</b> (reversible). De-listing and
            editing never delete data — the Operator account, appointments,
            prescriptions and payments always remain.
          </p>
        </div>
        <Button onClick={() => setProfileDialog({ mode: "add" })}>
          <Plus className="h-4 w-4" />
          Add doctor
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter doctors by status">
        {STATUS_FILTERS.map((filter) => {
          const count =
            filter.key === "all"
              ? doctors.length
              : doctors.filter((doctor) => doctor.verification === filter.key)
                  .length;
          return (
            <button
              key={filter.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === filter.key}
              onClick={() => setStatusFilter(filter.key)}
              className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                statusFilter === filter.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent"
              }`}
            >
              {filter.label}
              <span className="ml-1.5 rounded-full bg-background/20 px-1.5 text-[11px]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {doctorsQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-xl border bg-card p-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-8 w-40" />
            </div>
          ))}
        </div>
      ) : doctorsQuery.isError ? (
        <ErrorState
          message={
            doctorsQuery.error instanceof Error
              ? doctorsQuery.error.message
              : "Doctors could not be loaded."
          }
          onRetry={() => void doctorsQuery.refetch()}
          retrying={doctorsQuery.isFetching}
        />
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctor profiles yet"
          description="Create the first profile by linking an existing active Operator account — it stays pending until you review it."
          actionLabel="Add doctor"
          actionHref="#"
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="Nothing with this status"
          description="No profiles on this page match the selected status. Try another filter or page."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((doctor) => (
            <article
              key={doctor.id}
              className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{doctor.name}</h3>
                  {statusBadge(doctor)}
                </div>
                <p className="mt-0.5 text-sm text-primary">
                  {doctor.specialty}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {doctor.operator.name} · {doctor.operator.email || "no email"}
                  {doctor.operator.status &&
                    doctor.operator.status.toLowerCase() !== "active" && (
                      <Badge variant="destructive" className="ml-2">
                        Operator {doctor.operator.status}
                      </Badge>
                    )}
                </p>
                <dl className="mt-3 grid gap-2 border-t pt-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">Fee</dt>
                    <dd className="font-medium">
                      ৳{doctor.consultationFee.toLocaleString("en-BD")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Registration
                    </dt>
                    <dd className="font-medium">
                      {doctor.registrationNumber ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Location</dt>
                    <dd className="font-medium">{doctor.location ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Experience
                    </dt>
                    <dd className="font-medium">
                      {doctor.experience !== undefined
                        ? `${doctor.experience} years`
                        : "—"}
                    </dd>
                  </div>
                </dl>
                {doctor.qualificationsList &&
                  doctor.qualificationsList.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {doctor.qualificationsList.join(" · ")}
                    </p>
                  )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {doctor.verification === "pending" && (
                  <Button
                    size="sm"
                    onClick={() => setReviewTarget(doctor)}
                  >
                    <FileCheck2 className="h-4 w-4" />
                    Review
                  </Button>
                )}
                {doctor.verification === "rejected" && (
                  <Button
                    size="sm"
                    onClick={() => setReviewTarget(doctor)}
                  >
                    <Undo2 className="h-4 w-4" />
                    Restore after review
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProfileDialog({ mode: "edit", doctor })}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                {doctor.verification !== "rejected" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDelistTarget(doctor)}
                  >
                    <Ban className="h-4 w-4" />
                    De-list
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {doctorsQuery.data && doctorsQuery.data.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || doctorsQuery.isFetching}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {doctorsQuery.data.meta.page} of{" "}
            {doctorsQuery.data.meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={
              page >= doctorsQuery.data.meta.totalPages ||
              doctorsQuery.isFetching
            }
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {profileDialog && (
        <ProfileDialog
          mode={profileDialog.mode}
          doctor={profileDialog.mode === "edit" ? profileDialog.doctor : null}
          departments={departmentsQuery.data?.data ?? []}
          departmentsDemo={Boolean(departmentsQuery.data?.demo)}
          onClose={() => setProfileDialog(null)}
        />
      )}

      <Dialog
        open={!!delistTarget}
        onOpenChange={(open) => {
          if (!open) setDelistTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>De-list {delistTarget?.name}?</DialogTitle>
            <DialogDescription>
              De-listing sets the profile to <b>rejected</b> so it disappears
              from public search and new bookings are blocked.{" "}
              <b>Nothing is deleted:</b> the Operator account, slots,
              appointments, prescriptions and payment history all remain, and
              existing appointments are not cancelled. You can restore the
              profile after review at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDelistTarget(null)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void runDelist()}
              disabled={busy}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              De-list (keep history)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!reviewTarget}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewTarget?.verification === "rejected"
                ? `Restore ${reviewTarget?.name}?`
                : `Review ${reviewTarget?.name}`}
            </DialogTitle>
            <DialogDescription>
              {reviewTarget?.verification === "rejected"
                ? "Restore returns the profile to the public listing. Only do this after checking the registration and documents — the Operator account must be active."
                : "Check the registration and submitted documents independently before publishing. An admin-entered record is not evidence of a real medical qualification."}
            </DialogDescription>
          </DialogHeader>

          {reviewTarget && (
            <div className="space-y-3 text-sm">
              <dl className="grid gap-2 rounded-xl border p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Specialty</dt>
                  <dd className="font-medium">{reviewTarget.specialty}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Registration</dt>
                  <dd className="font-medium">
                    {reviewTarget.registrationNumber ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Operator</dt>
                  <dd className="font-medium">
                    {reviewTarget.operator.name} ({reviewTarget.operator.email})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Fee</dt>
                  <dd className="font-medium">
                    ৳{reviewTarget.consultationFee.toLocaleString("en-BD")}
                  </dd>
                </div>
              </dl>

              {applicationsQuery.isLoading ? (
                <Skeleton className="h-16 w-full" />
              ) : (() => {
                const application = applicationsQuery.data?.data.find(
                  (item) => item.id === reviewTarget.id,
                );
                const documents = application?.licenseDocuments ?? [];
                if (documents.length === 0) {
                  return (
                    <p className="text-xs text-muted-foreground">
                      Submitted documents{reviewTarget.verification === "pending" ? "" : " (pending uploads)"}: see the
                      Doctor Verification tab for the full application file.
                    </p>
                  );
                }
                return (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Submitted documents
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {documents.map((document) => (
                        <a
                          key={document.url}
                          href={document.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/5"
                        >
                          <FileCheck2 className="h-3.5 w-3.5" />
                          {document.label}
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewTarget(null)}
              disabled={busy}
            >
              Cancel
            </Button>
            {reviewTarget?.verification === "rejected" ? (
              <Button onClick={() => void runReview("approve")} disabled={busy}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Undo2 className="h-4 w-4" />
                Restore to listing
              </Button>
            ) : (
              <>
                <Button
                  variant="destructive"
                  onClick={() => void runReview("reject")}
                  disabled={busy}
                >
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <FileX2 className="h-4 w-4" />
                  Reject
                </Button>
                <Button onClick={() => void runReview("approve")} disabled={busy}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <FileCheck2 className="h-4 w-4" />
                  Approve & publish
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Create / edit dialog                                                */
/* ------------------------------------------------------------------ */

function ProfileDialog({
  mode,
  doctor,
  departments,
  departmentsDemo,
  onClose,
}: {
  mode: "add" | "edit";
  doctor: AdminDoctor | null;
  departments: Department[];
  departmentsDemo: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [operatorId, setOperatorId] = useState("");
  const [operatorError, setOperatorError] = useState("");
  const isEdit = mode === "edit";

  const operatorsQuery = useQuery({
    queryKey: ["admin", "operators", "picker"],
    queryFn: () => getActiveOperators(),
    enabled: !isEdit,
  });
  const allDoctorsQuery = useQuery({
    queryKey: ["admin", "doctors", "all-ids"],
    queryFn: () => getAdminDoctors(1, 100),
    enabled: !isEdit,
  });

  const form = useForm<AdminDoctorFormValues>({
    resolver: zodResolver(adminDoctorSchema),
    defaultValues: isEdit && doctor
      ? {
          professionalName: doctor.name,
          department: doctor.departmentId ?? "",
          qualifications:
            doctor.qualificationsList?.join("\n") ??
            doctor.qualifications ??
            "",
          registrationNumber: doctor.registrationNumber ?? "",
          licenseDocuments: "",
          location: doctor.location ?? "",
          consultationFee:
            doctor.consultationFee !== undefined
              ? String(doctor.consultationFee)
              : "",
          biography: doctor.bio ?? "",
          experience:
            doctor.experience !== undefined
              ? String(doctor.experience)
              : "",
        }
      : {
          professionalName: "",
          department: "",
          qualifications: "",
          registrationNumber: "",
          licenseDocuments: "",
          location: "",
          consultationFee: "",
          biography: "",
          experience: "",
        },
    mode: "onBlur",
  });

  const {
    formState: { isSubmitting },
  } = form;

  const usedOperatorIds = new Set(
    (allDoctorsQuery.data?.data ?? []).map((item) => item.operator.id),
  );
  const operatorOptions = (operatorsQuery.data ?? []).filter(
    (operator) => !usedOperatorIds.has(operator.id),
  );

  async function onSubmit(values: AdminDoctorFormValues) {
    if (!isEdit) {
      if (!operatorId) {
        setOperatorError("Choose an active Operator account.");
        return;
      }
      if (!values.licenseDocuments?.trim()) {
        form.setError("licenseDocuments", {
          message: "Add at least one license document URL.",
        });
        return;
      }
    }

    setBusy(true);
    try {
      if (isEdit && doctor) {
        const payload: Partial<AdminDoctorProfileInput> = {
          professionalName: values.professionalName,
          department: values.department,
          qualifications: splitQualifications(values.qualifications),
          registrationNumber: values.registrationNumber,
          location: values.location,
          consultationFee: Number(values.consultationFee),
          biography: (values.biography ?? "").trim(),
        };
        if (values.licenseDocuments?.trim()) {
          payload.licenseDocuments = splitLines(values.licenseDocuments);
        }
        if (values.experience?.trim()) {
          payload.experience = Number(values.experience);
        }
        await updateAdminDoctor(doctor.id, payload);
        toast.success(
          "Profile saved — returned to pending review and hidden from the public until verified again.",
        );
      } else {
        const profile: AdminDoctorProfileInput = {
          professionalName: values.professionalName,
          department: values.department,
          qualifications: splitQualifications(values.qualifications),
          registrationNumber: values.registrationNumber,
          licenseDocuments: splitLines(values.licenseDocuments ?? ""),
          location: values.location,
          consultationFee: Number(values.consultationFee),
          biography: values.biography?.trim() || undefined,
          experience: values.experience?.trim()
            ? Number(values.experience)
            : undefined,
        };
        await createAdminDoctor(operatorId, profile);
        toast.success(
          "Profile created as PENDING — hidden from patients until an admin reviews and verifies it. No account or password was created.",
        );
      }
      await queryClient.invalidateQueries({ queryKey: ["admin", "doctors"] });
      await queryClient.invalidateQueries({ queryKey: ["doctors"] });
      onClose();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Saving the doctor profile failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${doctor?.name}` : "Add doctor profile"}
          </DialogTitle>
          <DialogDescription>
            {isEdit ? (
              <>
                Saving sends this profile back to <b>pending</b> — it is hidden
                from the public until reviewed again. The Operator account and
                verification status cannot be changed here.
              </>
            ) : (
              <>
                Links an <b>existing active Operator</b> (no account or
                password is created) to a new profile that starts as{" "}
                <b>pending</b> — it stays hidden from patients until an admin
                reviews and verifies it.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {!isEdit && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium leading-none" htmlFor="operator-picker">
                  Existing active Operator
                </label>
                <Select
                  value={operatorId}
                  onValueChange={(value) => {
                    setOperatorId(value);
                    setOperatorError("");
                  }}
                >
                  <SelectTrigger id="operator-picker">
                    <SelectValue
                      placeholder={
                        operatorsQuery.isLoading
                          ? "Loading operators…"
                          : operatorOptions.length === 0
                            ? "No free active Operator accounts"
                            : "Choose an Operator account"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {operatorOptions.map((operator) => (
                      <SelectItem key={operator.id} value={operator.id}>
                        {operator.name} — {operator.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {operatorError ? (
                  <p className="text-sm text-destructive">{operatorError}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Operators without a doctor profile, from the registration
                    flow. The backend rejects accounts that are inactive or
                    already linked.
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="professionalName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Professional name</FormLabel>
                    <FormControl>
                      <Input placeholder="Dr. Ayesha Rahman" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {departments.map((department) => (
                          <SelectItem key={department.id} value={department.id}>
                            {department.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {departmentsDemo && (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        Offline demo list — connecting the backend is required
                        to create profiles.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="qualifications"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Qualifications</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder={"MBBS\nFCPS (Cardiology)"}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    One qualification per line (commas also accepted), max 20.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="registrationNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Registration number</FormLabel>
                    <FormControl>
                      <Input placeholder="BMDC-1001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="Dhaka" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="consultationFee"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Consultation fee (BDT)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="1"
                        placeholder="1200"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="experience"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Experience (years, optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step="1"
                        placeholder="12"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="licenseDocuments"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    License documents
                    {isEdit ? " (optional — blank keeps current)" : ""}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder={"https://example.com/license-front.jpg\nhttps://example.com/license-back.jpg"}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    One document URL per line, max 20. Submitted for
                    independent review — uploading does not verify the
                    profile.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="biography"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Biography (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Short professional summary…"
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
                onClick={onClose}
                disabled={busy || isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy || isSubmitting}>
                {(busy || isSubmitting) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isEdit ? "Save (returns to pending)" : "Create as pending"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
