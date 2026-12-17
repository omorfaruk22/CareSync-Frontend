import type { Metadata } from "next";
import { Suspense } from "react";

import { PaymentStatusView } from "@/components/payments/PaymentStatusView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Payment Status",
  robots: { index: false },
};

function Fallback() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-lg space-y-4 rounded-2xl border bg-card p-8 shadow-xl">
        <Skeleton className="mx-auto h-9 w-32" />
        <Skeleton className="mx-auto h-14 w-14 rounded-full" />
        <Skeleton className="mx-auto h-6 w-56" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
    </div>
  );
}

/** /payment/success — backend-verified payment result. */
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <PaymentStatusView kind="success" />
    </Suspense>
  );
}
