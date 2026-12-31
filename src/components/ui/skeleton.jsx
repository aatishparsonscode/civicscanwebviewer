import { cn } from "../../lib/utils"
function Skeleton({ className, ...props }) {
  return <div className={cn("animate-pulse rounded-lg bg-[linear-gradient(180deg,rgba(255,255,255,0.09),rgba(255,255,255,0.04))] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_4px_12px_-6px_rgba(0,0,0,0.6)]", className)} {...props} />
}
export { Skeleton }
