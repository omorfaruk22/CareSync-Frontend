"use client";

import {
  BarChart3,
  CalendarClock,
  ClipboardList,
  Search,
  Stethoscope,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AnalyticsPanel } from "@/components/dashboard/operator/AnalyticsPanel";
import { DoctorProfilePanel } from "@/components/dashboard/operator/DoctorProfilePanel";
import { QueuePanel } from "@/components/dashboard/operator/QueuePanel";
import { SchedulePanel } from "@/components/dashboard/operator/SchedulePanel";
import { EmptyState } from "@/components/shared/EmptyState";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "schedule", label: "Schedule & Slots", icon: CalendarClock },
  { key: "queue", label: "Patients Queue", icon: ClipboardList },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "profile", label: "Doctor Profile", icon: Stethoscope },
] as const;

/** Operator dashboard: schedule, patient queue and analytics. Prescribing
 *  happens from the queue (digital prescription dialog); issued scripts are
 *  read by patients from their own dashboard. */
export function OperatorDashboard() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") ?? "schedule";
  const active = TABS.some((item) => item.key === tab) ? tab : "schedule";

  return (
    <div className="space-y-5">
      <div
        className="flex gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Specialist dashboard sections"
      >
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/dashboard/operator${item.key === "schedule" ? "" : `?tab=${item.key}`}`}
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
        ))}
        <Link
          href="/find-specialists"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Search className="h-4 w-4" />
          Browse platform
        </Link>
      </div>

      {active === "schedule" && <SchedulePanel />}
      {active === "queue" && <QueuePanel />}
      {active === "analytics" && <AnalyticsPanel />}
      {active === "profile" && <DoctorProfilePanel />}
      {!TABS.some((item) => item.key === active) && (
        <EmptyState
          title="Section not found"
          description="Choose a section from the dashboard menu."
        />
      )}
    </div>
  );
}
