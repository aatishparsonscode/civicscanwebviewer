import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority"
import { cn } from "../../lib/utils"
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[transform,box-shadow,filter,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090b] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  { variants: {
      variant: {
        default: "bg-[linear-gradient(180deg,#ffffff,#e8eaee_55%,#d4d8df)] text-primary-foreground shadow-[inset_0_1px_0_#fff,inset_0_-1px_0_rgba(10,11,13,0.18),0_1px_2px_rgba(0,0,0,0.5),0_8px_20px_-8px_rgba(0,0,0,0.7)] hover:-translate-y-px hover:brightness-[1.04] hover:shadow-[inset_0_1px_0_#fff,inset_0_-1px_0_rgba(10,11,13,0.16),0_2px_4px_rgba(0,0,0,0.45),0_14px_30px_-10px_rgba(0,0,0,0.75),0_0_0_4px_rgba(255,255,255,0.06)] active:translate-y-[0.5px] active:scale-[0.99] active:brightness-[0.97] active:shadow-[inset_0_2px_6px_rgba(10,11,13,0.22),0_1px_2px_rgba(0,0,0,0.4)] motion-reduce:transform-none",
        secondary: "border border-input bg-[linear-gradient(180deg,rgba(255,255,255,0.09),rgba(255,255,255,0.035))] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_1px_2px_rgba(0,0,0,0.4),0_6px_16px_-8px_rgba(0,0,0,0.6)] hover:-translate-y-px hover:border-white/25 hover:bg-[linear-gradient(180deg,rgba(255,255,255,0.13),rgba(255,255,255,0.05))] active:translate-y-[0.5px] active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)] motion-reduce:transform-none",
        destructive: "border border-red-400/25 bg-[linear-gradient(180deg,rgba(248,113,113,0.14),rgba(248,113,113,0.05))] text-red-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_16px_-8px_rgba(0,0,0,0.6)] hover:-translate-y-px hover:border-red-400/45 active:translate-y-[0.5px] active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)] motion-reduce:transform-none",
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
