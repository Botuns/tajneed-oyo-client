"use client";

import * as React from "react";
import { Toaster as Sonner, toast as sonnerToast } from "sonner";
import { CircleAlert, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTheme } from "@/components/theme-provider";

export interface SnackbarProps {
  id: string | number;
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: "default" | "destructive";
  action?: { label: string; onClick: () => void };
}

/**
 * Polaris-style snackbar: dark "ink" surface, white text, dismiss button on the
 * right. The destructive variant is the red error toast.
 */
export function Snackbar({
  id,
  title,
  description,
  variant = "default",
  action,
}: SnackbarProps) {
  const isError = variant === "destructive";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl py-3 pl-4 pr-2 text-[13px] leading-5",
        "shadow-[0_12px_28px_-6px_rgb(0_0_0/0.3),0_2px_6px_0_rgb(0_0_0/0.15)] dark:ring-1 dark:ring-inset dark:ring-white/10",
        isError
          ? "bg-toast-error text-white"
          : "bg-toast text-toast-foreground"
      )}
    >
      {isError && <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
      <div className="min-w-0 flex-1 py-px">
        {title && <p className="font-semibold">{title}</p>}
        {description && (
          <p className={cn(title && "mt-0.5", "opacity-85")}>{description}</p>
        )}
      </div>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.onClick();
            sonnerToast.dismiss(id);
          }}
          className="-my-1 shrink-0 rounded-md px-2 py-1.5 font-semibold underline-offset-2 hover:bg-white/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          {action.label}
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => sonnerToast.dismiss(id)}
        className="-my-1.5 flex size-8 shrink-0 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * App-wide snackbar host. Bottom-centre and one at a time on phones,
 * bottom-right (up to three stacked) on desktop. Offsets respect the safe-area
 * insets, and --toast-lift (set by ResponsiveSheet while it is open) keeps a
 * toast from sitting on top of a sheet's Save / Cancel bar.
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  const isMobile = useIsMobile();

  return (
    <Sonner
      theme={resolvedTheme}
      position={isMobile ? "bottom-center" : "bottom-right"}
      visibleToasts={isMobile ? 1 : 3}
      gap={8}
      style={{ "--width": "380px" } as React.CSSProperties}
      // --toast-lift is the open sheet's action-bar height (which already
      // includes the home-indicator padding), so take whichever is higher.
      offset={{
        top: 24,
        right: "calc(24px + env(safe-area-inset-right, 0px))",
        bottom:
          "max(24px + env(safe-area-inset-bottom, 0px), var(--toast-lift, 0px) + 12px)",
        left: "calc(24px + env(safe-area-inset-left, 0px))",
      }}
      mobileOffset={{
        top: 12,
        right: 12,
        bottom:
          "max(12px + env(safe-area-inset-bottom, 0px), var(--toast-lift, 0px) + 8px)",
        left: 12,
      }}
      toastOptions={{ unstyled: true, className: "w-[var(--width)]" }}
    />
  );
}
