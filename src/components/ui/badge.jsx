import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  { variants: { variant: {
      default: "border-teal-400/25 bg-teal-400/10 text-teal-200",
      success: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
      warning: "border-amber-400/25 bg-amber-400/10 text-amber-300",
      destructive: "border-red-400/25 bg-red-400/10 text-red-300",
      outline: "text-foreground",
  } }, defaultVariants: { variant: "default" } })
function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
export { Badge, badgeVariants }
