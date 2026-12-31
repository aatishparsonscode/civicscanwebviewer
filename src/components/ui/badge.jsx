import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_-2px_rgba(0,0,0,0.55)] transition-colors",
  { variants: { variant: {
      default: "border-teal-400/25 bg-[linear-gradient(180deg,rgba(45,212,191,0.18),rgba(45,212,191,0.07))] text-teal-200",
      success: "border-emerald-400/25 bg-[linear-gradient(180deg,rgba(52,211,153,0.18),rgba(52,211,153,0.07))] text-emerald-300",
      warning: "border-amber-400/25 bg-[linear-gradient(180deg,rgba(251,191,36,0.18),rgba(251,191,36,0.07))] text-amber-300",
      destructive: "border-red-400/25 bg-[linear-gradient(180deg,rgba(248,113,113,0.18),rgba(248,113,113,0.07))] text-red-300",
      outline: "text-foreground",
  } }, defaultVariants: { variant: "default" } })
function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
export { Badge, badgeVariants }
