import React, { useMemo, useRef, useState } from 'react'
import {
  createDirectionsApi,
  formatCitedRows,
  formatKnobsChanged, normalizePlan,
  formatMoney,
  isExpiredError,
  planEmptyKind,
  tokenFromLocation,
} from '../lib/directionsApi'
import {
  BudgetTooSmallState,
  EmptyState,
  ErrorState,
  ExpiredLinkState,
  LoadingState,
  NoDefectsState,
  NoSurveyState,
} from '../lib/emptyStates'
import { PlanRows, PlanTotals, useSurvey } from '../lib/shared'
import '../directions.css'

// Chat-first planner (route: /s/:token/plan, admin link only).
// No knob panel: standing config lives in the agency context doc, one-off
// changes are said in chat, and every reply says what moved and the new
// total. The LLM only translates words to knobs — the deterministic solver
// behind the API proves optimality, hence the badge.
//
// The map is one tap away, not always-on, and deliberately has no external
// map CDN: it lists segment coordinates (with a simple scatter when the API
// provides lat/lng) until the real map is wired in.

// Max 3 chips, only in the empty state; gone after the first message.
const SUGGESTIONS = [
  'What should we fix first with a $50,000 budget?',
  'Why is the top segment first?',
  "What's deferred and why?",
]

function rowCoords(row) {
  if (!row) return null
  const raw = row.coords || row.segment_coords || row.coordinates
  if (Array.isArray(raw) && raw.length >= 2 && Number.isFinite(Number(raw[0]))) {
    return { lat: Number(raw[0]), lng: Number(raw[1]) }
  }
  if (raw && typeof raw === 'object' && raw.lat !== undefined && raw.lng !== undefined) {
    return { lat: Number(raw.lat), lng: Number(raw.lng) }
  }
  if (row.lat !== undefined && row.lng !== undefined) {
    return { lat: Number(row.lat), lng: Number(row.lng) }
  }
  return null
}

function PlanMapPlaceholder({ rows }) {
  const points = rows
    .map((row) => ({ where: row.where || 'Segment', coords: rowCoords(row) }))
    .filter((p) => p.coords && Number.isFinite(p.coords.lat) && Number.isFinite(p.coords.lng))

  let scatter = null
  if (points.length > 0) {
    const lats = points.map((p) => p.coords.lat)
    const lngs = points.map((p) => p.coords.lng)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)
    const spanLat = maxLat - minLat || 0.001
    const spanLng = maxLng - minLng || 0.001
    scatter = (
      <svg viewBox="0 0 100 60" role="img" aria-label="Rough map of plan segments">
        {points.map((p, i) => (
          <circle
            key={i}
            cx={5 + ((p.coords.lng - minLng) / spanLng) * 90}
            cy={55 - ((p.coords.lat - minLat) / spanLat) * 50}
            r="1.8"
            fill="#1a56db"
          >
            <title>{p.where}</title>
          </circle>
        ))}
      </svg>
    )
  }

  return (
    <div className="cs-map-placeholder">
      <strong>Map</strong>
      <span className="cs-muted cs-small"> — segment locations (full map coming; no external tiles loaded here)</span>
      {scatter}
      {points.length > 0 ? (
        <ul className="cs-exceptions">
          {points.map((p, i) => (
            <li key={i}>{p.where}: {p.coords.lat.toFixed(5)}, {p.coords.lng.toFixed(5)}</li>
          ))}
        </ul>
      ) : (
        <p className="cs-muted" style={{ marginBottom: 0 }}>
          Coordinates are not included in this plan yet — segments in order:{' '}
          {rows.map((r) => r.where).filter(Boolean).join('; ') || 'none'}.
        </p>
      )}
    </div>
  )
}

