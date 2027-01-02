import React, { useCallback, useEffect, useState } from 'react'
import {
  coverageSummary,
  formatDate,
  formatFreshness,
  formatLaneMiles,
  formatMoney,
  weatherTone,
} from './directionsApi'

// Small display pieces shared by the admin, planner and view pages, so
// coverage and plan rows are described identically everywhere — especially
// the honest clean vs low-quality split.

// Loads GET /s/{token} once (and on reload). Errors are returned, never
// swallowed: each page decides how loudly to show them.
export function useSurvey(api) {
  const [state, setState] = useState({ loading: Boolean(api), error: null, data: null })

  const reload = useCallback(async () => {
    if (!api) return null
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const data = await api.getSurvey()
      setState({ loading: false, error: null, data })
      return data
    } catch (err) {
      setState((prev) => ({ loading: false, error: err, data: prev.data }))
      return null
    }
  }, [api])

  useEffect(() => { reload() }, [reload])

  return { ...state, reload }
}

export function CoverageSummary({ coverage }) {
  const summary = coverageSummary(coverage)
  if (!summary.hasData) {
    return <p className="cs-muted" style={{ margin: 0 }}>No coverage yet — nothing has been recorded for this survey.</p>
  }
  return (
    <div>
      <div><strong>{summary.headline}</strong></div>
      <div
        className="cs-coverage-bar"
        role="img"
        aria-label={
          summary.cleanPct + '% covered cleanly, ' +
          summary.lowQualityPct + '% covered low-quality, ' +
          summary.remainingPct + '% remaining'
        }
      >
        <div className="cs-coverage-clean" style={{ width: summary.cleanPct + '%' }} />
        <div className="cs-coverage-low" style={{ width: summary.lowQualityPct + '%' }} />
      </div>
      <div className="cs-coverage-legend">
        <span>
          <span className="cs-swatch" style={{ background: '#2e9e5b' }} />
          Clean: {formatLaneMiles(summary.clean)} ({summary.cleanPct}%)
        </span>
        <span>
          <span className="cs-swatch" style={{ background: '#f2b01e' }} />
          Low-quality: {formatLaneMiles(summary.lowQuality)} ({summary.lowQualityPct}%)
        </span>
        <span>
          <span className="cs-swatch" style={{ background: '#e8e8e8' }} />
          Remaining: {formatLaneMiles(summary.remaining)} ({summary.remainingPct}%)
        </span>
      </div>
      {summary.lowQuality > 0 ? (
        <p className="cs-small cs-muted" style={{ marginBottom: 0 }}>
          Low-quality coverage (bad weather or light) is shown separately and does not count
          toward the clean total — those lanes stay queued for a clean re-drive.
        </p>
      ) : null}
    </div>
  )
}

export function WeatherStrip({ days }) {
  const list = Array.isArray(days) ? days : []
  if (list.length === 0) {
    return <p className="cs-muted" style={{ margin: 0 }}>No weather forecast available yet for this survey area.</p>
  }
  return (
    <div className="cs-weather-strip">
      {list.map((day, i) => (
        <div key={day.date || i} className={'cs-weather-day cs-weather-' + weatherTone(day)}>
          <div className="cs-weather-date">{formatDate(day.date)}</div>
          <div>{day.label || '—'}</div>
          {day.good_window ? (
            <div className="cs-muted cs-small">
              Good light {String(day.good_window.start_hour).padStart(2, '0')}:00–{String(day.good_window.end_hour).padStart(2, '0')}:00
              {day.sun_peak ? ` · sun peaks ${Math.round(day.sun_peak.elevation_deg)}° ${day.sun_peak.azimuth_compass}` : ''}
            </div>
          ) : null}
          {day.score !== null && day.score !== undefined ? (
            <div className="cs-muted">
              {day.score > 1 ? Math.round(day.score) : Math.round(day.score * 100)}/100
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}

export function FreshnessStamp({ freshness }) {
  const text = formatFreshness(freshness)
  if (!text) return null
  return <span className="cs-muted cs-small">{text}</span>
}

// Plan rows: where, why (defect evidence), treatment, cost, verify flag.
export function PlanRows({ rows }) {
  const list = Array.isArray(rows) ? rows : []
  if (list.length === 0) return null
  return (
    <table className="cs-table">
      <thead>
        <tr>
          <th>Where</th>
          <th>Why</th>
          <th>Treatment</th>
          <th className="cs-num">Cost</th>
        </tr>
      </thead>
      <tbody>
        {list.map((row, i) => (
          <tr key={row.id || i}>
            <td>
              {row.where || '—'}
              {row.verify_in_field ? (
                <div><span className="cs-badge cs-badge-warn">Verify in field</span></div>
              ) : null}
            </td>
            <td>{row.why || '—'}</td>
            <td>{row.treatment || '—'}</td>
            <td className="cs-num">{formatMoney(row.cost)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function PlanTotals({ plan }) {
  if (!plan) return null
  return (
    <div className="cs-row" style={{ marginTop: '0.8rem' }}>
      <strong>Total: {formatMoney(plan.total)}</strong>
      {plan.budget !== null && plan.budget !== undefined ? (
        <span className="cs-muted">of {formatMoney(plan.budget)} budget</span>
      ) : null}
      {plan.proven_optimal ? (
        <span className="cs-badge cs-badge-good" title="The solver proved no cheaper plan meets these constraints">
          Proven optimal
        </span>
      ) : (
        <span className="cs-badge cs-badge-warn">Optimality not proven</span>
      )}
      <FreshnessStamp freshness={plan.freshness} />
    </div>
  )
}
