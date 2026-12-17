import { DemoNotice } from "@/components/shared/DemoNotice";
import { TRUST_METRICS } from "@/constants/home";

/**
 * Trust metrics banner. All figures are explicitly marked as demo values
 * until real backend statistics become available.
 */
export function TrustMetrics() {
  return (
    <section
      aria-label="Platform trust metrics"
      className="border-y bg-gradient-to-r from-primary/8 via-card to-sky-500/8 py-10"
    >
      <div className="container-page">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Why patients trust CareSync
          </h2>
          <DemoNotice label="Demo figures" />
        </div>

        <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {TRUST_METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border bg-card/80 p-5 text-center shadow-sm backdrop-blur"
              title={metric.hint}
            >
              <dd className="text-2xl font-bold text-primary sm:text-3xl">
                {metric.value}
              </dd>
              <dt className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                {metric.label}
              </dt>
            </div>
          ))}
        </dl>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Figures above are demonstration values and are not verified live
          platform statistics.
        </p>
      </div>
    </section>
  );
}
