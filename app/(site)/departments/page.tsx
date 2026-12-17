import type { Metadata } from "next";
import {
  Baby,
  Bone,
  Brain,
  ChevronRight,
  HeartPulse,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { ClinicExplorer } from "@/components/departments/ClinicExplorer";
import { PageHeader } from "@/components/shared/PageHeader";
import { DEPARTMENTS } from "@/constants/departments";

export const metadata: Metadata = {
  title: "Clinics & Departments",
  description:
    "Explore CareSync's medical departments — cardiology, neurology, pediatrics, dermatology, orthopedics and general medicine — plus partner clinics and diagnostic centres.",
  alternates: { canonical: "/departments" },
};

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  cardiology: HeartPulse,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Sparkles,
  orthopedics: Bone,
  "general-medicine": Stethoscope,
};

/** Clinics & departments exploration page. */
export default function DepartmentsPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Clinics & departments"
        title="Explore care by specialty"
        description="Choose a department to see verified specialists, transparent fees and the next available slots — or browse our partner medical centres."
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DEPARTMENTS.map((dept) => {
          const Icon = DEPARTMENT_ICONS[dept.slug] ?? Stethoscope;
          return (
            <Link
              key={dept.slug}
              href={`/find-specialists?department=${dept.slug}`}
              className="group flex flex-col rounded-xl border bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <div className="flex items-center justify-between">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${dept.accent} 14%, transparent)`,
                    color: dept.accent,
                  }}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </div>

              <h2 className="mt-4 text-lg font-semibold">{dept.name}</h2>
              <p className="mt-1.5 flex-1 text-sm text-muted-foreground">
                {dept.description}
              </p>

              <ul className="mt-4 space-y-1.5 border-t pt-3">
                {dept.conditions.map((condition) => (
                  <li
                    key={condition}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <span className="h-1 w-1 rounded-full bg-primary/60" />
                    {condition}
                  </li>
                ))}
              </ul>

              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                View specialists
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>

      <ClinicExplorer />
    </div>
  );
}
