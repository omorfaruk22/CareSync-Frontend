"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Clock,
  MapPin,
  MonitorPlay,
  Quote,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { ErrorState } from "@/components/shared/ErrorState";
import { StarRating } from "@/components/shared/StarRating";
import { SaveSpecialistButton } from "@/components/doctors/SaveSpecialistButton";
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatBdt, formatDate, getInitials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import {
  getDoctor,
  getDoctorReviews,
  getDoctorSlots,
} from "@/services/doctors.service";
import {
  bookAppointment,
  logSymptoms,
} from "@/services/appointments.service";
import { initiatePayment } from "@/services/payments.service";
import type { ConsultationMode, Slot } from "@/types";

function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function DetailsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <div className="rounded-xl border bg-card p-6">
          <div className="flex flex-col gap-5 sm:flex-row">
            <Skeleton className="h-28 w-28 rounded-xl" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-7 w-64" />
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-80" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-28" />
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-3 rounded-xl border bg-card p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <div className="space-y-4 rounded-xl border bg-card p-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}

/** Full specialist profile with ratings, slots and booking flow. */
export function DoctorDetails({ id }: { id: string }) {
  const router = useRouter();
  const { user } = useAuth();

  const [date, setDate] = useState(todayIso());
  const [mode, setMode] = useState<ConsultationMode>("in-person");
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [booking, setBooking] = useState(false);
  const [symptoms, setSymptoms] = useState("");

  const {
    data: doctorRes,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["doctor", id],
    queryFn: () => getDoctor(id),
  });
  const doctor = doctorRes?.data;
  const isDemoProfile = Boolean(doctorRes?.demo);

  const {
    data: slotsRes,
    isLoading: slotsLoading,
    isError: slotsError,
    error: slotsFetchError,
    refetch: refetchSlots,
  } = useQuery({
    queryKey: ["doctor-slots", id, date],
    queryFn: () => getDoctorSlots(id, date),
    enabled: Boolean(doctor),
  });

  const { data: reviewsRes, isLoading: reviewsLoading } = useQuery({
    queryKey: ["doctor-reviews", id],
    queryFn: () => getDoctorReviews(id),
  });

  const availableModes = useMemo<ConsultationMode[]>(() => {
    if (!doctor?.modes || doctor.modes.length === 0) return ["in-person", "online"];
    return doctor.modes;
  }, [doctor?.modes]);

  // Default to the first supported consultation mode.
  if (doctor && !availableModes.includes(mode)) {
    setMode(availableModes[0]);
  }

  const handleDateChange = (value: string) => {
    setDate(value);
    setSelectedSlot(null);
  };

  const openConfirmation = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedSlot) {
      toast.error("Please pick an available slot first.");
      return;
    }
    if (!user) {
      router.push(`/login?next=/doctors/${id}`);
      return;
    }
    setConfirmOpen(true);
  };

  const confirmBooking = async () => {
    if (!selectedSlot || !user) return;
    setBooking(true);
    try {
      const created = await bookAppointment({
        doctorId: id,
        slotId: selectedSlot.id,
        date,
        mode,
      });
      const appointmentId = created.data?.id;

      // Best-effort symptom log: the specialist can read it (with consent)
      // from the queue — never blocks booking or the payment redirect.
      const trimmedSymptoms = symptoms.trim();
      if (trimmedSymptoms) {
        void logSymptoms(trimmedSymptoms);
      }

      // Redirect to the payment gateway when the backend provides a URL.
      if (appointmentId) {
        try {
          const paymentRes = await initiatePayment(appointmentId);
          const paymentUrl = paymentRes.data?.paymentUrl;
          if (paymentUrl) {
            window.location.assign(paymentUrl);
            return;
          }
        } catch {
          /* Payment initiation failed — appointment still exists. */
        }
      }

      toast.success(
        "Appointment booked! Complete the payment from My Appointments.",
      );
      router.push("/dashboard/patient?tab=appointments");
    } catch (bookingError) {
      toast.error(
        bookingError instanceof Error
          ? bookingError.message
          : "Could not book the appointment.",
      );
    } finally {
      setBooking(false);
      setConfirmOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container-page py-10">
        <DetailsSkeleton />
      </div>
    );
  }

  if (isError || !doctor) {
    return (
      <div className="container-page py-10">
        <ErrorState
          title="Profile unavailable"
          message={
            error instanceof Error
              ? error.message
              : "This specialist profile could not be loaded."
          }
          onRetry={() => void refetch()}
        />
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href="/find-specialists">
              <ArrowLeft className="h-4 w-4" /> Back to specialists
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const reviews = reviewsRes?.data ?? [];

  return (
    <div className="container-page py-8 sm:py-10">
      <Link
        href="/find-specialists"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 rounded"
      >
        <ArrowLeft className="h-4 w-4" />
        All specialists
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Main column */}
        <div className="space-y-6">
          {/* Profile header */}
          <section className="rounded-xl border bg-card p-6 shadow-sm" aria-labelledby="doctor-name">
            <div className="flex flex-col gap-5 sm:flex-row">
              <Avatar className="h-28 w-28 shrink-0 rounded-xl border-2 border-primary/15">
                <AvatarImage src={doctor.photo} alt={doctor.name} />
                <AvatarFallback className="rounded-xl bg-primary/10 text-2xl text-primary">
                  {getInitials(doctor.name)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1
                        id="doctor-name"
                        className="text-2xl font-bold tracking-tight"
                      >
                        {doctor.name}
                      </h1>
                      {doctor.isVerified && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        >
                          <BadgeCheck className="h-3.5 w-3.5" /> Verified
                          specialist
                        </Badge>
                      )}
                      {isDemoProfile && <DemoNotice label="Demo profile" />}
                    </div>
                    <p className="mt-1 font-medium text-primary">
                      {doctor.specialty}
                    </p>
                    {doctor.qualifications && (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {doctor.qualifications}
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <StarRating
                      rating={doctor.rating ?? 0}
                      count={doctor.reviewCount}
                      size={16}
                    />
                    <p className="mt-2 text-sm text-muted-foreground">
                      {doctor.experienceYears
                        ? `${doctor.experienceYears}+ years experience`
                        : "Experienced specialist"}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 shrink-0 text-primary/70" />
                    <div>
                      <dt className="text-xs text-muted-foreground">Clinic</dt>
                      <dd className="font-medium">{doctor.clinic ?? "—"}</dd>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-primary/70" />
                    <div>
                      <dt className="text-xs text-muted-foreground">Location</dt>
                      <dd className="font-medium">{doctor.location ?? "—"}</dd>
                    </div>
                  </div>
                  {doctor.registrationNo && (
                    <div className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-primary/70" />
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Registration
                        </dt>
                        <dd className="font-medium">{doctor.registrationNo}</dd>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 shrink-0 text-primary/70" />
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Consultation fee
                      </dt>
                      <dd className="font-semibold">
                        {formatBdt(doctor.consultationFee)}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  {availableModes.map((availableMode) => (
                    <Badge key={availableMode} variant="muted" className="gap-1">
                      {availableMode === "online" ? (
                        <MonitorPlay className="h-3 w-3" />
                      ) : (
                        <Stethoscope className="h-3 w-3" />
                      )}
                      {availableMode === "online" ? "Online video" : "In-person"}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Bio */}
          <section className="rounded-xl border bg-card p-6 shadow-sm" aria-labelledby="about-heading">
            <h2 id="about-heading" className="text-base font-semibold">
              About {doctor.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {doctor.bio ??
                `${doctor.name} provides patient-focused consultations as ${doctor.specialty}. Book a guaranteed slot for an in-person visit or an online video consultation through CareSync.`}
            </p>
            {doctor.department && (
              <p className="mt-3 text-sm">
                <span className="font-medium">Department:</span>{" "}
                <Link
                  href={`/find-specialists?department=${doctor.departmentSlug ?? ""}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {doctor.department}
                </Link>
              </p>
            )}
          </section>

          {/* Reviews */}
          <section className="rounded-xl border bg-card p-6 shadow-sm" aria-labelledby="reviews-heading">
            <div className="flex items-center justify-between">
              <h2 id="reviews-heading" className="text-base font-semibold">
                Ratings &amp; patient reviews
              </h2>
              {reviewsRes?.demo && <DemoNotice />}
            </div>

            <div className="mt-4 flex items-center gap-4 border-b pb-4">
              <span className="text-4xl font-bold">
                {(doctor.rating ?? 0).toFixed(1)}
              </span>
              <div>
                <StarRating rating={doctor.rating ?? 0} size={16} />
                <p className="mt-1 text-xs text-muted-foreground">
                  Based on {doctor.reviewCount ?? reviews.length} reviews
                </p>
              </div>
            </div>

            {reviewsLoading ? (
              <div className="mt-4 space-y-3">
                {Array.from({ length: 2 }).map((_, index) => (
                  <div key={index} className="space-y-2 rounded-lg border p-4">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                ))}
              </div>
            ) : reviews.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {reviews.map((review) => (
                  <li
                    key={review.id}
                    className="rounded-lg border bg-background/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Quote className="h-3.5 w-3.5 text-primary/60" />
                        {review.patientName}
                      </span>
                      <StarRating rating={review.rating} size={13} />
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {review.comment}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground/70">
                      {formatDate(review.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                No reviews yet — be the first to share your experience after a
                consultation.
              </p>
            )}
          </section>
        </div>

        {/* Booking sidebar */}
        <aside className="lg:sticky lg:top-20 lg:h-fit" aria-labelledby="booking-heading">
          <form
            onSubmit={openConfirmation}
            className="space-y-4 rounded-xl border bg-card p-5 shadow-md"
          >
            <div className="flex items-baseline justify-between">
              <h2 id="booking-heading" className="text-base font-semibold">
                Book a consultation
              </h2>
              <span className="text-xl font-bold text-primary">
                {formatBdt(doctor.consultationFee)}
              </span>
            </div>

            <SaveSpecialistButton
              doctorId={doctor.id}
              doctorName={doctor.name}
              variant="outline"
              size="sm"
              className="w-full"
            />

            {/* Consultation mode */}
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Consultation mode</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["in-person", "online"] as ConsultationMode[]).map(
                  (option) => {
                    const supported = availableModes.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={!supported}
                        onClick={() => setMode(option)}
                        aria-pressed={mode === option}
                        className={[
                          "flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                          mode === option
                            ? "border-primary bg-primary/10 text-primary"
                            : "bg-card hover:bg-accent",
                        ].join(" ")}
                      >
                        {option === "online" ? (
                          <MonitorPlay className="h-4 w-4" />
                        ) : (
                          <Stethoscope className="h-4 w-4" />
                        )}
                        {option === "online" ? "Online" : "In-Person"}
                      </button>
                    );
                  },
                )}
              </div>
            </fieldset>

            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="slot-date">Preferred date</Label>
              <div className="relative">
                <CalendarDays className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="slot-date"
                  type="date"
                  value={date}
                  min={todayIso()}
                  onChange={(event) => handleDateChange(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-card px-3 pr-3 pl-9 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>
            </div>

            {/* Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Available slots</p>
                <span className="text-xs text-muted-foreground">
                  {formatDate(date)}
                </span>
              </div>

              {slotsLoading ? (
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-10 w-full" />
                  ))}
                </div>
              ) : slotsError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-xs text-muted-foreground">
                    {slotsFetchError instanceof Error
                      ? slotsFetchError.message
                      : "Slot availability could not be loaded."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => void refetchSlots()}
                  >
                    Retry
                  </Button>
                </div>
              ) : slotsRes?.data?.length ? (
                <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {slotsRes.data.map((slot) => {
                    const disabled = Boolean(slot.isBooked);
                    const active = selectedSlot?.id === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedSlot(slot)}
                        aria-pressed={active}
                        className={[
                          "rounded-md border px-2 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                          disabled
                            ? "cursor-not-allowed bg-muted text-muted-foreground/60 line-through"
                            : active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "bg-card hover:border-primary/50 hover:bg-primary/5",
                        ].join(" ")}
                      >
                        {slot.startTime} – {slot.endTime}
                        <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                          {slot.mode === "online" ? "Online" : "In-person"}
                          {slot.fee ? ` · ${formatBdt(slot.fee)}` : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-center">
                  <Clock className="mx-auto h-5 w-5 text-muted-foreground" />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    No slots on this date. Try another day.
                  </p>
                </div>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={!selectedSlot || isDemoProfile}
            >
              {isDemoProfile
                ? "Demo profile — booking offline"
                : selectedSlot
                  ? "Book Appointment"
                  : "Select a slot to book"}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Secure payment via SSLCommerz / Stripe after slot confirmation
            </p>
            {isDemoProfile && (
              <p className="text-center text-xs text-muted-foreground">
                This profile uses demo data — booking activates when the
                CareSync backend is online.
              </p>
            )}
          </form>
        </aside>
      </div>

      {/* Booking confirmation dialog (no browser confirm()) */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm your appointment</DialogTitle>
            <DialogDescription>
              Review the details below. You will be redirected to secure
              payment after confirming.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 rounded-lg border bg-muted/40 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Specialist</span>
              <span className="text-right font-medium">{doctor.name}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Date &amp; time</span>
              <span className="text-right font-medium">
                {formatDate(date)}, {selectedSlot?.startTime} –{" "}
                {selectedSlot?.endTime}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Mode</span>
              <span className="text-right font-medium capitalize">
                {mode === "online" ? "Online video" : "In-person"}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Fee</span>
              <span className="text-right font-semibold">
                {formatBdt(selectedSlot?.fee ?? doctor.consultationFee)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="booking-symptoms">
              Your symptoms (optional)
            </Label>
            <Textarea
              id="booking-symptoms"
              rows={3}
              placeholder="Describe what you're experiencing — saved to your records so the specialist can prepare. The specialist only sees this after you grant history consent."
              value={symptoms}
              onChange={(event) => setSymptoms(event.target.value)}
              disabled={booking}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={booking}
            >
              Go back
            </Button>
            <Button
              type="button"
              onClick={() => void confirmBooking()}
              disabled={booking}
            >
              {booking ? "Processing…" : "Confirm & pay"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
