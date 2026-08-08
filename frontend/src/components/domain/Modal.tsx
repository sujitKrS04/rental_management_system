"use client";

/**
 * Modal — Phase 1 build target.
 *
 * Thin wrapper around <Dialog> that provides:
 *  - Standardised header + footer layout
 *  - Controlled open state
 *  - Confirm / cancel action props
 *  - Optional loading state on confirm button
 *
 * @example
 * <Modal
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   title="Terminate Lease"
 *   description="This action cannot be undone."
 *   onConfirm={handleTerminate}
 *   confirmLabel="Terminate"
 *   confirmVariant="destructive"
 * >
 *   <p>Additional content here.</p>
 * </Modal>
 */

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button, type ButtonProps } from "@/components/ui/button";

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
  confirmVariant?: ButtonProps["variant"];
  isConfirming?: boolean;
  hideFooter?: boolean;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  onConfirm,
  onCancel,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "default",
  isConfirming = false,
  hideFooter = false,
}: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && (
            <DialogDescription>{description}</DialogDescription>
          )}
        </DialogHeader>

        {children}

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
                {isConfirming ? "Working…" : confirmLabel}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
