import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const alertVariants = cva("relative w-full rounded-xl border px-4 py-3 backdrop-blur text-sm",
  { variants: { variant: {
      default: "bg-background text-foreground",
      destructive: "border-red-400/30 bg-red-500/[0.09] text-red-200",
      success: "border-emerald-400/30 bg-emerald-500/[0.09] text-emerald-200",
      warning: "border-amber-400/30 bg-amber-500/[0.09] text-amber-200",
  } }, defaultVariants: { variant: "default" } })
const Alert = React.forwardRef(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />))
Alert.displayName = "Alert"
export { Alert, alertVariants }
