"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CircleCheck,
  CircleX,
  Home,
  LifeBuoy,
  Loader2,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { ErrorState } from "@/components/shared/ErrorState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Logo } from "@/components/shared/Logo";
import { formatBdt, formatDate } from "@/lib/utils";
import { verifyPayment } from "@/services/payments.service";

type Kind = "success" | "fail" | "cancel";

const COPY: Record<
  Kind,
  {
    icon: React.ElementType;
    title: string;
    description: string;
    iconClass: string;
  }
> = {
  success: {
    icon: CircleCheck,
    title: "Verifying your payment…",
    description:
      "We are asking the backend to confirm this transaction with the payment gateway.",
    iconClass: "bg-emerald-500/12 text-emerald-600",
  },
  fail: {
    icon: CircleX,
    title: "Payment failed",
    description:
      "The payment gateway could not complete your transaction. If you are unsure whether a charge was made, check your payment history or contact support.",
    iconClass: "bg-destructive/10 text-destructive",
  },
  cancel: {
    icon: SearchX,
    title: "Payment cancelled",
    description:
      "You cancelled the checkout before completing it and your appointment is still pending payment. If you are unsure whether a charge was made, check your payment history or contact support.",
    iconClass: "bg-amber-500/12 text-amber-600",
  },
};

/**
 * Payment callback status view. For success redirects it NEVER trusts the
 * browser URL alone — the backend must verify the gateway response first.
 */
export function PaymentStatusView({ kind }: { kind: Kind }) {
  const searchParams = useSearchParams();
  const transactionId =
    searchParams.get("transaction_id") ?? searchParams.get("tran_id");
  const valId = searchParams.get("val_id") ?? searchParams.get("valId");
  const appointmentId = searchParams.get("appointmentId");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["payment", "verify", transactionId, valId],
    queryFn: () =>
      verifyPayment({
        transaction_id: transactionId,
        val_id: valId,
        appointmentId,
      }),
    enabled: kind === "success",
    retry: false,
  });

  const copy = COPY[kind];
  const Icon = copy.icon;

  if (kind === "success") {
    if (isLoading) {
      return (
        <StatusShell>
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Loader2 className="h-7 w-7 animate-spin" />
            </span>
            <h1 className="mt-4 text-xl font-bold">{copy.title}</h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {copy.description}
            </p>
            <div className="mt-6 w-full max-w-sm space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          </div>
        </StatusShell>
      );
    }

    if (isError) {
      return (
        <StatusShell>
          <ErrorState
            title="Payment not confirmed"
            message={
              error instanceof Error
                ? error.message
                : "The backend could not verify this transaction. It may still be processing."
            }
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link href="/dashboard/patient?tab=payments">
                <Wallet className="h-4 w-4" />
                Check payment history
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/contact">
                <LifeBuoy className="h-4 w-4" />
                Contact support
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">
                <Home className="h-4 w-4" />
                Back home
              </Link>
            </Button>
          </div>
        </StatusShell>
      );
    }

    const payment = data?.data;
    const verified = payment?.status === "paid";

    return (
      <StatusShell>
        <div className="flex flex-col items-center text-center">
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full ${
              verified
                ? "bg-emerald-500/12 text-emerald-600"
                : "bg-amber-500/12 text-amber-600"
            }`}
          >
            {verified ? (
              <CircleCheck className="h-7 w-7" />
            ) : (
              <ShieldCheck className="h-7 w-7" />
            )}
          </span>

          <h1 className="mt-4 text-xl font-bold">
            {verified ? "Payment verified" : "Payment not verified yet"}
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {verified
              ? "The backend confirmed this transaction with the payment gateway. Your appointment is secured."
              : "The backend has not confirmed this transaction as paid. Please check your payment history before retrying."}
          </p>

          {payment && (
            <dl className="mt-5 w-full max-w-sm space-y-2 rounded-xl border bg-card p-4 text-left text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Transaction</dt>
                <dd className="truncate font-medium">
                  {payment.transactionId}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Booking ref</dt>
                <dd className="font-medium">{payment.bookingRef}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-semibold">
                  {formatBdt(payment.amount)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={payment.status} />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Date</dt>
                <dd className="font-medium">
                  {formatDate(payment.paidAt ?? payment.createdAt)}
                </dd>
              </div>
            </dl>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href="/dashboard/patient?tab=appointments">
                View my appointments
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/patient?tab=payments">
                Payment history
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/contact">
                <LifeBuoy className="h-4 w-4" />
                Contact support
              </Link>
            </Button>
          </div>
        </div>
      </StatusShell>
    );
  }

  // fail / cancel — static gateway responses
  return (
    <StatusShell>
      <div className="flex flex-col items-center text-center">
        <span
          className={`flex h-14 w-14 items-center justify-center rounded-full ${copy.iconClass}`}
        >
          <Icon className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-bold">{copy.title}</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {copy.description}
        </p>
        {transactionId && (
          <p className="mt-3 text-xs text-muted-foreground">
            Reference: <span className="font-mono">{transactionId}</span>
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/dashboard/patient?tab=payments">
              <Wallet className="h-4 w-4" />
              Check payment history
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/contact">
              <LifeBuoy className="h-4 w-4" />
              Contact support
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/dashboard/patient?tab=appointments">
              <RefreshCw className="h-4 w-4" />
              Return to appointments
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/">
              <Home className="h-4 w-4" />
              Home
            </Link>
          </Button>
        </div>
      </div>
    </StatusShell>
  );
}

function StatusShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="care-gradient flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-7 shadow-xl sm:p-9">
        <div className="mb-6 flex justify-center">
          <Link href="/" aria-label="CareSync home">
            <Logo />
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