export default function PlannerChat({ token: tokenProp, apiBase = '', backHref }) {
  const token = tokenProp || tokenFromLocation()
  const api = useMemo(() => createDirectionsApi({ token, baseUrl: apiBase }), [token, apiBase])
  const { loading, error, data, reload } = useSurvey(api)

  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [plan, setPlan] = useState(null)
  const [planVersion, setPlanVersion] = useState(null)
  const [sending, setSending] = useState(false)
  const [chatError, setChatError] = useState('')
  const [showMap, setShowMap] = useState(false)
  const threadRef = useRef(null)

  async function send(text) {
    const message = String(text || '').trim()
    if (!message || sending) return
    setSending(true)
    setChatError('')
    setDraft('')
    setMessages((prev) => [...prev, { role: 'user', text: message }])
    try {
      const result = await api.plannerChat(message)
      const knobs = formatKnobsChanged(result && result.knobs_changed)
      setMessages((prev) => [...prev, {
        role: 'assistant',
        text: (result && (result.answer || result.reply)) || 'Done — the plan on the right is updated.',
        knobs,
        cited: formatCitedRows(result && result.cited_rows),
        // Q&A is read-only: never label an answer as a saved version.
        version: result && result.intent === 'change' ? result.plan_version : null,
      }])
      if (result && result.plan) setPlan(normalizePlan(result.plan))
      if (result && result.plan_version !== undefined) setPlanVersion(result.plan_version)
    } catch (err) {
      // The user's message stays in the thread; the error is loud and the
      // previous plan is untouched.
      setChatError(err.message || 'That message did not go through. The plan is unchanged — try again.')
      setDraft(message)
    } finally {
      setSending(false)
      if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }

  if (loading && !data) {
    return <main className="cs-page"><LoadingState what="the planner" /></main>
  }
  if (error && !data) {
    return (
      <main className="cs-page">
        {isExpiredError(error)
          ? <ExpiredLinkState message={error.message} />
          : <ErrorState message={error.message} onRetry={reload} />}
      </main>
    )
  }
  if (data && data.role !== 'admin') {
    return (
      <main className="cs-page">
        <section className="cs-card">
          <EmptyState
            sentence="The planner needs the admin link — this link can view the survey but not change the plan."
            actionLabel="Open the survey view"
            onAction={() => { window.location.href = '/s/' + encodeURIComponent(token) }}
          />
        </section>
      </main>
    )
  }

  const survey = (data && data.survey) || {}
  const effectivePlan = plan || normalizePlan(survey.plan || null)
  const rows = effectivePlan && Array.isArray(effectivePlan.rows) ? effectivePlan.rows : []
  const emptyKind = effectivePlan ? planEmptyKind(effectivePlan) : null

  return (
    <main className="cs-page">
      <div className="cs-header">
        <h1>{survey.name ? survey.name + ' — planner' : 'Maintenance planner'}</h1>
        {(planVersion ?? (effectivePlan && effectivePlan.version_no)) != null ? (
          <span className="cs-badge">Plan version {planVersion ?? effectivePlan.version_no}</span>
        ) : null}
        <span className="cs-spacer" />
        <a className="cs-button cs-button-secondary" href={backHref || ('/s/' + encodeURIComponent(token))}>
          Back to survey
        </a>
      </div>

      <div className="cs-planner-grid">
        {/* Chat */}
        <section className="cs-card">
          <h2>Chat</h2>
          {messages.length === 0 ? (
            <>
              <p className="cs-muted" style={{ marginTop: 0 }}>
                Tell the planner your budget and constraints in plain words — it replies with
                what changed and the new total. Try one of these:
              </p>
              <div className="cs-suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="cs-chip" onClick={() => send(s)} disabled={sending}>
                    {s}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="cs-chat-thread" ref={threadRef}>
              {messages.map((msg, i) => (
                <div key={i} className={'cs-chat-msg cs-chat-' + msg.role}>
                  {msg.text}
                  {msg.knobs && msg.knobs.length > 0 ? (
                    <div className="cs-chat-meta">Changed: {msg.knobs.join(' · ')}</div>
                  ) : null}
                  {msg.cited ? (
                    <div className="cs-chat-meta">From plan rows: {msg.cited}</div>
                  ) : null}
                  {msg.version !== null && msg.version !== undefined ? (
                    <div className="cs-chat-meta">Saved as plan version {msg.version}</div>
                  ) : null}
                </div>
              ))}
              {sending ? <div className="cs-chat-msg cs-chat-assistant">Working on it…</div> : null}
            </div>
          )}

          {chatError ? <div className="cs-alert cs-alert-error" role="alert">{chatError}</div> : null}

          <form
            onSubmit={(e) => { e.preventDefault(); send(draft) }}
          >
            <textarea
              className="cs-textarea"
              rows={3}
              placeholder="e.g. Budget is $75,000, skip anything needing a contractor, prioritise potholes near schools"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send(draft)
                }
              }}
              aria-label="Message to the planner"
            />
            <div className="cs-row" style={{ marginTop: '0.6rem' }}>
              <button type="submit" className="cs-button" disabled={sending || !draft.trim()}>
                {sending ? 'Sending…' : 'Send'}
              </button>
              <span className="cs-small cs-muted">Enter to send, Shift+Enter for a new line.</span>
            </div>
          </form>
        </section>

        {/* Plan */}
        <section className="cs-card">
          <h2>Plan</h2>
          {!effectivePlan ? (
            <p className="cs-muted" style={{ marginTop: 0 }}>
              No plan yet — ask in the chat and the costed work list will appear here.
            </p>
          ) : emptyKind === 'budget' ? (
            <BudgetTooSmallState
              budgetLabel={effectivePlan && effectivePlan.budget !== null && effectivePlan.budget !== undefined ? formatMoney(effectivePlan.budget) : ''}
              onAction={() => send('Show me the cheapest meaningful plan, whatever it costs.')}
            />
          ) : emptyKind === 'no_defects' ? (
            <NoDefectsState onAction={() => setDraft('')} />
          ) : emptyKind === 'no_survey' ? (
            <NoSurveyState
              onAction={() => { window.location.href = '/s/' + encodeURIComponent(token) }}
            />
          ) : rows.length === 0 ? (
            <p className="cs-muted" style={{ marginTop: 0 }}>
              The planner returned an empty plan. Try rephrasing, or give a budget to work with.
            </p>
          ) : (
            <>
              <PlanRows rows={rows} />
              <PlanTotals plan={effectivePlan} />
              {rows.some((r) => r.verify_in_field) ? (
                <p className="cs-small cs-muted">
                  “Verify in field” means the survey data for that segment is low-confidence or
                  incomplete — check it in person before committing crew time.
                </p>
              ) : null}
            </>
          )}

          <div className="cs-row" style={{ marginTop: '1rem' }}>
            <a
              className="cs-button cs-button-secondary"
              href={api.exportUrl('csv')}
              download
              aria-disabled={!effectivePlan}
              style={!effectivePlan ? { opacity: 0.5, pointerEvents: 'none' } : undefined}
            >
              Export CSV (work orders)
            </a>
            <a
              className="cs-button cs-button-secondary"
              href={api.exportUrl('pdf')}
              download
              aria-disabled={!effectivePlan}
              style={!effectivePlan ? { opacity: 0.5, pointerEvents: 'none' } : undefined}
            >
              Export PDF (council one-pager)
            </a>
            <button
              type="button"
              className="cs-button cs-button-secondary"
              disabled={rows.length === 0}
              onClick={() => setShowMap(!showMap)}
              aria-expanded={showMap}
            >
              {showMap ? 'Hide map' : 'Show map'}
            </button>
          </div>
          {!effectivePlan ? (
            <p className="cs-small cs-muted">Exports unlock once there is a plan to export.</p>
          ) : null}
          {showMap && rows.length > 0 ? <PlanMapPlaceholder rows={rows} /> : null}
        </section>
      </div>
    </main>
  )
}
