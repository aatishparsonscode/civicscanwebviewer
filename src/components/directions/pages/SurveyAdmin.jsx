import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  createDirectionsApi,
  formatDate,
  formatDateTime,
  formatGb,
  formatLaneMiles,
  isExpiredError,
  resolveLink,
  tokenFromLocation,
} from '../lib/directionsApi'
import {
  EmptyState,
  ErrorState,
  ExpiredLinkState,
  LoadingState,
  NoDriversState,
  NoFreeSessionsState,
  NoRoadListState,
  RoadListExceptions,
} from '../lib/emptyStates'
import { CoverageSummary, useSurvey, WeatherStrip } from '../lib/shared'
import SurveyView from './SurveyView'
import '../directions.css'

// The admin page is ONE page (2026-12-31 design decisions): road-list status,
// driver roster, weather + forecast, honest coverage, free-recorded sessions,
// Start, and everything rarely changed hidden in one Advanced drawer.
//
// Route: /s/:token. The API says what role the link carries: 'admin' gets
// this page, 'view' gets the read-only SurveyView, 'driver' gets pointed at
// the app. The token comes from the URL path and is never stored.

const DEFAULT_ADVANCED = {
  start_point: '',
  use_traffic: true,
  resolution: '4K',
  rain_threshold: 30, // percent chance of rain; conservative default
  weather_override: false,
}

