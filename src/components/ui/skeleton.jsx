import { cn } from "../../lib/utils"
function Skeleton({ className, ...props }) {
  return <div className={cn("animate-pulse rounded-lg bg-white/[0.06]", className)} {...props} />
}
export { Skeleton }
