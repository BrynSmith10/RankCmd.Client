import type { ComponentProps, ReactNode } from "react"
import { Check, Copy, LoaderCircle, Plus, RotateCcw, Search, Sparkles, type LucideIcon } from "lucide-react"
import { cn } from "cn"

import { Button as ButtonPrimitive } from "@/components/ui/button"

const ICONS = {
  copy: Copy,
  check: Check,
  reset: RotateCcw,
  spark: Sparkles,
  plus: Plus,
  search: Search,
} satisfies Record<string, LucideIcon>

export type ButtonIcon = keyof typeof ICONS

export interface ButtonProps extends Omit<ComponentProps<"button">, "children"> {
  /** `primary` is the one volt action per view: "Copy command". */
  variant?: "primary" | "secondary" | "ghost" | "danger"
  /** `lg` 48px (Copy command), `md` 40px, `sm` 32px (toolbars). */
  size?: "sm" | "md" | "lg"
  icon?: ButtonIcon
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
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const Icon = loading ? LoaderCircle : icon ? ICONS[icon] : null
  return (
    <ButtonPrimitive
      variant={variant}
      size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(block && "flex w-full", className)}
      {...props}
    >
      {Icon ? (
        <Icon aria-hidden="true" strokeWidth={1.75} strokeLinecap="square" className={cn(loading && "animate-spin")} />
      ) : null}
      <span>{children}</span>
    </ButtonPrimitive>
  )
}
