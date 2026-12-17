import { FlaskConical } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Visible "Demo data" marker. Used whenever a section falls back to sample
 * content because the backend is offline — demo figures are never presented
 * as verified live platform data.
 */
export function DemoNotice({
  className,
  label = "Demo data",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400",
            className,
          )}
        >
          <FlaskConical className="h-3 w-3" />
          {label}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-60">
        Sample content shown while the CareSync backend is offline. Live data
        loads automatically once the API is reachable.
      </TooltipContent>
    </Tooltip>
  );
}
