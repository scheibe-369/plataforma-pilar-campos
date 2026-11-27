import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { CircleNotchIcon } from "@phosphor-icons/react"
import { Slot } from "radix-ui"
import { cn } from "@/shared/lib/cn"

/*
 * Microinteração padrão: elevação de 1px no hover, compressão (scale .97) no clique.
 * Só transform/opacity/sombra, para manter 60fps. Desligado por prefers-reduced-motion (global.css).
 */
const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap select-none outline-none transition-[transform,box-shadow,background-color,color,border-color,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 active:scale-[0.97] active:translate-y-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-soft hover:bg-primary-hover hover:-translate-y-px hover:shadow-card",
        destructive:
          "bg-destructive text-destructive-foreground shadow-soft hover:bg-destructive/90 hover:-translate-y-px hover:shadow-card",
        outline:
          "border border-input bg-card text-foreground shadow-soft hover:border-sage-500/50 hover:bg-sage-50 hover:-translate-y-px",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-sage-100",
        ghost: "text-foreground/80 hover:bg-sage-100/70 hover:text-foreground",
        link: "h-auto px-0 text-primary underline-offset-4 hover:underline active:scale-100",
        "ghost-danger": "text-danger hover:bg-danger-bg",
      },
      size: {
        default: "h-9 px-4 has-[>svg]:px-3",
        xs: "h-7 gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 px-3 text-[13px] has-[>svg]:px-2.5",
        lg: "h-11 px-6 text-[15px] has-[>svg]:px-5",
        icon: "size-9",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Mostra um indicador de progresso e bloqueia o botão. */
    loading?: boolean
  }

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <CircleNotchIcon className="animate-spin" />}
          {children}
        </>
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
