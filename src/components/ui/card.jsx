import * as React from "react"
import { cn } from "../../lib/utils"
const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("rounded-2xl border border-border bg-card text-card-foreground bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.008)_38%,rgba(0,0,0,0.14))] shadow-[inset_0_1px_0_rgba(255,255,255,0.055),inset_0_-1px_0_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.45),0_10px_24px_-12px_rgba(0,0,0,0.65),0_28px_56px_-28px_rgba(0,0,0,0.75)]", className)} {...props} />))
Card.displayName = "Card"
const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6 pb-3", className)} {...props} />))
CardHeader.displayName = "CardHeader"
const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("text-base font-semibold tracking-tight", className)} {...props} />))
CardTitle.displayName = "CardTitle"
const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />))
CardContent.displayName = "CardContent"
export { Card, CardHeader, CardTitle, CardContent }
