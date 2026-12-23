import {
  BadgeCheck,
  BarChart3,
  CalendarCheck,
  CalendarClock,
  FileText,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  Search,
  Stethoscope,
  Tags,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { dashboardPathFor } from "@/providers/AuthProvider";
import type { Role } from "@/types";

export interface DashboardNavItem {
  /** Identifier stored in ?tab= */
  tab: string;
  label: string;
  icon: LucideIcon;
  href: string;
}

/** Role-specific sidebar navigation for the three dashboards. */
export function dashboardNav(role: Role): DashboardNavItem[] {
  const base = dashboardPathFor(role);

  switch (role) {
    case "admin":
      return [
        { tab: "overview", label: "Overview", icon: LayoutDashboard, href: base },
        {
          tab: "verification",
          label: "Doctor Verification",
          icon: BadgeCheck,
          href: `${base}?tab=verification`,
        },
        {
          tab: "doctors",
          label: "Doctors",
          icon: Stethoscope,
          href: `${base}?tab=doctors`,
        },
        {
          tab: "users",
          label: "Users & Roles",
          icon: Users,
          href: `${base}?tab=users`,
        },
        {
          tab: "departments",
          label: "Departments",
          icon: Tags,
          href: `${base}?tab=departments`,
        },
        {
          tab: "transactions",
          label: "Transaction Audit",
          icon: Wallet,
          href: `${base}?tab=transactions`,
        },
        {
          tab: "tickets",
          label: "Support Tickets",
          icon: LifeBuoy,
          href: `${base}?tab=tickets`,
        },
      ];
    case "operator":
      return [
        {
          tab: "schedule",
          label: "Schedule & Slots",
          icon: CalendarClock,
          href: base,
        },
        {
          tab: "queue",
          label: "My Patients Queue",
          icon: Users,
          href: `${base}?tab=queue`,
        },
        {
          tab: "analytics",
          label: "Analytics & Earnings",
          icon: BarChart3,
          href: `${base}?tab=analytics`,
        },
        {
          tab: "profile",
          label: "Doctor Profile",
          icon: Stethoscope,
          href: `${base}?tab=profile`,
        },
      ];
    default:
      return [
        {
          tab: "appointments",
          label: "My Appointments",
          icon: CalendarCheck,
          href: base,
        },
        {
          tab: "payments",
          label: "Payment History",
          icon: Wallet,
          href: `${base}?tab=payments`,
        },
        {
          tab: "prescriptions",
          label: "Prescriptions",
          icon: FileText,
          href: `${base}?tab=prescriptions`,
        },
        {
          tab: "saved",
          label: "Saved Specialists",
          icon: Heart,
          href: `${base}?tab=saved`,
        },
        { tab: "find", label: "Find Specialists", icon: Search, href: "/find-specialists" },
      ];
  }
}

/** Page heading per tab. */
export const TAB_TITLES: Record<string, string> = {
  appointments: "My Appointments",
  payments: "Payment History",
  schedule: "Schedule & Slots",
  queue: "My Patients Queue",
  prescriptions: "Prescriptions",
  saved: "Saved Specialists",
  analytics: "Analytics & Earnings",
  overview: "Global Overview",
  verification: "Doctor Verification",
  users: "Users & Roles",
  transactions: "Transaction Audit",
  tickets: "Support Tickets",
  departments: "Departments",
  doctors: "Doctors",
  profile: "Doctor Profile",
};
