import { BadgeCheck, Clock, MapPin, MonitorPlay, Stethoscope } from "lucide-react";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/shared/StarRating";
import { SaveSpecialistButton } from "@/components/doctors/SaveSpecialistButton";
import { formatBdt, getInitials } from "@/lib/utils";
import type { Doctor } from "@/types";

interface DoctorCardProps {
  doctor: Doctor;
  /** Render the "Book Appointment" primary action. */
  showBookAction?: boolean;
}

/** Doctor profile card used on the homepage and specialist catalog. */
export function DoctorCard({ doctor, showBookAction = true }: DoctorCardProps) {
  const hasOnline = !doctor.modes || doctor.modes.includes("online");
  const hasInPerson = !doctor.modes || doctor.modes.includes("in-person");

  return (
    <article className="group flex h-full flex-col rounded-xl border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="flex items-start gap-4">
        <Avatar className="h-16 w-16 shrink-0 border-2 border-primary/15">
          <AvatarImage src={doctor.photo} alt={doctor.name} />
          <AvatarFallback className="bg-primary/10 text-base text-primary">
            {getInitials(doctor.name)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-base font-semibold leading-tight">
              <Link
                href={`/doctors/${doctor.id}`}
                className="outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 rounded"
              >
                {doctor.name}
              </Link>
            </h3>
            {doctor.isVerified && (
              <Badge variant="outline" className="shrink-0 gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <BadgeCheck className="h-3 w-3" /> Verified
              </Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-sm font-medium text-primary">
            {doctor.specialty}
          </p>
          {doctor.qualifications && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {doctor.qualifications}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2 text-sm text-muted-foreground">
        {doctor.clinic && (
          <p className="flex items-center gap-2 truncate">
            <Stethoscope className="h-4 w-4 shrink-0 text-primary/70" />
            <span className="truncate">{doctor.clinic}</span>
          </p>
        )}
        {doctor.location && (
          <p className="flex items-center gap-2 truncate">
            <MapPin className="h-4 w-4 shrink-0 text-primary/70" />
            <span className="truncate">{doctor.location}</span>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {hasInPerson && (
            <Badge variant="muted" className="gap-1">
              <Stethoscope className="h-3 w-3" /> In-Person
            </Badge>
          )}
          {hasOnline && (
            <Badge variant="muted" className="gap-1">
              <MonitorPlay className="h-3 w-3" /> Online
            </Badge>
          )}
          {typeof doctor.experienceYears === "number" && (
            <Badge variant="muted" className="gap-1">
              <Clock className="h-3 w-3" /> {doctor.experienceYears}+ yrs
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-4">
        <div>
          <StarRating rating={doctor.rating ?? 0} count={doctor.reviewCount} />
          <p className="mt-1 text-xs text-muted-foreground">
            Consultation fee
          </p>
          <p className="text-lg font-bold text-foreground">
            {formatBdt(doctor.consultationFee)}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <SaveSpecialistButton
            doctorId={doctor.id}
            doctorName={doctor.name}
            variant="outline"
            size="sm"
            className="w-full"
          />
          <Button asChild variant="outline" size="sm">
            <Link href={`/doctors/${doctor.id}`}>View Profile</Link>
          </Button>
          {showBookAction && (
            <Button asChild size="sm">
              <Link href={`/doctors/${doctor.id}#book`}>Book Appointment</Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
