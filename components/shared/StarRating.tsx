import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating?: number;
  count?: number;
  className?: string;
  size?: number;
}

/** Read-only star rating with optional review count. */
export function StarRating({
  rating = 0,
  count,
  className,
  size = 14,
}: StarRatingProps) {
  const rounded = Math.round(rating * 2) / 2;

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            width={size}
            height={size}
            className={cn(
              star <= Math.floor(rounded)
                ? "fill-amber-400 text-amber-400"
                : star - 0.5 === rounded
                  ? "fill-amber-400/60 text-amber-400"
                  : "text-muted-foreground/40",
            )}
          />
        ))}
      </div>
      <span className="text-xs font-medium">{rating.toFixed(1)}</span>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  );
}
