import * as React from "react"
import { cn } from "../../lib/utils"
const Table = React.forwardRef(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-auto"><table ref={ref} className={cn("w-full caption-bottom text-sm", className)} {...props} /></div>))
Table.displayName = "Table"
const TableHeader = React.forwardRef(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />))
TableHeader.displayName = "TableHeader"
const TableBody = React.forwardRef(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />))
TableBody.displayName = "TableBody"
const TableRow = React.forwardRef(({ className, ...props }, ref) => (
  <tr ref={ref} className={cn("border-b border-white/[0.06] transition-[background-color,box-shadow] duration-150 hover:bg-[linear-gradient(90deg,rgba(45,212,191,0.05),rgba(255,255,255,0.025)_40%,rgba(255,255,255,0.01))] hover:shadow-[inset_2px_0_0_rgba(45,212,191,0.45)]", className)} {...props} />))
TableRow.displayName = "TableRow"
const TableHead = React.forwardRef(({ className, ...props }, ref) => (
  <th ref={ref} className={cn("h-10 px-3 text-left align-middle text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500", className)} {...props} />))
TableHead.displayName = "TableHead"
const TableCell = React.forwardRef(({ className, ...props }, ref) => (
  <td ref={ref} className={cn("px-3 py-3.5 align-top", className)} {...props} />))
TableCell.displayName = "TableCell"
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }
