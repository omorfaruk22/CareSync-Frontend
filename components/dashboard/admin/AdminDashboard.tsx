"use client";

import {
  Activity,
  BadgeCheck,
  LifeBuoy,
  ReceiptText,
  Search,
  Stethoscope,
  Tags,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { DepartmentsPanel } from "@/components/dashboard/admin/DepartmentsPanel";
import { DoctorsPanel } from "@/components/dashboard/admin/DoctorsPanel";
import { OverviewPanel } from "@/components/dashboard/admin/OverviewPanel";
import { TicketsPanel } from "@/components/dashboard/admin/TicketsPanel";
import { TransactionsPanel } from "@/components/dashboard/admin/TransactionsPanel";
import { UsersPanel } from "@/components/dashboard/admin/UsersPanel";
import { VerificationPanel } from "@/components/dashboard/admin/VerificationPanel";
import { EmptyState } from "@/components/shared/EmptyState";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "overview", label: "Overview", icon: Activity },
  { key: "verification", label: "Doctor Verification", icon: BadgeCheck },
  { key: "doctors", label: "Doctors", icon: Stethoscope },
  { key: "users", label: "Users & Roles", icon: Users },
  { key: "departments", label: "Departments", icon: Tags },
  { key: "transactions", label: "Transactions", icon: ReceiptText },
  { key: "tickets", label: "Support Tickets", icon: LifeBuoy },
] as const;

/** Admin dashboard: overview, verification, users and transaction audit. */
export function AdminDashboard() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") ?? "overview";
  const active = TABS.some((item) => item.key === tab) ? tab : "overview";

  return (
    <div className="space-y-5">
      <div
        className="flex gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Admin dashboard sections"
      >
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/dashboard/admin${item.key === "overview" ? "" : `?tab=${item.key}`}`}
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

      {active === "overview" && <OverviewPanel />}
      {active === "verification" && <VerificationPanel />}
      {active === "doctors" && <DoctorsPanel />}
      {active === "users" && <UsersPanel />}
      {active === "departments" && <DepartmentsPanel />}
      {active === "transactions" && <TransactionsPanel />}
      {active === "tickets" && <TicketsPanel />}
      {!TABS.some((item) => item.key === active) && (
        <EmptyState
          title="Section not found"
          description="Choose a section from the dashboard menu."
        />
      )}
    </div>
  );
}
