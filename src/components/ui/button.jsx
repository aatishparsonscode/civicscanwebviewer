import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  { variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-white hover:shadow-[0_0_0_4px_rgba(255,255,255,0.08)] active:scale-[0.985]",
        secondary: "border border-input bg-white/[0.04] text-foreground hover:border-white/25 hover:bg-white/[0.08]",
        destructive: "border border-red-400/25 bg-red-400/[0.06] text-red-300 hover:border-red-400/45 hover:bg-red-400/10",
        ghost: "text-zinc-300 hover:bg-white/[0.06] hover:text-foreground",
      },
      size: { default: "h-10 px-5", sm: "h-8 px-3.5 text-[13px]", lg: "h-11 px-7" },
    }, defaultVariants: { variant: "default", size: "default" } })
const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
})
Button.displayName = "Button"
export { Button, buttonVariants }
