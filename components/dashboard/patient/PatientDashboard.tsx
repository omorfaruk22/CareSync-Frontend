"use client";

import { CalendarCheck, FileText, Heart, Search, Wallet } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AppointmentsPanel } from "@/components/dashboard/patient/AppointmentsPanel";
import { PaymentsPanel } from "@/components/dashboard/patient/PaymentsPanel";
import { PrescriptionsPanel } from "@/components/dashboard/operator/PrescriptionsPanel";
import { SavedSpecialistsPanel } from "@/components/dashboard/patient/SavedSpecialistsPanel";
import { EmptyState } from "@/components/shared/EmptyState";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "appointments", label: "My Appointments", icon: CalendarCheck },
  { key: "payments", label: "Payment History", icon: Wallet },
  { key: "prescriptions", label: "Prescriptions", icon: FileText },
  { key: "saved", label: "Saved Specialists", icon: Heart },
  { key: "find", label: "Find Specialists", icon: Search },
] as const;

/** Patient dashboard: appointments, payments, prescriptions and saved specialists. */
export function PatientDashboard() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") ?? "appointments";
  const active = TABS.some((item) => item.key === tab) ? tab : "appointments";

  return (
    <div className="space-y-5">
      {/* Tab switcher */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Patient dashboard sections"
      >
        {TABS.map((item) => {
          if (item.key === "find") {
            return (
              <Link
                key={item.key}
                href="/find-specialists"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          }
          return (
            <Link
              key={item.key}
              href={`/dashboard/patient${item.key === "appointments" ? "" : `?tab=${item.key}`}`}
              role="tab"
              aria-selected={active === item.key}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                active === item.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-accent",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </div>

      {active === "appointments" && <AppointmentsPanel />}
      {active === "payments" && <PaymentsPanel />}
      {active === "prescriptions" && <PrescriptionsPanel />}
      {active === "saved" && <SavedSpecialistsPanel />}
      {!TABS.some((item) => item.key === active) && (
        <EmptyState
          title="Section not found"
          description="Choose a section from the dashboard menu."
        />
      )}
    </div>
  );
}
