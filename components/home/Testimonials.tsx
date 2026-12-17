"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { StarRating } from "@/components/shared/StarRating";
import { Button } from "@/components/ui/button";
import { TESTIMONIALS } from "@/constants/home";
import { cn, getInitials } from "@/lib/utils";

/** Auto-advancing patient testimonial slider with manual controls. */
export function Testimonials() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = TESTIMONIALS.length;
  const next = useCallback(
    () => setIndex((current) => (current + 1) % total),
    [total],
  );
  const prev = useCallback(
    () => setIndex((current) => (current - 1 + total) % total),
    [total],
  );

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [next, paused]);

  const active = TESTIMONIALS[index];

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="container-page py-14 sm:py-18"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-8 space-y-2 text-center">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">
          Patient feedback
        </p>
        <h2
          id="testimonials-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          What our patients say
        </h2>
        <p className="mx-auto max-w-2xl text-sm text-muted-foreground sm:text-base">
          Sample stories from people who booked consultations through CareSync.
        </p>
      </div>

      <div className="mx-auto max-w-3xl">
        <div className="relative min-h-56 rounded-2xl border bg-card p-7 shadow-sm sm:min-h-48 sm:p-9">
          <Quote
            aria-hidden="true"
            className="absolute top-5 right-6 h-10 w-10 text-primary/15"
          />

          <AnimatePresence mode="wait">
            <motion.figure
              key={active.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
            >
              <StarRating rating={active.rating} />
              <blockquote className="mt-3 text-base leading-relaxed text-foreground sm:text-lg">
                “{active.comment}”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary">
                  {getInitials(active.name)}
                </span>
                <span>
                  <span className="block text-sm font-semibold">
                    {active.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {active.role}
                  </span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={prev}
            aria-label="Previous testimonial"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Testimonials">
            {TESTIMONIALS.map((item, dot) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={dot === index}
                aria-label={`Testimonial ${dot + 1}`}
                onClick={() => setIndex(dot)}
                className={cn(
                  "h-2.5 cursor-pointer rounded-full transition-all",
                  dot === index ? "w-7 bg-primary" : "w-2.5 bg-muted-foreground/30 hover:bg-muted-foreground/50",
                )}
              />
            ))}
          </div>

          <Button
            variant="outline"
            size="icon-sm"
            onClick={next}
            aria-label="Next testimonial"
          >
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
