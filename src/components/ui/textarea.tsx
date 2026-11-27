import * as React from "react"
import { cn } from "@/shared/lib/cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-md border border-input bg-card px-3 py-2 text-sm leading-relaxed shadow-soft transition-[color,box-shadow,border-color] duration-200 outline-none placeholder:text-muted-foreground/80 hover:border-sage-500/50 focus-visible:border-sage-500 focus-visible:ring-[3px] focus-visible:ring-sage-500/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-destructive aria-invalid:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
