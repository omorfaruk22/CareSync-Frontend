import type { Metadata } from "next";
import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

import { BrowseDepartments } from "@/components/home/BrowseDepartments";
import { FeaturedDoctors } from "@/components/home/FeaturedDoctors";
import { Hero } from "@/components/home/Hero";
import { HowCareSyncWorks } from "@/components/home/HowCareSyncWorks";
import { Testimonials } from "@/components/home/Testimonials";
import { TrustMetrics } from "@/components/home/TrustMetrics";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "CareSync — Book Verified Specialists & Telehealth Consultations",
  description:
    "Find verified specialists, pick a guaranteed slot, pay securely and consult in person or online. CareSync brings cardiology, neurology, pediatrics, dermatology, orthopedics and general medicine to your fingertips.",
  alternates: { canonical: "/" },
};

/** CareSync marketing homepage. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedDoctors />
      <BrowseDepartments />
      <HowCareSyncWorks />
      <TrustMetrics />
      <Testimonials />

      {/* Closing CTA */}
      <section aria-label="Get started" className="container-page pb-16">
        <div className="grid gap-5 rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-sky-500/10 p-7 sm:p-10 lg:grid-cols-2">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              AI Health Assistant
            </span>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              Not sure which specialist you need?
            </h2>
            <p className="max-w-md text-sm text-muted-foreground sm:text-base">
              Describe your symptoms and let CareSync&apos;s AI suggest the
              right department and available specialists. Guidance only — never
              a replacement for professional medical advice.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild>
                <Link href="/ai-assistant">
                  Ask the assistant
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/find-specialists">Browse all specialists</Link>
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-end">
            <ul className="space-y-3 text-sm">
              {[
                "Verified specialists with published consultation fees",
                "In-person and online slots you can actually book",
                "SSLCommerz / Stripe payments with verified status",
                "Digital prescriptions and downloadable notes",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                    ✓
                  </span>
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
