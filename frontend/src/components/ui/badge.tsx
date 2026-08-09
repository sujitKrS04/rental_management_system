import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Badge — re-themed to RMS design tokens.
 *
 * Designed for status indicators throughout the app.
 * All variants use 2px radius (sm token) — tight, businesslike.
 * Uppercase, small, monospaced tracking for legibility.
 *
 * Variants map to domain statuses:
 *   default     → ink (neutral / info)
 *   active      → emerald (active lease, occupied unit, completed payment)
 *   warning     → violet (pending, draft, reserved)
 *   destructive → crimson (terminated, failed, overdue)
 *   muted       → muted bg (expired, maintenance)
 *   outline     → transparent with ink border
 */
const badgeVariants = cva(
  [
    "inline-flex items-center gap-1.5",
    "rounded-sm",                        // 2px — sm radius token
    "px-2 py-0.5",
    "text-xs font-medium uppercase tracking-wide font-mono",
    "border",
    "transition-all duration-300 ease-in-out motion-reduce:transition-none", // Smooth morphing for status changes
    "select-none whitespace-nowrap",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-ink text-paper border-ink",
        active:
          "bg-emerald/15 text-emerald border-emerald/40 font-semibold",
        warning:
          "bg-violet/15 text-violet-700 border-violet/40 font-semibold dark:text-violet-400",
        destructive:
          "bg-crimson/15 text-crimson border-crimson/40 font-semibold",
        muted:
          "bg-muted text-muted-foreground border-border",
        info:
          "bg-sky-50 text-sky-700 border-sky-300 font-semibold",
        outline:
          "bg-transparent text-foreground border-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
