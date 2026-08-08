import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Textarea — styled to match RMS Input design tokens.
 * Use inside <FormField> for multi-line content (header/footer templates, notes).
 */
const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[80px] w-full',
        'rounded border border-input bg-background',
        'px-3 py-2',
        'font-sans text-sm text-foreground',
        'placeholder:text-muted-foreground',
        'resize-y',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        'disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea };
