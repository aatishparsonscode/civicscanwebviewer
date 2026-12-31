import React from 'react'
import { createRoot } from 'react-dom/client'
import SurveyAdmin from '../src/components/directions/pages/SurveyAdmin'
import PlannerChat from '../src/components/directions/pages/PlannerChat'
// Static shell deployed additively at /survey/ on the existing CloudFront
// distribution (the Next.js site has no server host yet). Token from ?t=
// (or preview prefill params); apiBase from ?api= or same-origin.
// Canonical routes remain /s/[token] and /s/[token]/plan in the Next app.
const q = new URLSearchParams(window.location.search)
const token = q.get('t') || 'preview'
const apiBase = q.get('api') || ''
const keep = new URLSearchParams(q); keep.delete('plan')
const planQ = new URLSearchParams(q); planQ.set('plan', '1')
createRoot(document.getElementById('root')).render(
  q.get('plan') === '1'
    ? <PlannerChat token={token} apiBase={apiBase} backHref={'?' + keep.toString()} />
    : <SurveyAdmin token={token} apiBase={apiBase} planHref={'?' + planQ.toString()} />)
