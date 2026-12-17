"use client";

import { motion } from "framer-motion";
import {
  CalendarClock,
  CreditCard,
  Search,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

import { WORKFLOW_STEPS } from "@/constants/home";

const STEP_ICONS: Record<string, LucideIcon> = {
  search: Search,
  calendar: CalendarClock,
  payment: CreditCard,
  stethoscope: Stethoscope,
};

/** Four-step CareSync workflow (Find → Slot → Payment → Consultation). */
export function HowCareSyncWorks() {
  return (
    <section
      aria-labelledby="workflow-heading"
      className="container-page py-14 sm:py-18"
    >
      <div className="mb-10 space-y-2 text-center">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">
          How CareSync works
        </p>
        <h2
          id="workflow-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          From search to stethoscope in four steps
        </h2>
        <p className="mx-auto max-w-2xl text-sm text-muted-foreground sm:text-base">
          A transparent booking journey with guaranteed slots and instant
          payment verification.
        </p>
      </div>

      <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Connecting line (desktop) */}
        <div
          aria-hidden="true"
          className="absolute top-8 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-primary/10 via-primary/40 to-primary/10 lg:block"
        />

        {WORKFLOW_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[step.icon] ?? Search;
          return (
            <motion.li
              key={step.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: index * 0.1 }}
              className="relative flex flex-col items-center rounded-xl border bg-card p-6 text-center shadow-sm"
            >
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground shadow">
                Step {step.step}
              </span>
              <span className="mt-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {step.description}
              </p>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
