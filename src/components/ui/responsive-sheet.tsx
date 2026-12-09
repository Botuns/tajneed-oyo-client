"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import { cn } from "@/lib/utils"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"

/*
 * ResponsiveSheet: the container for create / edit flows.
 *
 *  - >= 768px: a right-side sheet (540px) with a sticky header, a scrolling
 *    body and a sticky action bar.
 *  - <  768px: an iOS-style bottom drawer (vaul): rounded top, grab handle,
 *    drag down to dismiss, up to 90dvh tall, scrolling body, sticky action bar
 *    padded for the home indicator.
 *
 *   <ResponsiveSheet open={open} onOpenChange={setOpen} title="Edit officer">
 *     <form id="officer-form" onSubmit={...}>...fields...</form>
 *     <ResponsiveSheetActions>
 *       <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
 *       <Button type="submit" form="officer-form" loading={pending}>Save</Button>
 *     </ResponsiveSheetActions>
 *   </ResponsiveSheet>
 *
 * <ResponsiveSheetActions> renders into the sheet's sticky footer (hence the
 * `form` attribute on the submit button); outside a sheet it renders inline as
 * a normal action row, so the same form component also works on a full page.
 */

interface ResponsiveSheetContextValue {
  footer: HTMLDivElement | null
  isMobile: boolean
}

const ResponsiveSheetContext =
  React.createContext<ResponsiveSheetContextValue | null>(null)

/** Non-null when rendered inside a ResponsiveSheet. */
export function useResponsiveSheet() {
  return React.useContext(ResponsiveSheetContext)
}

// A tap on a snackbar is "outside" the sheet as far as Radix is concerned;
// it must not dismiss the sheet (and lose what was typed).
function keepOpenForToasts(event: Event) {
  const target = event.target as Element | null
  if (target?.closest?.("[data-sonner-toaster]")) event.preventDefault()
}

// Raise toasts above the sheet's action bar while the sheet is open.
function useToastLift(footer: HTMLElement | null, active: boolean) {
  React.useEffect(() => {
    if (!footer || !active) return
    const root = document.documentElement
    const update = () =>
      root.style.setProperty("--toast-lift", `${footer.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(footer)
    return () => {
      observer.disconnect()
      root.style.removeProperty("--toast-lift")
    }
  }, [footer, active])
}

// On desktop, start typing straight away: focus the first field in the body
// rather than the sheet's close button.
function focusFirstField(event: Event) {
  const content = event.target as HTMLElement | null
  const field = content?.querySelector<HTMLElement>(
    "[data-sheet-body] input:not([type=hidden]):not(:disabled), [data-sheet-body] textarea:not(:disabled)"
  )
  if (field) {
    event.preventDefault()
    field.focus()
  }
}

export interface ResponsiveSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  /** Static footer content; most flows use <ResponsiveSheetActions> instead. */
  footer?: React.ReactNode
  className?: string
}

export function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: ResponsiveSheetProps) {
  const isMobileNow = useIsMobile()
  // Pick drawer vs side sheet while closed. Rotating a phone mid-edit must not
  // swap the container (which would remount the form and drop its values).
  const [isMobile, setIsMobile] = React.useState(isMobileNow)
  if (!open && isMobile !== isMobileNow) setIsMobile(isMobileNow)

  const [footerEl, setFooterEl] = React.useState<HTMLDivElement | null>(null)
  useToastLift(footerEl, open)

  const context = React.useMemo(
    () => ({ footer: footerEl, isMobile }),
    [footerEl, isMobile]
  )

  const describedBy = description ? {} : { "aria-describedby": undefined }

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent
          className={className}
          onPointerDownOutside={keepOpenForToasts}
          onInteractOutside={keepOpenForToasts}
          {...describedBy}
        >
          <ResponsiveSheetContext.Provider value={context}>
            <DrawerHeader className="shrink-0 gap-0.5 border-b border-border px-4 pb-3 pt-2 text-left">
              <DrawerTitle className="text-base">{title}</DrawerTitle>
              {description ? (
                <DrawerDescription>{description}</DrawerDescription>
              ) : null}
            </DrawerHeader>
            <div
              data-sheet-body=""
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
            >
              {children}
            </div>
            <div
              ref={setFooterEl}
              className="shrink-0 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 empty:hidden"
            >
              {footer}
            </div>
          </ResponsiveSheetContext.Provider>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(
          "flex w-full flex-col gap-0 p-0 pr-[env(safe-area-inset-right)] sm:max-w-[540px]",
          className
        )}
        onOpenAutoFocus={focusFirstField}
        onPointerDownOutside={keepOpenForToasts}
        onInteractOutside={keepOpenForToasts}
        {...describedBy}
      >
        <ResponsiveSheetContext.Provider value={context}>
          <SheetHeader className="shrink-0 space-y-1 border-b border-border px-6 py-4 pr-14 text-left">
            <SheetTitle className="text-base">{title}</SheetTitle>
            {description ? (
              <SheetDescription>{description}</SheetDescription>
            ) : null}
          </SheetHeader>
          <div
            data-sheet-body=""
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"
          >
            {children}
          </div>
          <div
            ref={setFooterEl}
            className="shrink-0 border-t border-border bg-background px-6 py-3 empty:hidden"
          >
            {footer}
          </div>
        </ResponsiveSheetContext.Provider>
      </SheetContent>
    </Sheet>
  )
}

/**
 * Action row for a form. Inside a ResponsiveSheet it renders into the sticky
 * footer (Cancel / Save side by side, full width on phones); elsewhere it is a
 * plain right-aligned row under the form. Submit buttons need `form={formId}`
 * because the footer is outside the <form> element.
 */
export function ResponsiveSheetActions({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const sheet = useResponsiveSheet()

  if (!sheet) {
    return (
      <div
        className={cn(
          "flex items-center justify-end gap-3 border-t border-border pt-6",
          className
        )}
      >
        {children}
      </div>
    )
  }

  if (!sheet.footer) return null

  return createPortal(
    <div
      className={cn(
        "flex items-center",
        sheet.isMobile
          ? "gap-3 [&>*]:flex-1 [&>*]:!h-11"
          : "justify-end gap-2",
        className
      )}
    >
      {children}
    </div>,
    sheet.footer
  )
}
