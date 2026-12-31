// CivicScan link-driven website API client.
//
// Access is by link only: the token in the URL path (/s/:token) carries the
// role (admin / driver / view). The token is read from the path on every load
// and is NEVER stored in localStorage/sessionStorage or cookies by this code,
// so closing the tab leaves nothing behind and revoking a link really revokes it.
//
// Plain fetch, no dependencies. Pure helpers are exported separately from the
// network client so they can be unit-tested with `node --test` (see tests/).

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'api_error' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }

  get isExpiredLink() {
    return this.status === 410 || this.code === 'link_expired'
  }
}

export function isExpiredError(err) {
  return Boolean(err) && (err.status === 410 || err.code === 'link_expired')
}

// ---------------------------------------------------------------------------
// Token / routing helpers (pure)
// ---------------------------------------------------------------------------

// '/s/abc123' -> { token: 'abc123', page: 'survey' }
// '/s/abc123/plan' -> { token: 'abc123', page: 'plan' }
// anything else -> null
export function parseSurveyPath(pathname) {
  if (typeof pathname !== 'string') return null
  const match = pathname.match(/^\/s\/([^/]+)(?:\/(plan))?\/?$/)
  if (!match) return null
  let token
  try {
    token = decodeURIComponent(match[1])
  } catch {
    return null
  }
  if (!token || token.includes('/')) return null
  return { token, page: match[2] === 'plan' ? 'plan' : 'survey' }
}

export function tokenFromLocation(locationLike) {
  const loc = locationLike || (typeof window !== 'undefined' ? window.location : null)
  if (!loc) return null
  const parsed = parseSurveyPath(loc.pathname)
  return parsed ? parsed.token : null
}

