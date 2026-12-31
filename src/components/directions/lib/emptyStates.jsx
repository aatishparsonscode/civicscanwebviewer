import React from 'react'

// Empty states, per the 2026-12-31 design decisions: one clear sentence and
// one action. No dashboards, no dead ends.
//
// Each component takes an optional onAction; when the page has no handler to
// offer (e.g. an expired link — there is nothing to click), the action is
// shown as an instruction instead of a button that does nothing.

export function EmptyState({ sentence, actionLabel, onAction }) {
  return (
    <div className="cs-empty">
      <p>{sentence}</p>
      {actionLabel && onAction ? (
        <button type="button" className="cs-button" onClick={onAction}>{actionLabel}</button>
      ) : actionLabel ? (
        <p className="cs-empty-action-text">{actionLabel}</p>
      ) : null}
    </div>
  )
}

export function LoadingState({ what = 'this page' }) {
  return (
    <div role="status" aria-label={'Loading ' + what} style={{ paddingTop: '1rem' }}>
      <div className="cs-skeleton" style={{ height: '2rem', width: '45%', marginBottom: '1.25rem' }} />
      <div className="cs-skeleton" style={{ height: '9rem', marginBottom: '1rem' }} />
      <div className="cs-skeleton" style={{ height: '9rem', marginBottom: '1rem' }} />
      <p className="cs-muted cs-small">Loading {what}…</p>
    </div>
  )
}

// Loud error state for a page that could not load at all. The message says
// what happened and what to do; Retry is the one action.
export function ErrorState({ message, onRetry }) {
  return (
    <div className="cs-empty" role="alert">
      <p>{message || 'Something went wrong loading this page.'}</p>
      {onRetry ? (
        <button type="button" className="cs-button" onClick={onRetry}>Try again</button>
      ) : null}
    </div>
  )
}

// Expired / revoked link. Reassure first: recordings are never held hostage
// by a link.
export function ExpiredLinkState({ message }) {
  return (
    <EmptyState
      sentence={message || 'This link has expired, but any recordings already uploaded are safe.'}
      actionLabel="Ask whoever sent you this link for a new one."
    />
  )
}

export function NoRoadListState({ onAction }) {
  return (
    <EmptyState
      sentence="No road list yet — once the county road-list PDF is in, every road on it gets matched and routed."
      actionLabel={onAction ? 'Upload road list PDF' : 'Send the road-list PDF to CivicScan to get started.'}
      onAction={onAction}
    />
  )
}

// Parsed, but some roads could not be matched. Not a failure state: the rest
// of the survey can proceed, these need a human look.
export function RoadListExceptions({ exceptions, matched, total }) {
  const list = Array.isArray(exceptions) ? exceptions : []
  if (list.length === 0) return null
  return (
    <div className="cs-alert cs-alert-warning" role="status">
      <strong>
        {matched} of {total} roads matched. {list.length}{' '}
        {list.length === 1 ? 'road' : 'roads'} could not be matched and{' '}
        {list.length === 1 ? 'is' : 'are'} not in the survey yet:
      </strong>
      <ul className="cs-exceptions">
        {list.map((item, i) => (
          <li key={i}>{typeof item === 'string' ? item : item.name || item.road || JSON.stringify(item)}</li>
        ))}
      </ul>
      <p className="cs-small" style={{ marginBottom: 0 }}>
        Check the spelling against the road list, or send these names to CivicScan and we will match them by hand.
      </p>
    </div>
  )
}

export function NoDriversState({ onAction }) {
  return (
    <EmptyState
      sentence="No drivers yet — add each driver by name and they each get their own link, no account needed."
      actionLabel={onAction ? 'Add the first driver' : 'Use the add-driver form below.'}
      onAction={onAction}
    />
  )
}

// One line only, per spec: free-recorded sessions waiting to be attached.
export function NoFreeSessionsState() {
  return <p className="cs-muted" style={{ margin: 0 }}>No free-recorded sessions waiting to be attached.</p>
}

export function NoSurveyState({ onAction }) {
  return (
    <EmptyState
      sentence="No survey data yet — once roads have been recorded and processed, coverage and the plan will appear here."
      actionLabel={onAction ? 'Go to survey setup' : 'Check back after the first recording day.'}
      onAction={onAction}
    />
  )
}

export function NoDefectsState({ onAction }) {
  return (
    <EmptyState
      sentence="Good news: no defects were found in the surveyed roads, so there is nothing to schedule."
      actionLabel={onAction ? 'Ask about a different budget or area' : 'Re-survey on the normal cycle to keep it that way.'}
      onAction={onAction}
    />
  )
}

export function BudgetTooSmallState({ budgetLabel, onAction }) {
  return (
    <EmptyState
      sentence={
        'That budget' + (budgetLabel ? ' (' + budgetLabel + ')' : '') +
        ' does not cover any meaningful repair yet — the cheapest worthwhile plan is a bit more.'
      }
      actionLabel={onAction ? 'Show the cheapest meaningful plan' : 'Try a larger budget in the chat.'}
      onAction={onAction}
    />
  )
}
