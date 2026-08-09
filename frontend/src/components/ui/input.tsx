import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Input — re-themed to RMS design tokens.
 * Border: 1px border token, radius 4px.
 * Focus: emerald ring (--ring).
 * Font: Inter (body/UI) — switch to IBM Plex Mono via className for amount inputs.
 */
const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        // Layout
        "flex h-9 w-full",
        // Visual
        "rounded border border-input bg-background",
        "px-3 py-2",
        // Typography
        "font-sans text-sm text-foreground",
        "placeholder:text-muted-foreground",
        // Focus
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        // States
        "disabled:cursor-not-allowed disabled:opacity-40 disabled:bg-muted",
        "read-only:bg-muted read-only:cursor-default",
        // File inputs
        "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
