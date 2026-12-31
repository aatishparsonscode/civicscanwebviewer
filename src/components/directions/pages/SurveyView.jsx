import React, { useMemo } from 'react'
import { createDirectionsApi, formatDate, isExpiredError, normalizePlan, tokenFromLocation } from '../lib/directionsApi'
import { ErrorState, ExpiredLinkState, LoadingState, NoSurveyState } from '../lib/emptyStates'
import { CoverageSummary, PlanRows, PlanTotals, useSurvey, WeatherStrip } from '../lib/shared'
import '../directions.css'

// Read-only view page for a view link (council / public): coverage + plan,
// no editing controls anywhere. Also rendered by SurveyAdmin when the API
// says the link's role is 'view', in which case `data` is passed in and no
// second fetch happens.
//
// The plan is read from survey.plan (or a top-level plan) when the API
// includes it in GET /s/{token}; if it is absent we say so plainly rather
// than inventing one. See README "Contract gaps".
export default function SurveyView({ token: tokenProp, apiBase = '', data: dataProp }) {
  const token = tokenProp || tokenFromLocation()
  const api = useMemo(
    () => (dataProp ? null : createDirectionsApi({ token, baseUrl: apiBase })),
    [dataProp, token, apiBase],
  )
  const fetched = useSurvey(api)
  const data = dataProp || fetched.data
  const { loading, error, reload } = fetched

  if (!dataProp && loading && !data) {
    return <main className="cs-page"><LoadingState what="the survey" /></main>
  }
  if (!dataProp && error && !data) {
    return (
      <main className="cs-page">
        {isExpiredError(error)
          ? <ExpiredLinkState message={error.message} />
          : <ErrorState message={error.message} onRetry={reload} />}
      </main>
    )
  }

  const survey = (data && data.survey) || {}
  const plan = normalizePlan(survey.plan || (data && data.plan) || null)
  const hasCoverage = survey.coverage && survey.coverage.total_lane_mi > 0

  return (
    <main className="cs-page">
      <div className="cs-header">
        <h1>{survey.name || 'Road survey'}</h1>
        <span className="cs-badge">Read-only view</span>
      </div>

      {!hasCoverage && !plan ? (
        <section className="cs-card"><NoSurveyState /></section>
      ) : (
        <>
          <section className="cs-card">
            <h2>Coverage</h2>
            <CoverageSummary coverage={survey.coverage} />
            {survey.forecast && survey.forecast.finish_date ? (
              <p className="cs-muted" style={{ marginBottom: 0 }}>
                Forecast finish: <strong>{formatDate(survey.forecast.finish_date)}</strong>
                {' '}(bad-weather days already counted — recording pauses in rain).
              </p>
            ) : null}
          </section>

          {survey.forecast && Array.isArray(survey.forecast.weather_days) &&
           survey.forecast.weather_days.length > 0 ? (
            <section className="cs-card">
              <h2>Recording weather</h2>
              <WeatherStrip days={survey.forecast.weather_days} />
              <p className="cs-small cs-muted" style={{ marginBottom: 0 }}>
                Overcast days record best. Rain, drizzle, fog and snow days are skipped and
                their lanes re-queue — coverage never counts them as done.
              </p>
            </section>
          ) : null}

          <section className="cs-card">
            <h2>Maintenance plan</h2>
            {plan && Array.isArray(plan.rows) && plan.rows.length > 0 ? (
              <>
                <PlanRows rows={plan.rows} />
                <PlanTotals plan={plan} />
              </>
            ) : (
              <p className="cs-muted" style={{ margin: 0 }}>
                No plan has been published for this survey yet.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  )
}
