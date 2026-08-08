'use client';

/**
 * Modal — shared dialog wrapper used across ALL admin CRUD screens.
 *
 * Reused for:
 *   - Create/Edit forms (max-w-2xl, scrollable body)
 *   - Confirm / delete dialogs (max-w-md)
 *
 * Props:
 *  - size: 'sm' (confirmations) | 'md' (default) | 'lg' (forms with many fields)
 *  - onConfirm, confirmLabel, confirmVariant → confirm button
 *  - isConfirming → shows "Saving…" and disables buttons
 *  - hideFooter → use when form has its own submit button
 */

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
} as const;

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: ButtonProps['variant'];
  isConfirming?: boolean;
  hideFooter?: boolean;
  size?: keyof typeof SIZE_MAP;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  onConfirm,
  onCancel,
  confirmLabel = 'Save',
  cancelLabel = 'Cancel',
  confirmVariant = 'default',
  isConfirming = false,
  hideFooter = false,
  size = 'md',
}: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={isConfirming ? undefined : onOpenChange}>
      <DialogContent className={cn(SIZE_MAP[size])}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && (
            <DialogDescription>{description}</DialogDescription>
          )}
        </DialogHeader>

        {/* Scrollable form body */}
        <div className="max-h-[60vh] overflow-y-auto pr-1">{children}</div>

        {!hideFooter && (
          <DialogFooter>
            <Button
              id="modal-cancel-btn"
              variant="outline"
              onClick={onCancel ?? (() => onOpenChange(false))}
              disabled={isConfirming}
            >
              {cancelLabel}
            </Button>
            {onConfirm && (
              <Button
                id="modal-confirm-btn"
                variant={confirmVariant}
                onClick={onConfirm}
                disabled={isConfirming}
              >
                {isConfirming && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                {isConfirming ? 'Saving…' : confirmLabel}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
