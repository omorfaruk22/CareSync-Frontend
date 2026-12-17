import type { Metadata } from "next";
import { Suspense } from "react";

import { PaymentStatusView } from "@/components/payments/PaymentStatusView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Payment Cancelled",
  robots: { index: false },
};

function Fallback() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-lg space-y-4 rounded-2xl border bg-card p-8 shadow-xl">
        <Skeleton className="mx-auto h-9 w-32" />
        <Skeleton className="mx-auto h-14 w-14 rounded-full" />
        <Skeleton className="mx-auto h-6 w-48" />
      </div>
    </div>
  );
}

/** /payment/cancel — user aborted the gateway checkout. */
export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <PaymentStatusView kind="cancel" />
    </Suspense>
  );
}
