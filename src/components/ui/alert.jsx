import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const alertVariants = cva("relative w-full rounded-xl border px-4 py-3 backdrop-blur text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_6px_16px_-8px_rgba(0,0,0,0.6)]",
  { variants: { variant: {
      default: "bg-background text-foreground",
      destructive: "border-red-400/30 bg-[linear-gradient(180deg,rgba(239,68,68,0.14),rgba(239,68,68,0.06))] text-red-200",
      success: "border-emerald-400/30 bg-[linear-gradient(180deg,rgba(16,185,129,0.14),rgba(16,185,129,0.06))] text-emerald-200",
      warning: "border-amber-400/30 bg-[linear-gradient(180deg,rgba(245,158,11,0.14),rgba(245,158,11,0.06))] text-amber-200",
  } }, defaultVariants: { variant: "default" } })
const Alert = React.forwardRef(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />))
Alert.displayName = "Alert"
export { Alert, alertVariants }
