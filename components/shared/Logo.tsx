import { cn } from "@/lib/utils";

/**
 * CareSync brand mark — a modern healthcare tile with an ECG pulse line.
 * Original artwork for this project.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("h-9 w-9", className)}
      role="img"
      aria-label="CareSync logo"
    >
      <defs>
        <linearGradient id="caresync-mark-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="55%" stopColor="#0ea5b7" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11"
        fill="url(#caresync-mark-gradient)"
      />
      <path
        d="M6.5 21.8h5.6l2.5-6.6c.3-.8 1.4-.8 1.7 0l4.4 13c.3.9 1.6.8 1.8-.1l2.6-8.4 1.5 2.1h5.9"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32.4" cy="21.8" r="1.7" fill="#ffffff" />
    </svg>
  );
}

interface LogoProps {
  withText?: boolean;
  className?: string;
  textClassName?: string;
  markClassName?: string;
}

/** Full CareSync logo: brand mark + wordmark. */
export function Logo({
  withText = true,
  className,
  textClassName,
  markClassName,
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={cn("h-9 w-9", markClassName)} />
      {withText ? (
        <span
          className={cn(
            "text-xl leading-none font-bold tracking-tight",
            textClassName,
          )}
        >
          Care<span className="text-primary">Sync</span>
        </span>
      ) : (
        <span className="sr-only">CareSync</span>
      )}
    </span>
  );
}
