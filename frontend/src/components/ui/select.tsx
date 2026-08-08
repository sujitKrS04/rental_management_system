import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Select — styled native <select> matching RMS design tokens.
 * Matches Input.tsx dimensions and border/focus styling.
 * Use inside <FormField> as a drop-in for <Input>.
 */
const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div className="relative">
      <select
        className={cn(
          'flex h-9 w-full appearance-none',
          'rounded border border-input bg-background',
          'px-3 py-2 pr-8',
          'font-sans text-sm text-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
          'disabled:cursor-not-allowed disabled:opacity-40',
          '[&_option]:text-foreground [&_option]:bg-background',
          className,
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
      {/* Chevron icon */}
      <svg
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
});
Select.displayName = 'Select';

export { Select };
