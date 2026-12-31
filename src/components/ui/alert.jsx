import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const alertVariants = cva("relative w-full rounded-lg border px-4 py-3 text-sm",
  { variants: { variant: {
      default: "bg-background text-foreground",
      destructive: "border-red-200 bg-red-50 text-red-800",
      success: "border-emerald-200 bg-emerald-50 text-emerald-800",
      warning: "border-amber-200 bg-amber-50 text-amber-900",
  } }, defaultVariants: { variant: "default" } })
const Alert = React.forwardRef(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />))
Alert.displayName = "Alert"
export { Alert, alertVariants }
