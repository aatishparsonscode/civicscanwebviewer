'use client'
import { use } from 'react'
// @ts-ignore plain-JS component from the directions branch
import PlannerChat from '../../../../components/directions/pages/PlannerChat'

export default function PlanPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  return <PlannerChat token={token} apiBase={process.env.NEXT_PUBLIC_DIRECTIONS_API_BASE || ''} />
}
