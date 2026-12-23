"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";
import { toggleSavedId, useSavedIds } from "@/lib/wishlist";

/**
 * Save / unsave a specialist. Requires a signed-in session (wishing is a
 * patient action); saves persist on this device until the backend ships
 * its wishlist endpoints (documented in the README).
 */
export function SaveSpecialistButton({
  doctorId,
  doctorName,
  size = "sm",
  variant = "outline",
  className,
}: {
  doctorId: string;
  doctorName: string;
  size?: "sm" | "default";
  variant?: "outline" | "ghost" | "secondary";
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const saved = useSavedIds();
  const isSaved = saved.includes(doctorId);

  function handleToggle() {
    if (isLoading) return;
    if (!user) {
      toast.info("Sign in to save specialists.");
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    toggleSavedId(doctorId);
    toast.success(
      isSaved
        ? `${doctorName} removed from your saved specialists.`
        : `${doctorName} saved on this device.`,
    );
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      aria-pressed={isSaved}
      aria-label={
        isSaved
          ? `Remove ${doctorName} from saved specialists`
          : `Save ${doctorName} to your saved specialists`
      }
      title="Saved on this device until server sync arrives"
      onClick={handleToggle}
      className={cn(className)}
    >
      <Heart
        className={cn("h-4 w-4", isSaved && "fill-current text-rose-500")}
      />
      {isSaved ? "Saved" : "Save"}
    </Button>
  );
}
