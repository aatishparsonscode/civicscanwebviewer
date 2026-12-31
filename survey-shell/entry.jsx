import React from 'react'
import { createRoot } from 'react-dom/client'
import SurveyAdmin from '../src/components/directions/pages/SurveyAdmin'
import PlannerChat from '../src/components/directions/pages/PlannerChat'
// Static shell deployed additively at /survey/ on the existing CloudFront
// distribution (the Next.js site has no server host yet). Token from ?t=
// (or preview prefill params); apiBase from ?api= or same-origin.
// Canonical routes remain /s/[token] and /s/[token]/plan in the Next app.
const q = new URLSearchParams(window.location.search)
// Client error capture: console + beacon to API /client-log (lands in
// CloudWatch). Page kind only — token/query are never sent.
function reportClientError(message, status) {
  console.error('[civicscan] client error', message)
  try {
    const api = q.get('api') || 'https://cxhvveqtmu6m5tsidmni6xe7iq0cjsaa.lambda-url.us-west-2.on.aws'
    const payload = JSON.stringify({ source: 'survey-shell',
      page: q.get('plan') === '1' ? 'plan' : 'survey',
      message: String(message || '').slice(0, 500), status: status || null })
    if (navigator.sendBeacon) navigator.sendBeacon(api + '/client-log', payload)
    else fetch(api + '/client-log', { method: 'POST', body: payload, keepalive: true }).catch(() => {})
  } catch { /* never break the page for logging */ }
}
window.addEventListener('error', (e) => reportClientError(e.message))
window.addEventListener('unhandledrejection', (e) =>
  reportClientError((e.reason && e.reason.message) || String(e.reason)))
const token = q.get('t') || 'preview'
const apiBase = q.get('api') || 'https://cxhvveqtmu6m5tsidmni6xe7iq0cjsaa.lambda-url.us-west-2.on.aws'
const keep = new URLSearchParams(q); keep.delete('plan')
const planQ = new URLSearchParams(q); planQ.set('plan', '1')
createRoot(document.getElementById('root')).render(
  q.get('plan') === '1'
    ? <PlannerChat token={token} apiBase={apiBase} backHref={'?' + keep.toString()} />
    : <SurveyAdmin token={token} apiBase={apiBase} planHref={'?' + planQ.toString()} />)
