import type { ComponentProps, ReactNode } from "react"
import { Check, Copy, LoaderCircle, Mail, Plus, RotateCcw, Search, Sparkles, type LucideIcon } from "lucide-react"
import { cn } from "cn"

import { Button as ButtonPrimitive } from "@/components/ui/button"

const ICONS = {
  copy: Copy,
  check: Check,
  reset: RotateCcw,
  spark: Sparkles,
  plus: Plus,
  search: Search,
  mail: Mail,
} satisfies Record<string, LucideIcon>

export type ButtonIcon = keyof typeof ICONS

export interface ButtonProps extends Omit<ComponentProps<"button">, "children"> {
  /** `primary` is the one volt action per view: "Copy command". */
  variant?: "primary" | "secondary" | "ghost" | "danger"
  /** `lg` 48px (Copy command), `md` 40px, `sm` 32px (toolbars). */
  size?: "sm" | "md" | "lg"
  icon?: ButtonIcon
  /** Dims the button and ignores clicks. Uses aria-disabled, not the disabled attribute, so the button stays
   *  focusable: keyboard users don't lose focus when it turns off, and can still reach it and its description. */
  disabled?: boolean
  /** Swaps the icon for a spinner and disables the button. Keep the label as the in-progress verb ("Checking"). */
  loading?: boolean
  block?: boolean
  children: ReactNode
}

/** Chamfered button. Labels are typed in sentence case and start with a verb; CSS sets them uppercase. */
export function Button({
  variant = "secondary",
  size = "md",
  icon,
  loading = false,
  block = false,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const Icon = loading ? LoaderCircle : icon ? ICONS[icon] : null
  const off = disabled || loading
  return (
    <ButtonPrimitive
      variant={variant}
      size={size}
      aria-disabled={off || undefined}
      aria-busy={loading || undefined}
      className={cn(block && "flex w-full", className)}
      {...props}
      onClick={(e) => {
        // Also stops a submit button from submitting its form.
        if (off) return e.preventDefault()
        onClick?.(e)
      }}
    >
      {Icon ? (
        <Icon aria-hidden="true" strokeWidth={1.75} strokeLinecap="square" className={cn(loading && "animate-spin")} />
      ) : null}
      <span>{children}</span>
    </ButtonPrimitive>
  )
}
