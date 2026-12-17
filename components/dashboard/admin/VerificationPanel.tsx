"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Ban,
  FileCheck2,
  FileX2,
  Loader2,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DemoNotice } from "@/components/shared/DemoNotice";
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
import { Skeleton } from "@/components/ui/skeleton";
import { getDoctors } from "@/services/doctors.service";
import {
  getDoctorApplication,
  getPendingDoctors,
  reviewDoctor,
  toggleDoctorSuspension,
  toggleDoctorVerification,
  type DoctorApplication,
} from "@/services/admin.service";

type PendingAction =
  | { type: "review"; application: DoctorApplication; action: "approve" | "reject" }
  | { type: "suspend"; application: DoctorApplication; suspended: boolean }
  | null;

function PendingCard({
  application,
  onReview,
}: {
  application: DoctorApplication;
  onReview: (application: DoctorApplication, action: "approve" | "reject") => void;
}) {
  return (
    <article className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{application.name}</h3>
            <Badge variant="warning">Pending review</Badge>
          </div>
          <p className="mt-0.5 text-sm text-primary">{application.specialty}</p>
          {application.qualifications && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {application.qualifications}
            </p>
          )}
        </div>
        <div className="text-right text-xs text-muted-foreground">
          {application.submittedAt && (
            <>
              Submitted
              <br />
              {new Date(application.submittedAt).toLocaleDateString("en-GB")}
            </>
          )}
        </div>
      </div>

      <dl className="mt-3 grid gap-2 border-t pt-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Clinic</dt>
          <dd className="font-medium">{application.clinic ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Registration</dt>
          <dd className="font-medium">{application.registrationNo ?? "—"}</dd>
        </div>
      </dl>

      {application.licenseDocuments &&
        application.licenseDocuments.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Submitted documents
            </p>
            <div className="flex flex-wrap gap-2">
              {application.licenseDocuments.map((document) => (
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
        )}

      <div className="mt-4 flex gap-2">
        <Button
          size="sm"
          onClick={() => onReview(application, "approve")}
        >
          <BadgeCheck className="h-4 w-4" />
          Approve listing
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onReview(application, "reject")}
        >
          <FileX2 className="h-4 w-4" />
          Reject
        </Button>
      </div>
    </article>
  );
}

/** Admin doctor verification: pending applications + specialist management. */
export function VerificationPanel() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<"pending" | "specialists">("pending");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const pendingQuery = useQuery({
    queryKey: ["admin", "doctors", "pending"],
    queryFn: () => getPendingDoctors(),
    enabled: view === "pending",
  });

  const specialistsQuery = useQuery({
    queryKey: ["doctors", "admin-list"],
    queryFn: () => getDoctors({ limit: 24, sort: "name" }),
    enabled: view === "specialists",
  });

  async function runPendingAction() {
    if (!pendingAction) return;
    setBusy(true);
    try {
      if (pendingAction.type === "review") {
        await reviewDoctor(
          pendingAction.application.id,
          pendingAction.action,
          note || undefined,
        );
        toast.success(
          pendingAction.action === "approve"
            ? `${pendingAction.application.name} approved and published.`
            : `${pendingAction.application.name}'s application rejected.`,
        );
      } else {
        await toggleDoctorSuspension(
          pendingAction.application.id,
          pendingAction.suspended,
        );
        toast.success(
          pendingAction.suspended
            ? "Doctor account suspended."
            : "Doctor account reactivated.",
        );
      }
      setPendingAction(null);
      setNote("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "doctors"] });
      await queryClient.invalidateQueries({ queryKey: ["doctors"] });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Action failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5" role="tablist" aria-label="Verification views">
          <button
            type="button"
            role="tab"
            aria-selected={view === "pending"}
            onClick={() => setView("pending")}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              view === "pending"
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-accent"
            }`}
          >
            Pending applications
            {pendingQuery.data && pendingQuery.data.data.length > 0 && (
              <span className="ml-1.5 rounded-full bg-amber-500/20 px-1.5 text-[11px] text-amber-600">
                {pendingQuery.data.data.length}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "specialists"}
            onClick={() => setView("specialists")}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              view === "specialists"
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-accent"
            }`}
          >
            Manage specialists
          </button>
        </div>
        {view === "specialists" && specialistsQuery.data?.meta?.demo && (
          <DemoNotice />
        )}
      </div>

      {view === "pending" ? (
        pendingQuery.isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="space-y-3 rounded-xl border bg-card p-5">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-40" />
              </div>
            ))}
          </div>
        ) : pendingQuery.isError ? (
          <ErrorState
            message={
              pendingQuery.error instanceof Error
                ? pendingQuery.error.message
                : "Pending applications could not be loaded."
            }
            onRetry={() => void pendingQuery.refetch()}
            retrying={pendingQuery.isFetching}
          />
        ) : pendingQuery.data && pendingQuery.data.data.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {pendingQuery.data.data.map((application) => (
              <PendingCard
                key={application.id}
                application={application}
                onReview={(app, action) =>
                  setPendingAction({ type: "review", application: app, action })
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="No pending applications"
            description="New doctor applications awaiting verification will appear here for inspection."
          />
        )
      ) : specialistsQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-xl border bg-card p-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      ) : specialistsQuery.isError ? (
        <ErrorState
          message={
            specialistsQuery.error instanceof Error
              ? specialistsQuery.error.message
              : "Specialists could not be loaded."
          }
          onRetry={() => void specialistsQuery.refetch()}
          retrying={specialistsQuery.isFetching}
        />
      ) : specialistsQuery.data && specialistsQuery.data.data.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {specialistsQuery.data.data.map((doctor) => {
            const suspended = (doctor as { isSuspended?: boolean }).isSuspended;
            return (
              <article
                key={doctor.id}
                className="rounded-xl border bg-card p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{doctor.name}</h3>
                      {doctor.isVerified && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        >
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </Badge>
                      )}
                      {suspended && (
                        <Badge variant="destructive">Suspended</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-primary">
                      {doctor.specialty}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {doctor.clinic} · {doctor.location}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                  <Button
                    variant={doctor.isVerified ? "outline" : "default"}
                    size="sm"
                    onClick={async () => {
                      try {
                        await toggleDoctorVerification(
                          doctor.id,
                          !doctor.isVerified,
                        );
                        toast.success(
                          doctor.isVerified
                            ? "Verification badge removed."
                            : "Verification badge enabled.",
                        );
                        await queryClient.invalidateQueries({
                          queryKey: ["doctors"],
                        });
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : "Action failed.",
                        );
                      }
                    }}
                  >
                    {doctor.isVerified ? (
                      <>
                        <ShieldOff className="h-4 w-4" />
                        Remove badge
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Verify specialist
                      </>
                    )}
                  </Button>

                  <Button
                    variant={suspended ? "default" : "destructive"}
                    size="sm"
                    onClick={() =>
                      setPendingAction({
                        type: "suspend",
                        application: doctor as DoctorApplication,
                        suspended: !suspended,
                      })
                    }
                  >
                    <Ban className="h-4 w-4" />
                    {suspended ? "Reactivate account" : "Suspend account"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title="No specialists found"
          description="Approved doctor listings will appear here for verification and suspension management."
        />
      )}

      {/* Action confirmation dialog */}
      <Dialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!busy && !open) {
            setPendingAction(null);
            setNote("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingAction?.type === "review"
                ? pendingAction.action === "approve"
                  ? "Approve this doctor?"
                  : "Reject this application?"
                : pendingAction?.type === "suspend" && pendingAction.suspended
                  ? "Suspend this doctor account?"
                  : "Reactivate this doctor account?"}
            </DialogTitle>
            <DialogDescription>
              {pendingAction &&
                `${pendingAction.application.name} — ${pendingAction.application.specialty}. This action updates the public listing immediately.`}
            </DialogDescription>
          </DialogHeader>

          {pendingAction?.type === "review" && (
            <div className="space-y-2">
              <label
                htmlFor="review-note"
                className="text-sm font-medium"
              >
                Note to applicant (optional)
              </label>
              <textarea
                id="review-note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="e.g. License document is clear — approved."
                className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPendingAction(null);
                setNote("");
              }}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant={
                pendingAction?.type === "review" &&
                pendingAction.action === "reject"
                  ? "destructive"
                  : pendingAction?.type === "suspend" && pendingAction.suspended
                    ? "destructive"
                    : "default"
              }
              onClick={() => void runPendingAction()}
              disabled={busy}
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Working…
                </>
              ) : (
                "Confirm"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
