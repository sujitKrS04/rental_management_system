"use client";

/**
 * FormField — Phase 1 build target.
 *
 * Composed component providing a labelled, accessible form field wrapper with:
 *  - Label (using @radix-ui/react-label)
 *  - Input / children
 *  - Error message (below input, crimson/destructive colour)
 *  - Helper text (below input, muted colour)
 *  - Required indicator
 *
 * Compatible with react-hook-form in Phase 1.
 *
 * @example
 * <FormField
 *   label="Rent Amount"
 *   error={errors.rentAmount?.message}
 *   required
 * >
 *   <Input type="number" className="font-mono" {...register("rentAmount")} />
 * </FormField>
 */

import React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <LabelPrimitive.Root
        htmlFor={htmlFor}
        className={cn(
          "text-sm font-medium text-foreground leading-none",
          error && "text-destructive",
        )}
      >
        {label}
        {required && (
          <span className="ml-0.5 text-crimson" aria-hidden="true">
            *
          </span>
        )}
      </LabelPrimitive.Root>

      {children}

      {error && (
        <p
          role="alert"
          className="text-xs text-destructive font-medium"
        >
          {error}
        </p>
      )}

      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
