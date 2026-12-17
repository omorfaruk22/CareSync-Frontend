import type { Metadata } from "next";
import {
  Building2,
  Eye,
  Goal,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/shared/PageHeader";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getInitials } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "CareSync's vision, mission, healthcare advisory team, partner medical centres and the clinical standards behind every verified booking.",
  alternates: { canonical: "/about" },
};

const ADVISORY_TEAM = [
  {
    name: "Dr. Aminul Karim",
    role: "Clinical Advisor",
    credential: "MBBS, MD (Medicine) · 20+ years",
  },
  {
    name: "Dr. Shirin Akter",
    role: "Cardiology Advisor",
    credential: "MBBS, FCPS (Cardiology) · 16 years",
  },
  {
    name: "Rakibul Hasan",
    role: "Head of Quality & Safety",
    credential: "MPH, healthcare operations",
  },
  {
    name: "Nabila Rahman",
    role: "Patient Experience Lead",
    credential: "Clinical psychology & care coordination",
  },
];

const CLINICAL_STANDARDS = [
  {
    title: "Verified specialists",
    description:
      "Every doctor is reviewed against BMDC registration and medical license documents before going live.",
    icon: ShieldCheck,
  },
  {
    title: "Guaranteed slots",
    description:
      "Appointment slots are unique per doctor, date and time — collisions and double-bookings are rejected by design.",
    icon: Target,
  },
  {
    title: "Transparent pricing",
    description:
      "Consultation fees are published on every profile and confirmed again before payment.",
    icon: HeartHandshake,
  },
  {
    title: "Protected records",
    description:
      "Patient histories and prescriptions are only visible to authorized roles for the relevant appointment.",
    icon: Users,
  },
];

/** About Us page: vision, mission, team, partners and clinical standards. */
export default function AboutPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="About CareSync"
        title="Healthcare access, orchestrated"
        description="CareSync is a telehealth and specialist booking platform built to make verified care predictable — clear schedules, honest prices and documented outcomes."
        align="center"
      />

      {/* Vision & mission */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Eye className="h-5 w-5 text-primary" />
              Our vision
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            A Bangladesh where every patient can reach the right specialist
            within minutes — without guesswork, queues or opaque pricing — and
            where clinicians practice with reliable schedules and complete
            patient context.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Goal className="h-5 w-5 text-primary" />
              Our mission
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Connect patients with verified doctors, private clinics and
            diagnostic centres through guaranteed slots, secure payments and
            AI-assisted triage — while giving specialists the tooling to manage
            schedules, prescriptions and earnings in one place.
          </CardContent>
        </Card>
      </div>

      {/* Advisory team */}
      <section aria-labelledby="team-heading" className="mt-12">
        <div className="mb-6 flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h2
            id="team-heading"
            className="text-xl font-bold tracking-tight sm:text-2xl"
          >
            Healthcare advisory team
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ADVISORY_TEAM.map((member) => (
            <article
              key={member.name}
              className="flex flex-col items-center rounded-xl border bg-card p-6 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40"
            >
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-primary/10 text-lg text-primary">
                  {getInitials(member.name)}
                </AvatarFallback>
              </Avatar>
              <h3 className="mt-3 text-sm font-semibold">{member.name}</h3>
              <p className="mt-0.5 text-xs font-medium text-primary">
                {member.role}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {member.credential}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Partner centres */}
      <section aria-labelledby="partners-heading" className="mt-12">
        <div className="mb-6 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          <h2
            id="partners-heading"
            className="text-xl font-bold tracking-tight sm:text-2xl"
          >
            Partner medical centres
          </h2>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            CareSync partners with multi-speciality hospitals, private clinics
            and diagnostic centres across Dhaka, Chattogram, Sylhet and Khulna.
            Partners agree to CareSync&apos;s verification, hygiene and
            scheduling standards before their specialists can accept bookings.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button asChild variant="outline">
              <Link href="/departments">Explore partner centres</Link>
            </Button>
            <Badge variant="muted">
              <Sparkles className="h-3 w-3" /> Onboarding new partners
            </Badge>
          </div>
        </div>
      </section>

      {/* Clinical standards */}
      <section aria-labelledby="standards-heading" className="mt-12">
        <div className="mb-6 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <h2
            id="standards-heading"
            className="text-xl font-bold tracking-tight sm:text-2xl"
          >
            Core clinical standards
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {CLINICAL_STANDARDS.map((standard) => (
            <div
              key={standard.title}
              className="flex gap-4 rounded-xl border bg-card p-5 shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <standard.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold">{standard.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {standard.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 text-center">
        <Button asChild size="lg">
          <Link href="/register">Create your CareSync account</Link>
        </Button>
      </div>
    </div>
  );
}
