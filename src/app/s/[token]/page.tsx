'use client'
import { use } from 'react'
// @ts-ignore plain-JS component from the directions branch
import SurveyAdmin from '../../../components/directions/pages/SurveyAdmin'

export default function SurveyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  return <SurveyAdmin token={token} apiBase={process.env.NEXT_PUBLIC_DIRECTIONS_API_BASE || ''} />
}
