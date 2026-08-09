import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Button — re-themed to RMS design tokens.
 *
 * Variants:
 *   default    → ink bg, paper text (primary action)
 *   secondary  → paper bg, ink text, ink border
 *   destructive→ crimson bg, paper text
 *   outline    → transparent bg, ink border
 *   ghost      → transparent bg, ink text
 *   violet      → violet bg, ink text (highlight / CTA)
 *   emerald       → emerald bg, paper text (confirm / success)
 *
 * Sizes:
 *   sm | default | lg | icon
 *
 * Border radius: 4px (sm token) — NOT rounded-md AI default.
 */
const buttonVariants = cva(
  // Base classes
  [
    "inline-flex items-center justify-center gap-2",
    "font-sans font-medium text-sm",
    "rounded",                // 4px — our DEFAULT radius token
    "border border-transparent",
    "transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
    "disabled:pointer-events-none disabled:opacity-40",
    "cursor-pointer select-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-ink text-paper hover:bg-[#2a2f37] active:bg-[#0e1114] border-ink",
        secondary:
          "bg-paper text-ink hover:bg-[#e0e0da] active:bg-[#d4d4ce] border-border",
        destructive:
          "bg-crimson text-paper hover:bg-[#a83831] active:bg-[#8c2b25] border-crimson",
        outline:
          "bg-transparent text-ink border-border hover:bg-secondary active:bg-muted",
        ghost:
          "bg-transparent text-ink border-transparent hover:bg-secondary active:bg-muted",
        violet:
          "bg-violet text-ink hover:bg-[#d08e2d] active:bg-[#b87c22] border-violet",
        emerald:
          "bg-emerald text-paper hover:bg-[#18594f] active:bg-[#124840] border-emerald",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-7 px-3 text-xs",
        lg: "h-11 px-6 text-base",
        icon: "h-9 w-9 p-0",
        "icon-sm": "h-7 w-7 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
