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
 *   active      → teal (active lease, occupied unit, completed payment)
 *   warning     → amber (pending, draft, reserved)
 *   destructive → rust (terminated, failed, overdue)
 *   muted       → muted bg (expired, maintenance)
 *   outline     → transparent with ink border
 */
const badgeVariants = cva(
  [
    "inline-flex items-center gap-1.5",
    "rounded-sm",                        // 2px — our sm radius token
    "px-2 py-0.5",
    "text-xs font-medium uppercase tracking-wide",
    "border",
    "transition-colors duration-100",
    "select-none whitespace-nowrap",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-ink text-paper border-ink",
        active:
          "bg-teal/10 text-teal border-teal/30",
        warning:
          "bg-amber/10 text-amber border-amber/30",
        destructive:
          "bg-rust/10 text-rust border-rust/30",
        muted:
          "bg-muted text-muted-foreground border-border",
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
