import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

/*
 * Polaris-style buttons.
 *
 * - Filled variants carry a bevel (--shadow-btn-* in globals.css, with dark
 *   theme values): a highlight along the inside top edge and a darker inner
 *   edge along the bottom. Pressing flattens it into an inner shadow and nudges
 *   the button down 1px.
 * - Heights come from --btn-h: >=40px touch targets on phones, compact from
 *   `sm` up. An explicit h-* / size-* class at a call site replaces
 *   h-[var(--btn-h)] outright (tailwind-merge), so existing sizes keep working.
 */
const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[8px] font-semibold leading-5",
    "transition-[background-color,box-shadow,color,transform] duration-100 ease-out active:translate-y-px",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        // Primary: brand fill
        default: [
          "bg-primary text-primary-foreground shadow-btn-primary",
          "hover:bg-primary-hover active:shadow-btn-primary-pressed",
          "disabled-idle:bg-muted disabled-idle:text-muted-foreground/70 disabled-idle:shadow-none",
        ],
        destructive: [
          "bg-destructive text-destructive-foreground shadow-btn-primary",
          "hover:bg-destructive-hover active:shadow-btn-primary-pressed",
          "disabled-idle:bg-muted disabled-idle:text-muted-foreground/70 disabled-idle:shadow-none",
        ],
        // Polaris secondary: white (dark: raised grey) fill with a bevel
        outline: [
          "bg-btn text-foreground shadow-btn-secondary",
          "hover:bg-btn-hover active:bg-btn-active active:shadow-btn-secondary-pressed",
          "disabled-idle:bg-muted disabled-idle:text-muted-foreground/70 disabled-idle:shadow-none",
        ],
        secondary: [
          "bg-btn text-foreground shadow-btn-secondary",
          "hover:bg-btn-hover active:bg-btn-active active:shadow-btn-secondary-pressed",
          "disabled-idle:bg-muted disabled-idle:text-muted-foreground/70 disabled-idle:shadow-none",
        ],
        // Polaris tertiary: no fill until hovered
        ghost: [
          "bg-transparent hover:bg-foreground/[0.06] active:bg-foreground/10",
          "disabled-idle:text-muted-foreground/60",
        ],
        link: [
          "text-primary underline-offset-4 hover:underline active:translate-y-0",
          "disabled-idle:text-muted-foreground/60",
        ],
      },
      size: {
        default:
          "h-[var(--btn-h)] px-3 text-sm [--btn-h:2.5rem] sm:text-[13px] sm:[--btn-h:2rem]",
        sm: "h-[var(--btn-h)] px-2.5 text-xs [--btn-h:2.5rem] sm:[--btn-h:1.75rem]",
        lg: "h-[var(--btn-h)] px-4 text-sm [--btn-h:2.75rem] sm:[--btn-h:2.5rem]",
        icon: "size-[var(--btn-h)] [--btn-h:2.5rem] sm:[--btn-h:2rem]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /**
   * Shows a spinner in place of the label (keeping the button's width and
   * colour) and disables the button so a form can't be submitted twice.
   */
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const classes = cn(buttonVariants({ variant, size, className }))

    if (asChild) {
      return (
        <Slot className={classes} ref={ref} {...props}>
          {children}
        </Slot>
      )
    }

    return (
      <button
        className={classes}
        ref={ref}
        disabled={disabled || loading}
        data-loading={loading ? "" : undefined}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <>
            <span className="invisible inline-flex items-center gap-2">
              {children}
            </span>
            <span className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="animate-spin" aria-hidden="true" />
              <span className="sr-only">Loading</span>
            </span>
          </>
        ) : (
          children
        )}
      </button>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
