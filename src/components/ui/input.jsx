import * as React from "react"
import { cn } from "../../lib/utils"
const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input type={type} ref={ref} className={cn(
    "flex h-10 w-full rounded-lg border border-input bg-white/[0.04] px-3 py-2 text-sm text-foreground transition-all placeholder:text-zinc-500 hover:border-white/20 focus-visible:border-teal-400/50 focus-visible:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/15 disabled:opacity-50",
    className)} {...props} />))
Input.displayName = "Input"
export { Input }