export default function SurveyAdmin({ token: tokenProp, apiBase = '', onUploadRoadList, planHref }) {
  const token = tokenProp || tokenFromLocation()
  const api = useMemo(() => createDirectionsApi({ token, baseUrl: apiBase }), [token, apiBase])
  const { loading, error, data, reload } = useSurvey(api)

  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState('') // label of the in-flight action, '' = idle
  const [copiedId, setCopiedId] = useState('')
  const [mintedLinks, setMintedLinks] = useState({}) // driverId -> path, this page only (tokens hash-only at rest)
  const [hoursDraft, setHoursDraft] = useState({})
  const [newDriver, setNewDriver] = useState({ name: '', hours_per_day: 6 })
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [advanced, setAdvanced] = useState(DEFAULT_ADVANCED)
  const [rainWasFraction, setRainWasFraction] = useState(false)
  const nameInputRef = useRef(null)

  const survey = (data && data.survey) || {}

  // Seed the Advanced drawer from the server copy whenever fresh data lands.
  // rain_threshold may arrive as a fraction (0.3) or a percent (30); the form
  // always shows percent and saves back in the scale the API used.
  useEffect(() => {
    if (!data) return
    const adv = survey.advanced || {}
    const rain = adv.rain_threshold
    setRainWasFraction(typeof rain === 'number' && rain > 0 && rain <= 1)
    setAdvanced({
      start_point: adv.start_point || '',
      use_traffic: adv.use_traffic !== false,
      resolution: adv.resolution || '4K',
      rain_threshold: typeof rain === 'number' ? (rain > 0 && rain <= 1 ? Math.round(rain * 100) : rain) : 30,
      weather_override: Boolean(adv.weather_override),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  async function runAction(label, fn, successMessage) {
    setBusy(label)
    setActionError('')
    setNotice('')
    try {
      const result = await fn()
      if (successMessage) setNotice(typeof successMessage === 'function' ? successMessage(result) : successMessage)
      await reload()
      return result
    } catch (err) {
      // Loud, specific, and the page data stays on screen.
      setActionError(err.message || 'That did not work. Nothing was changed — try again.')
      return null
    } finally {
      setBusy('')
    }
  }

  async function copyLink(driver) {
    const link = resolveLink(mintedLinks[driver.id] || driver.link)
    try {
      await navigator.clipboard.writeText(link)
      setCopiedId(driver.id)
      setTimeout(() => setCopiedId(''), 2500)
    } catch {
      // Clipboard can be unavailable (permissions, old browser): show the link
      // so it can still be copied by hand instead of failing silently.
      window.prompt('Copy this driver link:', link)
    }
  }

  // Driver link opened on web: probe phone/storage so roster fills in.
  useEffect(() => {
    if (!data || data.role !== 'driver') return
    ;(async () => {
      try {
        let freeGb = null
        if (navigator.storage && navigator.storage.estimate) {
          const est = await navigator.storage.estimate()
          if (est && est.quota) freeGb = Math.max(0, (est.quota - (est.usage || 0)) / 1e9)
        }
        const ua = navigator.userAgent || ''
        const model = /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android phone' : 'Web browser'
        await api.probe({ phone_model: model, free_gb: freeGb })
      } catch { /* probe is best-effort; app probes precisely */ }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data && data.role])

  if (loading && !data) {
    return <main className="cs-page"><LoadingState what="the survey" /></main>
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
  if (data && data.role === 'view') {
    return <SurveyView token={token} apiBase={apiBase} data={data} />
  }
  if (data && data.role === 'driver') {
    return (
      <main className="cs-page">
        <section className="cs-card">
          <EmptyState
            sentence="This is a driver link — open it on the phone you will record with and the CivicScan app will take it from there."
            actionLabel="Recording works with or without a plan: free-record anytime, and uploaded sessions can be attached to the survey later."
          />
        </section>
      </main>
    )
  }

  const roadList = survey.road_list || {}
  const drivers = Array.isArray(survey.drivers) ? survey.drivers : []
  const freeSessions = Array.isArray(survey.free_sessions) ? survey.free_sessions : []
  const forecast = survey.forecast || {}
  const hasRoadList = (roadList.total || 0) > 0 || (roadList.total_lane_mi || 0) > 0
  const canStart = hasRoadList && ((roadList.matched || 0) > 0 || (roadList.total_lane_mi || 0) > 0) && drivers.length > 0 && !busy && !data.preview
  const startBlockedReason = !hasRoadList
    ? 'Add the road list first.'
    : ((roadList.matched || 0) === 0 && !(roadList.total_lane_mi > 0))
      ? 'No roads matched yet, so there is nothing to route.'
      : drivers.length === 0
        ? 'Add at least one driver first.'
        : ''

  return (
    <main className="cs-page">
      <div className="cs-header">
        <h1>{survey.name || 'Road survey'}</h1>
        <span className="cs-badge">Admin link</span>
        <span className="cs-spacer" />
        <a className="cs-button cs-button-secondary" href={planHref || ('/s/' + encodeURIComponent(token) + '/plan')}>
          Open planner
        </a>
        <button type="button" className="cs-button cs-button-secondary" onClick={reload} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {data.preview ? <div className="cs-alert cs-alert-notice" role="status">Preview only — prefilled from URL parameters, no real link or backend. Mint a real admin link with scripts/prefill_county.py once the backend is deployed.</div> : null}
      {actionError ? <div className="cs-alert cs-alert-error" role="alert">{actionError}</div> : null}
      {notice ? <div className="cs-alert cs-alert-notice" role="status">{notice}</div> : null}
      {error && data ? (
        <div className="cs-alert cs-alert-error" role="alert">
          Could not refresh: {error.message} Showing the last loaded data.
        </div>
      ) : null}

      {/* Road list */}
      <section className="cs-card">
        <h2>Road list</h2>
        {!hasRoadList ? (
          <NoRoadListState onAction={onUploadRoadList} />
        ) : (
          <>
            <p style={{ marginTop: 0 }}>
              {roadList.total ? <><strong>{roadList.matched} of {roadList.total} roads matched</strong> and routed lane by lane.</>
                : <><strong>{formatLaneMiles(roadList.total_lane_mi)}</strong> prefilled for this survey{roadList.status ? ' · status: ' + roadList.status : ''}.</>}
            </p>
            <RoadListExceptions
              exceptions={roadList.exceptions}
              matched={roadList.matched}
              total={roadList.total}
            />
          </>
        )}
      </section>

      {/* Drivers */}
      <section className="cs-card">
        <h2>Drivers</h2>
        {drivers.length === 0 ? (
          <NoDriversState onAction={() => nameInputRef.current && nameInputRef.current.focus()} />
        ) : (
          <table className="cs-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Free storage</th>
                <th>Hours/day</th>
                <th>Link</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.id}>
                  <td><strong>{driver.name}</strong></td>
                  <td>{driver.phone_model || <span className="cs-muted">Not opened yet</span>}</td>
                  <td>{driver.phone_model ? formatGb(driver.free_gb) : '—'}</td>
                  <td>
                    <input className="cs-input" type="number" min="0.5" max="16" step="0.5"
                      style={{ width: '4.5rem' }} aria-label={'Hours per day for ' + driver.name}
                      value={hoursDraft[driver.id] ?? driver.hours_per_day ?? ''}
                      onChange={(e) => setHoursDraft({ ...hoursDraft, [driver.id]: e.target.value })}
                      onBlur={(e) => {
                        const v = Number(e.target.value)
                        if (v > 0 && v !== driver.hours_per_day) {
                          runAction('hours-' + driver.id,
                            () => api.updateDriver(driver.id, { hours_per_day: v }),
                            driver.name + ' now ' + v + ' hours/day.')
                        }
                      }} />
                  </td>
                  <td>
                    {(mintedLinks[driver.id] || driver.link) ? (
                      <>
                        <button
                          type="button"
                          className="cs-button cs-button-secondary cs-button-small"
                          onClick={() => copyLink(driver)}
                        >
                          {copiedId === driver.id ? 'Copied \u2713' : 'Copy link'}
                        </button>
                        <div className="cs-link-cell">{resolveLink(mintedLinks[driver.id] || driver.link)}</div>
                      </>
                    ) : driver.link_status === 'revoked' ? (
                      <span className="cs-muted">Link revoked — Regenerate to issue a new one</span>
                    ) : driver.link_status === 'expired' ? (
                      <span className="cs-muted">Link expired — Regenerate to issue a new one</span>
                    ) : (
                      <span className="cs-muted">Link active — for security it is shown once; Regenerate to get a copyable link</span>
                    )}
                  </td>
                  <td>
                    <div className="cs-row">
                      <button
                        type="button"
                        className="cs-button cs-button-secondary cs-button-small"
                        disabled={Boolean(busy)}
                        onClick={() => {
                          if (!window.confirm('Generate a new link for ' + driver.name + '? Any old link stops working immediately.')) return
                          runAction('regenerate-' + driver.id,
                            () => api.regenerateLink(driver.link_id || driver.id).then((r) => {
                              const path = r && r.link && (r.link.path || (r.link.token ? '/s/' + r.link.token : ''))
                              if (path) setMintedLinks((m) => ({ ...m, [driver.id]: path }))
                              return r
                            }),
                            'New link created for ' + driver.name + ' — copy it from the table and send it to them. The old link no longer works.')
                        }}
                      >
                        {busy === 'regenerate-' + driver.id ? 'Working…' : 'Regenerate'}
                      </button>
                      <button
                        type="button"
                        className="cs-button cs-button-danger cs-button-small"
                        disabled={Boolean(busy)}
                        onClick={() => {
                          if (!window.confirm('Revoke ' + driver.name + '’s link? They will not be able to open their sessions until you regenerate it. Recordings already uploaded are safe.')) return
                          runAction('revoke-' + driver.id,
                            () => api.revokeLink(driver.link_id || driver.id).then((r) => {
                              setMintedLinks((m) => { const n = { ...m }; delete n[driver.id]; return n })
                              return r
                            }),
                            driver.name + '’s link revoked. Recordings already uploaded are safe.')
                        }}
                      >
                        {busy === 'revoke-' + driver.id ? 'Working…' : 'Revoke'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <form
          className="cs-row"
          style={{ marginTop: '1rem' }}
          onSubmit={(e) => {
            e.preventDefault()
            runAction('add-driver',
              () => api.addDriver(newDriver).then((r) => {
                const path = r && ((r.link && r.link.path) || (r.driver_link && r.driver_link.path) || (r.driver && r.driver.link))
                if (path && r.driver) setMintedLinks((m) => ({ ...m, [r.driver.id]: path }))
                return r
              }),
              (result) => 'Driver added. Send them their link: ' + resolveLink((result && ((result.link && result.link.path) || (result.driver_link && result.driver_link.path) || (result.driver && result.driver.link))) || ''))
              .then((result) => { if (result) setNewDriver({ name: '', hours_per_day: 6 }) })
          }}
        >
          <input
            ref={nameInputRef}
            className="cs-input"
            placeholder="Driver name"
            value={newDriver.name}
            onChange={(e) => setNewDriver({ ...newDriver, name: e.target.value })}
            aria-label="Driver name"
          />
          <label className="cs-small">
            Hours/day{' '}
            <input
              className="cs-input"
              type="number"
              min="0.5"
              max="16"
              step="0.5"
              style={{ width: '5rem' }}
              value={newDriver.hours_per_day}
              onChange={(e) => setNewDriver({ ...newDriver, hours_per_day: e.target.value })}
              aria-label="Hours per day"
            />
          </label>
          <button type="submit" className="cs-button" disabled={busy === 'add-driver'}>
            {busy === 'add-driver' ? 'Adding…' : 'Add driver'}
          </button>
          <span className="cs-small cs-muted">
            Phone model and free storage fill in automatically when the driver first opens their link.
          </span>
        </form>
      </section>

      {/* Weather + forecast */}
      <section className="cs-card">
        <h2>Weather &amp; forecast</h2>
        <WeatherStrip days={forecast.weather_days} />
        <p style={{ marginBottom: 0 }}>
          {forecast.finish_date ? (
            <>Forecast finish: <strong>{formatDate(forecast.finish_date)}</strong>. </>
          ) : (
            <>No finish forecast yet — it appears once the road list and drivers are in. </>
          )}
          <span className="cs-muted">
            Rain, drizzle, fog and snow days are treated as no-record days and counted honestly
            in the forecast; overcast days record best.
          </span>
        </p>
      </section>

      {/* Coverage */}
      <section className="cs-card">
        <h2>Coverage</h2>
        <CoverageSummary coverage={survey.coverage} />
      </section>

      {/* Free-recorded sessions: recording is never gated by a plan, the
          weather, or a link. Sessions recorded freely can be attached to
          this survey after the fact. */}
      <section className="cs-card">
        <h2>Free-recorded sessions</h2>
        <p className="cs-small cs-muted" style={{ marginTop: 0 }}>
          Drivers can free-record anytime — recording is never gated by a plan, the weather, or a
          link. Uploaded sessions that are not part of this survey yet show up here.
        </p>
        {freeSessions.length === 0 ? (
          <NoFreeSessionsState />
        ) : (
          <table className="cs-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Uploaded</th>
                <th className="cs-num">Lane-miles (est.)</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {freeSessions.map((session) => (
                <tr key={session.session_folder}>
                  <td className="cs-link-cell">{session.session_folder}</td>
                  <td>{formatDateTime(session.uploaded_at)}</td>
                  <td className="cs-num">{formatLaneMiles(session.lane_mi_estimate)}</td>
                  <td>
                    <button
                      type="button"
                      className="cs-button cs-button-secondary cs-button-small"
                      disabled={Boolean(busy)}
                      onClick={() => runAction('attach-' + session.session_folder,
                        () => api.attachSession(session.session_folder),
                        'Session attached to this survey — its coverage now counts above.')}
                    >
                      {busy === 'attach-' + session.session_folder ? 'Attaching…' : 'Attach to survey'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Start */}
      <section className="cs-card">
        <h2>Start survey</h2>
        <p className="cs-muted" style={{ marginTop: 0 }}>
          Builds each driver’s sessions from the road list, their hours, phone storage and the
          weather forecast. Skipped lanes re-queue automatically — coverage only ever reflects
          what was actually recorded.
        </p>
        <div className="cs-row">
          <button
            type="button"
            className="cs-button"
            disabled={!canStart}
            onClick={() => runAction('start', () => api.startSurvey(),
              'Survey started — drivers can open their links and begin today’s session.')}
          >
            {busy === 'start' ? 'Starting…' : 'Start survey'}
          </button>
          {startBlockedReason ? <span className="cs-muted">{startBlockedReason}</span> : null}
        </div>
      </section>

      {/* Advanced drawer */}
      <section className="cs-card">
        <button
          type="button"
          className="cs-advanced-toggle"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen(!advancedOpen)}
        >
          {advancedOpen ? '▾' : '▸'} Advanced
        </button>
        {advancedOpen ? (
          <form
            style={{ marginTop: '1rem' }}
            onSubmit={(e) => {
              e.preventDefault()
              const rainPercent = Number(advanced.rain_threshold)
              runAction('advanced', () => api.updateAdvanced({
                start_point: advanced.start_point || undefined,
                use_traffic: advanced.use_traffic,
                resolution: advanced.resolution,
                rain_threshold: rainWasFraction ? rainPercent / 100 : rainPercent,
                weather_override: advanced.weather_override,
              }), 'Advanced settings saved.')
            }}
          >
            <div className="cs-field">
              <label htmlFor="cs-start-point">Start point</label>
              <input
                id="cs-start-point"
                className="cs-input"
                placeholder="e.g. County yard, 123 Main St (blank = first road on the list)"
                value={advanced.start_point}
                onChange={(e) => setAdvanced({ ...advanced, start_point: e.target.value })}
              />
            </div>

            <div className="cs-field">
              <label className="cs-checkbox">
                <input
                  type="checkbox"
                  checked={advanced.use_traffic}
                  onChange={(e) => setAdvanced({ ...advanced, use_traffic: e.target.checked })}
                />
                <span>Factor live traffic into session timing</span>
              </label>
            </div>

            <div className="cs-field">
              <label htmlFor="cs-resolution">Recording resolution</label>
              <select
                id="cs-resolution"
                className="cs-select"
                value={advanced.resolution}
                onChange={(e) => setAdvanced({ ...advanced, resolution: e.target.value })}
              >
                <option value="4K">4K (default)</option>
                <option value="1080p">1080p</option>
                <option value="720p">720p</option>
              </select>
              <span className="cs-small cs-muted">
                4K is the default and is never downgraded silently — if a phone cannot fit a
                session at 4K, that driver’s session is shortened instead and they are told why.
                {advanced.resolution !== '4K'
                  ? ' Lower resolutions may miss fine cracks.'
                  : ''}
              </span>
            </div>

            <div className="cs-field">
              <label htmlFor="cs-rain">Rain threshold (% chance of rain)</label>
              <input
                id="cs-rain"
                className="cs-input"
                type="number"
                min="0"
                max="100"
                step="5"
                style={{ width: '7rem' }}
                value={advanced.rain_threshold}
                onChange={(e) => setAdvanced({ ...advanced, rain_threshold: e.target.value })}
              />
              <span className="cs-small cs-muted">
                Days at or above this rain chance are treated as no-record days. Default is
                conservative; lower means fewer, cleaner recording days.
              </span>
            </div>

            <div className="cs-field">
              <label className="cs-checkbox">
                <input
                  type="checkbox"
                  checked={advanced.weather_override}
                  onChange={(e) => setAdvanced({ ...advanced, weather_override: e.target.checked })}
                />
                <span><strong>Weather override</strong> — record even on bad-weather days</span>
              </label>
              {advanced.weather_override ? (
                <div className="cs-alert cs-alert-warning" role="alert" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
                  Warning: with the override on, drivers will be sent out in rain and poor light.
                  Footage may be unusable for defect detection, and coverage from those sessions
                  will be marked low-quality rather than counted as clean coverage. This applies
                  to the whole survey and is logged.
                </div>
              ) : (
                <span className="cs-small cs-muted">
                  Off by default. Turning it on forces recording on bad-weather days; footage may
                  be unusable for defect detection and that coverage is marked low-quality.
                </span>
              )}
            </div>

            <button type="submit" className="cs-button" disabled={busy === 'advanced'}>
              {busy === 'advanced' ? 'Saving…' : 'Save advanced settings'}
            </button>
          </form>
        ) : null}
      </section>
    </main>
  )
}
