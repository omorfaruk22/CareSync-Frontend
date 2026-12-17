import {
  Baby,
  Brain,
  HeartPulse,
  Bone,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { DEPARTMENTS } from "@/constants/departments";
import { cn } from "@/lib/utils";

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  cardiology: HeartPulse,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Sparkles,
  orthopedics: Bone,
  "general-medicine": Stethoscope,
};

/** Interactive department cards linking to filtered specialist results. */
export function BrowseDepartments() {
  return (
    <section
      aria-labelledby="departments-heading"
      className="border-y bg-card/70 py-14 sm:py-18"
    >
      <div className="container-page">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">
            Browse by department
          </p>
          <h2
            id="departments-heading"
            className="text-2xl font-bold tracking-tight sm:text-3xl"
          >
            Care organized around your needs
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Pick a specialty to see verified specialists, their fees and the
            next available slots.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((dept) => {
            const Icon = DEPARTMENT_ICONS[dept.slug] ?? Stethoscope;
            return (
              <Link
                key={dept.slug}
                href={`/find-specialists?department=${dept.slug}`}
                className="group flex flex-col rounded-xl border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <div className="flex items-start justify-between">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-lg transition-transform group-hover:scale-105"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${dept.accent} 14%, transparent)`,
                      color: dept.accent,
                    }}
                  >
                    <Icon className="h-5.5 w-5.5" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </div>

                <h3 className="mt-4 text-base font-semibold">{dept.name}</h3>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">
                  {dept.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {dept.conditions.slice(0, 3).map((condition) => (
                    <span
                      key={condition}
                      className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {condition}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>

        <div className={cn("mt-8 text-center")}>
          <Link
            href="/departments"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Explore all clinics & departments
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
