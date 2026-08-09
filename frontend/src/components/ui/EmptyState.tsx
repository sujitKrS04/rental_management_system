"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { type LucideIcon, Inbox } from "lucide-react";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
    icon?: LucideIcon;
  };
  secondaryAction?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  secondaryAction,
  className = "",
}: EmptyStateProps) {
  const ActionIcon = action?.icon;

  return (
    <div
      className={`relative w-full border-2 border-dashed border-border rounded-sm bg-card/60 p-8 sm:p-12 text-center flex flex-col items-center justify-center transition-all ${className}`}
    >
      {/* Top Claim Ticket Perforated Notch styling */}
      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-background px-3 py-0.5 border border-border text-[10px] font-mono text-text-muted uppercase tracking-widest rounded-sm">
        CLAIM TAG #EMPTY
      </div>

      {/* Icon with ticket stub background */}
      <div className="w-12 h-12 rounded-sm bg-paper border border-border flex items-center justify-center mb-4 text-ink shadow-sm">
        <Icon className="w-6 h-6 stroke-[1.5] text-violet" />
      </div>

      {/* Text content */}
      <h3 className="font-display font-semibold text-lg text-ink mb-1 tracking-tight">
        {title}
      </h3>
      <p className="text-sm text-text-muted max-w-md mb-6 leading-relaxed">
        {description}
      </p>

      {/* Action buttons */}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {action && (
            action.href ? (
              <Button asChild size="sm" className="bg-ink hover:bg-ink/90 text-paper font-medium">
                <Link href={action.href}>
                  {ActionIcon && <ActionIcon className="w-4 h-4 mr-2" />}
                  {action.label}
                </Link>
              </Button>
            ) : (
              <Button
                onClick={action.onClick}
                size="sm"
                className="bg-ink hover:bg-ink/90 text-paper font-medium"
              >
                {ActionIcon && <ActionIcon className="w-4 h-4 mr-2" />}
                {action.label}
              </Button>
            )
          )}

          {secondaryAction && (
            secondaryAction.href ? (
              <Button asChild variant="outline" size="sm" className="border-border text-ink hover:bg-paper">
                <Link href={secondaryAction.href}>
                  {secondaryAction.label}
                </Link>
              </Button>
            ) : (
              <Button
                onClick={secondaryAction.onClick}
                variant="outline"
                size="sm"
                className="border-border text-ink hover:bg-paper"
              >
                {secondaryAction.label}
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
}
