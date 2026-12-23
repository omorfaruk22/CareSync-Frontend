"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEPARTMENTS } from "@/constants/departments";
import { cn } from "@/lib/utils";

const TRUST_CHIPS = [
  { icon: BadgeCheck, label: "Verified specialists" },
  { icon: ShieldCheck, label: "Secure SSLCommerz payments" },
  { icon: Sparkles, label: "AI-assisted triage" },
] as const;

/** Animated hero banner with specialty/city search. */
export function Hero() {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [department, setDepartment] = useState("all");
  const [location, setLocation] = useState("");

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (term.trim()) params.set("search", term.trim());
    if (department && department !== "all") params.set("department", department);
    if (location.trim()) params.set("location", location.trim());
    const qs = params.toString();
    router.push(qs ? `/find-specialists?${qs}` : "/find-specialists");
  };

  return (
    <section className="care-gradient relative overflow-hidden border-b">
      {/* Decorative pulse rings */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-20 -left-16 h-60 w-60 rounded-full bg-sky-400/10 blur-3xl"
      />

      <div className="container-page relative grid items-center gap-10 py-14 sm:py-18 lg:grid-cols-2 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="max-w-xl"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card/80 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            Next-generation telehealth
          </span>

          <h1 className="mt-4 text-3xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Find the right specialist.{" "}
            <span className="text-primary">Book in minutes.</span>
          </h1>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            CareSync connects you with verified doctors across cardiology,
            neurology, pediatrics and more — guaranteed slots, transparent fees
            and secure online or in-person consultations.
          </p>

          {/* Search bar */}
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Find a specialist"
            className="mt-7 rounded-xl border bg-card p-2 shadow-lg sm:rounded-full"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  type="search"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Doctor or condition (e.g. cardiologist)"
                  aria-label="Search specialists"
                  className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>

              <div className="hidden h-8 w-px bg-border sm:block" />

              <div className="flex flex-1 items-center gap-2 px-3">
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  type="search"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="City (e.g. Dhaka)"
                  aria-label="Search by city"
                  className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>

              <div className="hidden h-8 w-px bg-border sm:block" />

              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger
                  className="h-10 w-full border-0 bg-transparent shadow-none sm:w-52"
                  aria-label="Choose a department"
                >
                  <SelectValue placeholder="All specialties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All specialties</SelectItem>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept.slug} value={dept.slug}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button type="submit" size="lg" className="h-11 w-full sm:w-auto">
                Search
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {TRUST_CHIPS.map((chip) => (
              <span key={chip.label} className="inline-flex items-center gap-1.5">
                <chip.icon className="h-4 w-4 text-primary" />
                {chip.label}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          className="relative mx-auto hidden w-full max-w-lg lg:block"
        >
          <div className="relative aspect-4/3 overflow-hidden rounded-3xl border bg-card shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element -- local optimized asset */}
            <img
              src="/images/hero-consult.jpg"
              alt="Doctor consulting a patient over a video call"
              className="h-full w-full object-cover"
              width={1200}
              height={900}
            />
          </div>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-5 -left-6 w-64 rounded-xl border bg-card p-4 shadow-xl"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12 text-primary">
                <CalendarClock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Next available today</p>
                <p className="text-xs text-muted-foreground">
                  5:30 PM · Online consultation
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t pt-2.5">
              <span className="text-xs text-muted-foreground">
                Slot preview
              </span>
              <DemoNotice label="Demo" />
            </div>
          </motion.div>

          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            className={cn(
              "absolute -top-4 -right-4 rounded-xl border bg-card px-4 py-3 shadow-xl",
            )}
          >
            <p className="text-lg font-bold text-primary">10,000+</p>
            <p className="text-xs text-muted-foreground">Consultations</p>
            <p className="mt-1">
              <DemoNotice label="Demo figure" />
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
