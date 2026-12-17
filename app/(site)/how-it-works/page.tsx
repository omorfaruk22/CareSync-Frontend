import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CreditCard,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WORKFLOW_STEPS } from "@/constants/home";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Learn the complete CareSync patient journey — find a verified specialist, pick a guaranteed slot, pay securely and get your consultation with digital prescriptions.",
  alternates: { canonical: "/how-it-works" },
};

const STEP_DETAILS: Record<
  string,
  { icon: LucideIcon; points: string[] }
> = {
  search: {
    icon: Search,
    points: [
      "Search by specialty, medical condition, city or fee",
      "Compare verified profiles, ratings and qualifications",
      "See transparent consultation fees before you commit",
    ],
  },
  calendar: {
    icon: CalendarClock,
    points: [
      "Real slot availability synced with the specialist's schedule",
      "Choose in-person visits or online video consultations",
      "Slots are guaranteed — no double-booking, no waiting rooms",
    ],
  },
  payment: {
    icon: CreditCard,
    points: [
      "Pay through SSLCommerz or Stripe inside a secure gateway",
      "Instant server-side verification — never client-side guesses",
      "Download receipts from your payment history anytime",
    ],
  },
  stethoscope: {
    icon: Stethoscope,
    points: [
      "Attend the consultation at the scheduled time",
      "Receive a digital prescription and consultation notes",
      "Track status: Pending → Confirmed → Completed in your dashboard",
    ],
  },
};

/** Full explanation of the CareSync patient workflow. */
export default function HowItWorksPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="How it works"
        title="Your care journey in four steps"
        description="CareSync replaces uncertain queues with guaranteed slots, verified payments and documented consultations."
        align="center"
      />

      {/* Four steps */}
      <ol className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {WORKFLOW_STEPS.map((step) => {
          const details = STEP_DETAILS[step.icon];
          const Icon = details?.icon ?? Sparkles;
          return (
            <li key={step.step} className="flex flex-col rounded-xl border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-3xl font-bold text-primary/20">
                  0{step.step}
                </span>
              </div>
              <h2 className="mt-4 text-base font-semibold">{step.title}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {step.description}
              </p>
              <ul className="mt-4 space-y-2 border-t pt-3">
                {details?.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 text-xs text-muted-foreground"
                  >
                    <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>

      {/* Supporting explanations */}
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Secure payments
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Payments run inside SSLCommerz or Stripe. CareSync marks an
            appointment as paid only after the backend verifies the gateway
            response — a browser redirect alone never confirms payment.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-5 w-5 text-primary" />
              AI-assisted triage
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Not sure where to start? Describe your symptoms to the AI Health
            Assistant for department recommendations and specialist suggestions.
            It is guidance only — never a confirmed diagnosis.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-primary" />
              Documented outcomes
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            After every consultation you receive a digital prescription, downloadable
            consultation notes and a full payment record inside your dashboard.
          </CardContent>
        </Card>
      </div>

      {/* Online vs in-person */}
      <section className="mt-10 rounded-2xl border bg-card p-7 sm:p-9">
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              In-person or online — same guaranteed slot
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every specialist publishes both consultation modes where
              available. Online consultations use secure video links delivered
              after payment confirmation, while in-person visits include the
              clinic address and directions in your appointment details.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/find-specialists">
                  Find a specialist
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai-assistant">Try AI assistant</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-background p-5">
              <Video className="h-6 w-6 text-primary" />
              <h3 className="mt-3 text-sm font-semibold">Online video visit</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Join from phone or laptop — link delivered after payment.
              </p>
            </div>
            <div className="rounded-xl border bg-background p-5">
              <Stethoscope className="h-6 w-6 text-primary" />
              <h3 className="mt-3 text-sm font-semibold">In-person visit</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Clinic address and slot time included in your appointment.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
