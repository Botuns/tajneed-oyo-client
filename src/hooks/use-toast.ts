"use client"

import * as React from "react"
import { toast as sonnerToast } from "sonner"

import { Snackbar } from "@/components/ui/sonner"

/*
 * Snackbar toasts. Keeps the shadcn `toast({ title, description, variant })`
 * call signature the app already uses, but renders through sonner (see the
 * <Toaster /> in src/components/ui/sonner.tsx).
 *
 *   toast({ title: "Officer updated" })
 *   toast({ title: "Couldn't save", description: err.message, variant: "destructive" })
 */

export type ToastVariant = "default" | "destructive"

export interface ToastOptions {
  title?: React.ReactNode
  description?: React.ReactNode
  /** "destructive" shows the red error snackbar and stays up longer. */
  variant?: ToastVariant
  /** Optional text button, e.g. { label: "Undo", onClick }. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds; defaults to 4s, or 7s for errors so they can be read. */
  duration?: number
}

const DEFAULT_DURATION: Record<ToastVariant, number> = {
  default: 4000,
  destructive: 7000,
}

function show(options: ToastOptions, id?: string | number) {
  const variant = options.variant ?? "default"
  return sonnerToast.custom(
    (toastId) =>
      React.createElement(Snackbar, {
        id: toastId,
        title: options.title,
        description: options.description,
        variant,
        action: options.action,
      }),
    {
      // Only pass `id` when updating: sonner spreads these options over the id
      // it generated, so an explicit `id: undefined` would detach the toast
      // from the id its dismiss button uses.
      ...(id === undefined ? {} : { id }),
      duration: options.duration ?? DEFAULT_DURATION[variant],
    }
  )
}

function toast(options: ToastOptions) {
  const id = show(options)
  return {
    id: String(id),
    dismiss: () => sonnerToast.dismiss(id),
    update: (next: ToastOptions) => show(next, id),
  }
}

function dismiss(toastId?: string | number) {
  sonnerToast.dismiss(toastId)
}

function useToast() {
  return { toast, dismiss }
}

export { useToast, toast }
