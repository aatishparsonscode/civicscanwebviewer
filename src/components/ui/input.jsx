import * as React from "react"
import { cn } from "../../lib/utils"
const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input type={type} ref={ref} className={cn(
    "flex h-10 w-full rounded-lg border border-input bg-[linear-gradient(180deg,rgba(0,0,0,0.28),rgba(255,255,255,0.025))] bg-white/[0.03] px-3 py-2 text-sm text-foreground shadow-[inset_0_2px_5px_rgba(0,0,0,0.42),inset_0_-1px_0_rgba(255,255,255,0.045)] transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-zinc-500 hover:border-white/20 focus-visible:border-teal-400/50 focus-visible:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/15 disabled:opacity-50",
    className)} {...props} />))
Input.displayName = "Input"
export { Input }