// Driver links may come back relative ('/s/xyz') or absolute. For copy/paste
// the driver needs the absolute form.
export function resolveLink(link, origin) {
  if (!link) return ''
  if (typeof link === 'object') link = link.path || (link.token ? '/s/' + link.token : '')
  if (!link) return ''
  if (/^https?:\/\//i.test(link)) return link
  const base = origin || (typeof window !== 'undefined' ? window.location.origin : '')
  // Static shell is served at /survey/?t=TOKEN; canonical /s/TOKEN needs
  // the Next host, so copyable links use the shell form that works today.
  const m = String(link).match(/^\/?s\/([^/?#]+)$/)
  const path = m ? '/survey/?t=' + m[1] : (link.startsWith('/') ? link : '/' + link)
  if (!base) return path
  return base.replace(/\/$/, '') + path
}

// ---------------------------------------------------------------------------
// Formatting helpers (pure)
// ---------------------------------------------------------------------------

function num(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function formatLaneMiles(value) {
  const n = num(value, NaN)
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' lane-mi'
}

export function formatGb(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = num(value, NaN)
  if (!Number.isFinite(n)) return '—'
  return (Math.round(n * 10) / 10).toLocaleString('en-US') + ' GB free'
}

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '—'
  const n = num(value, NaN)
  if (!Number.isFinite(n)) return '—'
  const decimals = Number.isInteger(n) ? 0 : 2
  return '$' + n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Accepts 'YYYY-MM-DD' (treated as a local calendar date, no timezone shift)
// or a full ISO timestamp. Returns e.g. 'Jan 5, 2027', or '—' if unusable.
export function formatDate(value) {
  if (!value) return '—'
  const str = String(value)
  const dateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (dateOnly && !str.includes('T')) {
    const month = MONTHS[Number(dateOnly[2]) - 1]
    if (!month) return '—'
    return month + ' ' + Number(dateOnly[3]) + ', ' + dateOnly[1]
  }
  const d = new Date(str)
  if (Number.isNaN(d.getTime())) return '—'
  return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear()
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(String(value))
  if (Number.isNaN(d.getTime())) return formatDate(value)
  let hours = d.getHours()
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return formatDate(value) + ', ' + hours + ':' + minutes + ' ' + ampm
}

// Honest coverage: clean and low-quality are reported separately and never
// merged into one flattering number. Percentages are computed from the
// lane-mile figures rather than trusting a precomputed pct, so the bar and
// the numbers always agree.
export function coverageSummary(coverage) {
  const c = coverage || {}
  const total = Math.max(num(c.total_lane_mi), 0)
  const clean = Math.min(Math.max(num(c.covered_clean ?? c.covered_clean_lane_mi), 0), total || Infinity)
  const low = Math.max(num(c.covered_low_quality ?? c.covered_low_quality_lane_mi), 0)
  const remaining = c.remaining === null || c.remaining === undefined
    ? Math.max(total - clean - low, 0)
    : Math.max(num(c.remaining ?? c.remaining_lane_mi), 0)
  const pctOf = (part) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0)
  return {
    total,
    clean,
    lowQuality: low,
    remaining,
    cleanPct: pctOf(clean),
    lowQualityPct: pctOf(low),
    remainingPct: pctOf(remaining),
    hasData: total > 0,
    headline: total > 0
      ? formatLaneMiles(clean) + ' of ' + formatLaneMiles(total) +
        ' covered cleanly (' + pctOf(clean) + '%)'
      : 'No coverage yet',
  }
}

// Weather day -> 'good' | 'ok' | 'bad' | 'unknown' for colouring the strip.
// Score may arrive as 0..1 or 0..100; the label wins when it clearly says
// rain/snow/fog (no-record weather) or overcast (ideal diffuse light).
export function weatherTone(day) {
  if (!day) return 'unknown'
  const label = String(day.label || '').toLowerCase()
  if (/(rain|drizzle|snow|fog|storm|shower)/.test(label)) return 'bad'
  if (/(overcast|cloudy|diffuse)/.test(label)) return 'good'
  if (day.score === null || day.score === undefined) return label ? 'ok' : 'unknown'
  let score = num(day.score, NaN)
  if (!Number.isFinite(score)) return 'unknown'
  if (score > 1) score = score / 100
  if (score >= 0.7) return 'good'
  if (score >= 0.4) return 'ok'
  return 'bad'
}

// Freshness may be a ready-made string or an object; render either plainly.
export function formatFreshness(freshness) {
  if (!freshness) return ''
  if (typeof freshness === 'string') return freshness
  const parts = []
  if (freshness.survey_date) parts.push('Surveyed ' + formatDate(freshness.survey_date))
  if (freshness.defect_count !== null && freshness.defect_count !== undefined) {
    parts.push(num(freshness.defect_count).toLocaleString('en-US') + ' defects')
  }
  if (freshness.generated_at) parts.push('Plan generated ' + formatDateTime(freshness.generated_at))
  return parts.join(' · ')
}

// Why is a plan empty? Returns null when there are rows, otherwise one of
// 'budget' | 'no_defects' | 'no_survey' | 'empty' so the page can show the
// matching one-sentence empty state instead of a blank table.
export function planEmptyKind(plan) {
  if (!plan) return 'empty'
  const rows = Array.isArray(plan.rows) ? plan.rows : []
  if (rows.length > 0) return null
  const reason = String(plan.empty_reason || '').toLowerCase()
  if (reason.includes('budget')) return 'budget'
  if (reason.includes('defect')) return 'no_defects'
  if (reason.includes('survey')) return 'no_survey'
  if (plan.defect_count === 0) return 'no_defects'
  const budget = plan.budget === null || plan.budget === undefined ? null : num(plan.budget, NaN)
  const cheapest = plan.cheapest_meaningful_cost
  if (budget !== null && Number.isFinite(budget) &&
      cheapest !== null && cheapest !== undefined && num(cheapest) > budget) {
    return 'budget'
  }
  if (budget !== null && Number.isFinite(budget) && budget <= 0) return 'budget'
  return 'empty'
}

// knobs_changed may be a list of strings or an object of knob -> new value.
export function formatKnobsChanged(knobs) {
  if (!knobs) return []
  if (Array.isArray(knobs)) return knobs.map((k) => String(k)).filter(Boolean)
  if (typeof knobs === 'object') {
    return Object.entries(knobs).map(([key, value]) => key + ': ' + String(value))
  }
  return [String(knobs)]
}

// Cited plan rows from a Q&A answer -> one inline meta line, e.g.
// 'seg-a · seg-c'. Answers render as plain chat replies; no extra UI.
export function formatCitedRows(cited) {
  if (!Array.isArray(cited)) return ''
  return cited.map((r) => (r && r.where) || '').filter(Boolean).join(' · ')
}

// Backend stores plan versions as {result:{rows,total_cost,...}}; the UI
// contract is flat {rows,total,budget,...}. Accept both.
export function normalizePlan(plan) {
  if (!plan) return null
  const result = plan.result || {}
  return { ...plan,
    rows: plan.rows || result.rows || [],
    total: plan.total ?? result.total_cost,
    budget: plan.budget ?? result.budget,
    proven_optimal: plan.proven_optimal ?? result.proven_optimal }
}

// ---------------------------------------------------------------------------
// Network client
// ---------------------------------------------------------------------------

// Console error logging (token stripped from route). The survey shell
// additionally beacons window errors to POST /client-log; see entry.jsx.
function logApiError(kind, url, status) {
  try {
    const route = String(url).replace(/\/s\/[^/?#]+/, '/s/:token').split('?')[0]
    console.error('[civicscan] api ' + kind, { route, status })
  } catch { /* logging must never break the page */ }
}

async function request(fetchImpl, url, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetchImpl(url, {
      method,
      headers: body === undefined
        ? { Accept: 'application/json' }
        : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    logApiError('network', url, 0)
    throw new ApiError(
      'Could not reach the CivicScan server. Check your connection and try again.',
      { status: 0, code: 'network' },
    )
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    logApiError('http', url, response.status)
    const code = (data && data.code) || 'api_error'
    const message = (data && (data.message ||
      (typeof data.error === 'string' && data.error.includes(' ') ? data.error : null))) ||
      (response.status === 410
        ? 'This link has expired.'
        : 'The server returned an error (' + response.status + '). Nothing was changed — try again, and if it keeps happening, send CivicScan a screenshot of this message.')
    throw new ApiError(message, { status: response.status, code })
  }
  return data
}


// Normalize backend survey summary into the shape the pages render.
// Prefilled fields are all optional: county name, road-list status,
// drivers, planner context/budget render when present, honest empty
// states when absent. Backend (directions_handler) returns
// total_lane_mi + coverage.*_lane_mi; earlier contract used
// road_list/coverage.covered_* — accept both.
export function normalizeSurveyResponse(data) {
  if (!data || typeof data !== 'object') return data
  const survey = { ...(data.survey || {}) }
  const cov = survey.coverage || {}
  survey.coverage = {
    total_lane_mi: cov.total_lane_mi ?? survey.total_lane_mi ?? null,
    covered_clean: cov.covered_clean ?? cov.covered_clean_lane_mi ?? 0,
    covered_low_quality: cov.covered_low_quality ?? cov.covered_low_quality_lane_mi ?? 0,
    remaining: cov.remaining ?? cov.remaining_lane_mi ?? null,
    note: cov.note || null,
  }
  if (!survey.road_list && survey.total_lane_mi) {
    survey.road_list = { total: null, matched: null, exceptions: [],
      total_lane_mi: survey.total_lane_mi, status: survey.status || null }
  }
  survey.drivers = (Array.isArray(survey.drivers) ? survey.drivers : []).map(d => ({
    ...d,
    link: typeof d.link === 'string' ? d.link
      : (d.link && (d.link.path || d.link.url)) || d.link_path || null,
  }))
  return { ...data, survey }
}

// PREVIEW-ONLY prefill: token "preview" + query params renders a
// ready-to-go admin page with no backend and no real credential.
// Never a substitute for a minted admin link.
export function previewSurveyResponse(search) {
  const q = new URLSearchParams(search || '')
  const drivers = (q.get('drivers') || '').split(',').filter(Boolean).map((name, i) => ({
    id: 'preview-' + i, name: name.trim(), hours_per_day: Number(q.get('hours')) || 7,
    phone_model: null, free_gb: null, link: null,
  }))
  const laneMi = Number(q.get('lane_mi')) || null
  return normalizeSurveyResponse({
    role: 'admin', preview: true,
    survey: {
      name: q.get('county') || 'Preview county',
      total_lane_mi: laneMi, status: q.get('status') || 'setup',
      road_list: laneMi ? { total: Number(q.get('roads')) || null,
        matched: Number(q.get('matched')) || null, exceptions: [],
        total_lane_mi: laneMi } : null,
      drivers, free_sessions: [], forecast: {},
      coverage: { total_lane_mi: laneMi, covered_clean: 0, covered_low_quality: 0 },
      context_md: q.get('context') || null,
      budget: Number(q.get('budget')) || null,
      advanced: { resolution: '4K', weather_override: false, rain_threshold: 30 },
    },
  })
}

// createDirectionsApi({ token, baseUrl?, fetchImpl? })
// baseUrl defaults to same-origin (''), which is how the site is served.
// fetchImpl is injectable for tests.
export function createDirectionsApi({ token, baseUrl = '', fetchImpl } = {}) {
  if (!token) throw new ApiError('This page needs a survey link — the link in the address bar is incomplete.', { code: 'no_token' })
  const doFetch = fetchImpl || ((...args) => fetch(...args))
  const base = String(baseUrl || '').replace(/\/$/, '')
  const root = base + '/s/' + encodeURIComponent(token)

  return {
    token,

    // GET /s/{token} -> { role, survey: {...} }
    getSurvey() {
      if (token === 'preview') {
        const search = typeof window !== 'undefined' ? window.location.search : ''
        return Promise.resolve(previewSurveyResponse(search))
      }
      return request(doFetch, root).then(normalizeSurveyResponse)
    },

    // POST /s/{admin}/drivers { name, hours_per_day } -> { driver, link }
    addDriver({ name, hours_per_day }) {
      const cleanName = String(name || '').trim()
      if (!cleanName) {
        return Promise.reject(new ApiError('Enter the driver’s name first.', { code: 'validation' }))
      }
      const hours = num(hours_per_day, NaN)
      return request(doFetch, root + '/drivers', {
        method: 'POST',
        body: {
          name: cleanName,
          hours_per_day: Number.isFinite(hours) && hours > 0 ? hours : undefined,
        },
      })
    },

    updateDriver(driverId, patch) {
      return request(doFetch, root + '/drivers/' + encodeURIComponent(driverId),
        { method: 'POST', body: patch || {} })
    },
    probe(payload) {
      return request(doFetch, root + '/probe', { method: 'POST', body: payload || {} })
    },

    // POST /s/{admin}/links/{id}/revoke | /regenerate (regenerating kills the old link)
    revokeLink(driverId) {
      return request(doFetch, root + '/links/' + encodeURIComponent(driverId) + '/revoke', { method: 'POST', body: {} })
    },
    regenerateLink(driverId) {
      return request(doFetch, root + '/links/' + encodeURIComponent(driverId) + '/regenerate', { method: 'POST', body: {} })
    },

    // POST /s/{admin}/plan {} — build/start the survey plan.
    startSurvey() {
      return request(doFetch, root + '/plan', { method: 'POST', body: {} })
    },

    // POST /s/{admin}/advanced { weather_override, rain_threshold, ... }
    updateAdvanced(patch) {
      return request(doFetch, root + '/advanced', { method: 'POST', body: patch || {} })
    },

    // POST /s/{admin}/attach-session { session_folder }
    // Free-recorded sessions are first-class: attaching one to a survey is
    // bookkeeping after the fact, never a gate on recording.
    attachSession(sessionFolder) {
      if (!sessionFolder) {
        return Promise.reject(new ApiError('No session selected to attach.', { code: 'validation' }))
      }
      return request(doFetch, root + '/attach-session', {
        method: 'POST',
        body: { session_folder: sessionFolder },
      })
    },

    // POST /s/{admin}/planner/chat { message } ->
    //   { reply, knobs_changed, plan_version, plan: { rows, total, budget,
    //     proven_optimal, freshness } }
    plannerChat(message) {
      const text = String(message || '').trim()
      if (!text) {
        return Promise.reject(new ApiError('Type a message first.', { code: 'validation' }))
      }
      return request(doFetch, root + '/planner/chat', { method: 'POST', body: { message: text } })
    },

    // Download links (token in path is the credential, same as the page).
    exportUrl(kind) {
      if (kind !== 'csv' && kind !== 'pdf') {
        throw new ApiError('Unknown export type: ' + kind, { code: 'validation' })
      }
      return root + '/planner/export.' + kind
    },
  }
}

export default createDirectionsApi
