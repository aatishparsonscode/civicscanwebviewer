// Pure-helper and client tests for directionsApi.js.
// Run from website/:  node --test tests/
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ApiError,
  coverageSummary,
  createDirectionsApi,
  formatDate,
  formatFreshness,
  formatKnobsChanged,
  formatMoney,
  isExpiredError,
  parseSurveyPath,
  planEmptyKind,
  resolveLink,
  tokenFromLocation,
  weatherTone,
} from '../src/components/directions/lib/directionsApi.js'

test('parseSurveyPath: admin/view route and planner route', () => {
  assert.deepEqual(parseSurveyPath('/s/abc123'), { token: 'abc123', page: 'survey' })
  assert.deepEqual(parseSurveyPath('/s/abc123/'), { token: 'abc123', page: 'survey' })
  assert.deepEqual(parseSurveyPath('/s/abc123/plan'), { token: 'abc123', page: 'plan' })
  assert.deepEqual(parseSurveyPath('/s/a%20b/plan'), { token: 'a b', page: 'plan' })
})

test('parseSurveyPath: rejects non-survey paths', () => {
  assert.equal(parseSurveyPath('/'), null)
  assert.equal(parseSurveyPath('/s/'), null)
  assert.equal(parseSurveyPath('/s/abc/def'), null)
  assert.equal(parseSurveyPath('/survey/abc'), null)
  assert.equal(parseSurveyPath(undefined), null)
  assert.equal(parseSurveyPath('/s/%E0%A4%A'), null) // malformed escape
})

test('tokenFromLocation reads the path only', () => {
  assert.equal(tokenFromLocation({ pathname: '/s/tok9/plan' }), 'tok9')
  assert.equal(tokenFromLocation({ pathname: '/other' }), null)
})

test('resolveLink makes driver links copyable', () => {
  assert.equal(resolveLink('/s/xyz', 'https://example.com'), 'https://example.com/survey/?t=xyz')
  assert.equal(resolveLink('s/xyz', 'https://example.com/'), 'https://example.com/survey/?t=xyz')
  assert.equal(resolveLink('https://other.example/s/xyz', 'https://example.com'), 'https://other.example/s/xyz')
  assert.equal(resolveLink('', 'https://example.com'), '')
})

test('coverageSummary keeps clean and low-quality separate', () => {
  const s = coverageSummary({
    total_lane_mi: 1200,
    covered_clean: 600,
    covered_low_quality: 120,
    remaining: 480,
    pct: 60,
  })
  assert.equal(s.cleanPct, 50)
  assert.equal(s.lowQualityPct, 10)
  assert.equal(s.remainingPct, 40)
  assert.match(s.headline, /600 lane-mi of 1,200 lane-mi covered cleanly \(50%\)/)
})

test('coverageSummary derives remaining and survives empty input', () => {
  const s = coverageSummary({ total_lane_mi: 100, covered_clean: 25, covered_low_quality: 5 })
  assert.equal(s.remaining, 70)
  const empty = coverageSummary(null)
  assert.equal(empty.hasData, false)
  assert.equal(empty.cleanPct, 0)
  assert.equal(coverageSummary({}).headline, 'No coverage yet')
})

test('formatMoney / formatDate', () => {
  assert.equal(formatMoney(50000), '$50,000')
  assert.equal(formatMoney(1234.5), '$1,234.50')
  assert.equal(formatMoney(null), '—')
  assert.equal(formatDate('2027-01-05'), 'Jan 5, 2027')
  assert.equal(formatDate('not a date'), '—')
  assert.equal(formatDate(null), '—')
})

test('weatherTone: label wins, score accepts 0..1 and 0..100', () => {
  assert.equal(weatherTone({ label: 'Rain', score: 0.95 }), 'bad')
  assert.equal(weatherTone({ label: 'Overcast', score: 0.2 }), 'good')
  assert.equal(weatherTone({ label: 'Sunny', score: 85 }), 'good')
  assert.equal(weatherTone({ label: 'Sunny', score: 0.5 }), 'ok')
  assert.equal(weatherTone({ label: 'Clear', score: 10 }), 'bad')
  assert.equal(weatherTone({}), 'unknown')
  assert.equal(weatherTone(null), 'unknown')
})

test('formatFreshness handles string and object', () => {
  assert.equal(formatFreshness('Surveyed Dec 2026'), 'Surveyed Dec 2026')
  assert.equal(
    formatFreshness({ survey_date: '2026-12-20', defect_count: 1606 }),
    'Surveyed Dec 20, 2026 · 1,606 defects',
  )
  assert.equal(formatFreshness(null), '')
})

test('planEmptyKind distinguishes budget / no defects / no survey', () => {
  assert.equal(planEmptyKind({ rows: [{ where: 'Main St' }] }), null)
  assert.equal(planEmptyKind({ rows: [], empty_reason: 'budget_too_small' }), 'budget')
  assert.equal(planEmptyKind({ rows: [], budget: 100, cheapest_meaningful_cost: 900 }), 'budget')
  assert.equal(planEmptyKind({ rows: [], defect_count: 0 }), 'no_defects')
  assert.equal(planEmptyKind({ rows: [], empty_reason: 'no_survey' }), 'no_survey')
  assert.equal(planEmptyKind(null), 'empty')
})

