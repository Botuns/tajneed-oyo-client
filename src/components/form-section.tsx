"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { useResponsiveSheet } from "@/components/ui/responsive-sheet";

interface FormSectionProps {
  title: string;
  description?: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * A titled group of form fields. On a full page it is a bordered card; inside
 * a ResponsiveSheet it is a flat section separated by a rule, so the sheet
 * doesn't become a stack of nested cards.
 */
export function FormSection({
  title,
  description,
  icon,
  children,
  className,
}: FormSectionProps) {
  const inSheet = !!useResponsiveSheet();

  if (inSheet) {
    return (
      <section
        className={cn(
          "border-t border-border pt-5 first:border-t-0 first:pt-0",
          className,
        )}
      >
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
        {children}
      </section>
    );
  }

  return (
    <div className={cn("min-w-0 rounded-xl border border-border bg-card", className)}>
      <div className="flex items-center gap-3 border-b border-border p-4 sm:p-5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

/** Placeholder while a record loads into an edit form. */
export function FormSkeleton({ sections = 3 }: { sections?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      {Array.from({ length: sections }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="h-9 animate-pulse rounded-md bg-muted" />
          <div className="h-9 animate-pulse rounded-md bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * For a date-picker trigger (Button variant="ghost"): looks like the form's
 * inputs rather than like a Polaris button.
 */
export const PICKER_TRIGGER_CLASS =
  "h-9 w-full justify-start rounded-md border border-input bg-muted px-3 text-left text-base font-normal hover:bg-muted active:translate-y-0 active:bg-muted md:text-sm";
