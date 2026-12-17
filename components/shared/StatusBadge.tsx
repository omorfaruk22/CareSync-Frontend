import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AppointmentStatus, PaymentStatus } from "@/types";

const APPOINTMENT_STYLES: Record<
  AppointmentStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className:
      "border-transparent bg-amber-500/15 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
  },
  confirmed: {
    label: "Confirmed",
    className:
      "border-transparent bg-sky-500/15 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400",
  },
  "in-progress": {
    label: "In Progress",
    className:
      "border-transparent bg-violet-500/15 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400",
  },
  completed: {
    label: "Completed",
    className:
      "border-transparent bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  },
  cancelled: {
    label: "Cancelled",
    className:
      "border-transparent bg-red-500/15 text-red-600 dark:bg-red-500/20 dark:text-red-400",
  },
};

const PAYMENT_STYLES: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  paid: {
    label: "Paid",
    className:
      "border-transparent bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  },
  unpaid: {
    label: "Unpaid",
    className:
      "border-transparent bg-muted text-muted-foreground",
  },
  pending: {
    label: "Pending",
    className:
      "border-transparent bg-amber-500/15 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
  },
  failed: {
    label: "Failed",
    className:
      "border-transparent bg-red-500/15 text-red-600 dark:bg-red-500/20 dark:text-red-400",
  },
  refunded: {
    label: "Refunded",
    className:
      "border-transparent bg-sky-500/15 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: AppointmentStatus | PaymentStatus;
  className?: string;
}) {
  const style =
    APPOINTMENT_STYLES[status as AppointmentStatus] ??
    PAYMENT_STYLES[status as PaymentStatus];

  if (!style) {
    return (
      <Badge variant="muted" className={className}>
        {status}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn(style.className, className)}>
      {style.label}
    </Badge>
  );
}