test('formatKnobsChanged normalises list and object', () => {
  assert.deepEqual(formatKnobsChanged(['budget: $75,000']), ['budget: $75,000'])
  assert.deepEqual(formatKnobsChanged({ budget: 75000 }), ['budget: 75000'])
  assert.deepEqual(formatKnobsChanged(null), [])
})

// --- client, with a fake fetch ---------------------------------------------

function fakeFetch(handler) {
  const calls = []
  const impl = async (url, options) => {
    calls.push({ url, options })
    const { status = 200, body = {} } = handler(url, options)
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    }
  }
  impl.calls = calls
  return impl
}

test('client builds contract URLs and encodes the token', async () => {
  const fetchImpl = fakeFetch(() => ({ body: { role: 'admin', survey: {} } }))
  const api = createDirectionsApi({ token: 'a/b c', fetchImpl })
  await api.getSurvey()
  assert.equal(fetchImpl.calls[0].url, '/s/a%2Fb%20c')
  assert.equal(api.exportUrl('csv'), '/s/a%2Fb%20c/planner/export.csv')
  assert.equal(api.exportUrl('pdf'), '/s/a%2Fb%20c/planner/export.pdf')
  assert.throws(() => api.exportUrl('xlsx'), ApiError)
})

test('attachSession posts the session folder (free-recorded sessions)', async () => {
  const fetchImpl = fakeFetch(() => ({ body: { ok: true } }))
  const api = createDirectionsApi({ token: 'adm1', fetchImpl })
  await api.attachSession('free/2026-12-31/session-7')
  assert.equal(fetchImpl.calls[0].url, '/s/adm1/attach-session')
  assert.equal(fetchImpl.calls[0].options.method, 'POST')
  assert.deepEqual(JSON.parse(fetchImpl.calls[0].options.body), {
    session_folder: 'free/2026-12-31/session-7',
  })
  await assert.rejects(() => api.attachSession(''), /No session selected/)
})

test('addDriver trims the name and rejects a blank one before fetching', async () => {
  const fetchImpl = fakeFetch(() => ({ body: { driver: { id: 'd1' }, link: '/s/drv1' } }))
  const api = createDirectionsApi({ token: 'adm1', fetchImpl })
  await api.addDriver({ name: '  Sam  ', hours_per_day: 6 })
  assert.deepEqual(JSON.parse(fetchImpl.calls[0].options.body), { name: 'Sam', hours_per_day: 6 })
  await assert.rejects(() => api.addDriver({ name: '   ' }), /driver’s name/)
  assert.equal(fetchImpl.calls.length, 1)
})

test('expired link (410) surfaces as a recognisable, reassuring error', async () => {
  const fetchImpl = fakeFetch(() => ({
    status: 410,
    body: { error: 'link_expired', message: 'This link has expired, but recordings are safe.' },
  }))
  const api = createDirectionsApi({ token: 'old1', fetchImpl })
  await assert.rejects(() => api.getSurvey(), (err) => {
    assert.equal(isExpiredError(err), true)
    assert.equal(err.isExpiredLink, true)
    assert.match(err.message, /recordings are safe/)
    return true
  })
})

test('server and network failures are loud, never silent', async () => {
  const serverDown = createDirectionsApi({
    token: 'adm1',
    fetchImpl: fakeFetch(() => ({ status: 500, body: 'oops' })),
  })
  await assert.rejects(() => serverDown.startSurvey(), /server returned an error \(500\)/)

  const offline = createDirectionsApi({
    token: 'adm1',
    fetchImpl: async () => { throw new Error('socket hang up') },
  })
  await assert.rejects(() => offline.getSurvey(), /Could not reach the CivicScan server/)
})

test('plannerChat rejects an empty message before fetching', async () => {
  const fetchImpl = fakeFetch(() => ({ body: {} }))
  const api = createDirectionsApi({ token: 'adm1', fetchImpl })
  await assert.rejects(() => api.plannerChat('   '), /Type a message first/)
  assert.equal(fetchImpl.calls.length, 0)
})

import { normalizeSurveyResponse, previewSurveyResponse } from '../src/components/directions/lib/directionsApi.js'

test('normalizeSurveyResponse maps backend prefilled summary', () => {
  const out = normalizeSurveyResponse({ role: 'admin', survey: {
    name: 'Franklin County', total_lane_mi: 1204, status: 'setup',
    drivers: [{ id: 'd1', name: 'A', link: { path: '/s/xyz' } }],
    coverage: { total_lane_mi: 1204, covered_clean_lane_mi: 10, covered_low_quality_lane_mi: 2, remaining_lane_mi: 1192 },
  } })
  assert.equal(out.survey.road_list.total_lane_mi, 1204)
  assert.equal(out.survey.coverage.covered_clean, 10)
  assert.equal(out.survey.drivers[0].link, '/s/xyz')
})

test('previewSurveyResponse prefills from query, labelled preview', () => {
  const out = previewSurveyResponse('?county=Franklin%20County&lane_mi=1204&drivers=A,B&budget=50000')
  assert.equal(out.preview, true)
  assert.equal(out.survey.name, 'Franklin County')
  assert.equal(out.survey.drivers.length, 2)
  assert.equal(out.survey.budget, 50000)
})
