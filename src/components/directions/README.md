# CivicScan website pages — link-driven, no login

Admin, planner and read-only view pages for the directions + chat-planner
features, built to the 2026-12-31 design decisions
(`civicscan-design/DESIGN_DECISIONS_2026-12-31.md`). Plain React + `fetch`,
no new dependencies beyond `react`. Written to drop into the
**civicscanwebviewer** repo (no local clone was available when these were
built; conventions mirror the backend repo's React+Vite frontend).

**Recording is never gated by a plan, the weather, or a link.** Free
recording without a plan is first-class: drivers can record anytime, and
uploaded free-recorded sessions show up on the admin page under
"Free-recorded sessions" to be attached to a survey after the fact
(`POST /s/{admin}/attach-session`). Weather, plans and links only organise
work — they never block the camera.

## Files

```
src/pages/SurveyAdmin.jsx   ONE admin page: road list, drivers, weather,
                            forecast, coverage, free sessions, Start, Advanced
src/pages/PlannerChat.jsx   Chat-first planner + plan list, exports, map toggle
src/pages/SurveyView.jsx    Read-only coverage + plan (view link)
src/lib/directionsApi.js    API client + pure helpers (token parsing, coverage
                            maths, formatting) — unit-tested, no React
src/lib/emptyStates.jsx     One-sentence/one-action empty states
src/lib/shared.jsx          Coverage bar, weather strip, plan rows, data hook
src/directions.css          All styles, cs- prefixed (no host-app collisions)
tests/directionsApi.test.mjs  node --test suite for the API client helpers
package.json                ONLY so node --test can import the ES modules —
                            do not copy over the target repo's package.json
```

## Integration

Copy `src/pages/`, `src/lib/` and `src/directions.css` into the repo
(adjust relative imports if your layout differs; pages import
`../directions.css` and `../lib/...`). No new npm dependencies.

Routes — the token in the path is the credential, the API says the role:

| Route | Component | Behaviour |
|---|---|---|
| `/s/:token` | `SurveyAdmin` | `role: 'admin'` → admin page; `role: 'view'` → renders `SurveyView` read-only; `role: 'driver'` → points the driver at the app |
| `/s/:token/plan` | `PlannerChat` | Admin only; non-admin roles get a clear message and a link back to `/s/:token` |

With react-router:

```jsx
import SurveyAdmin from './pages/SurveyAdmin'
import PlannerChat from './pages/PlannerChat'

// inside <Routes>
<Route path="/s/:token" element={<SurveyAdmin />} />
<Route path="/s/:token/plan" element={<PlannerChat />} />
```

Without a router, `parseSurveyPath(window.location.pathname)` from
`directionsApi.js` returns `{ token, page: 'survey' | 'plan' }`.

Pages accept optional props: `token` (defaults to parsing the URL path),
`apiBase` (defaults to same-origin `''`; pass e.g. `'/api'` if the API is
mounted under a prefix), and `SurveyAdmin` accepts `onUploadRoadList`
(see contract gaps). `SurveyView` also accepts a pre-fetched `data` prop.

The server must serve the SPA shell for `/s/*` paths (history fallback),
and the API must be reachable same-origin (or set `apiBase`).

### Token handling

- Token is read from the URL path on every load and **never stored** in
  `localStorage`/`sessionStorage`/cookies — revoking a link really revokes it.
- Because the token is in the URL, serve these pages with
  `Referrer-Policy: no-referrer` (or `same-origin`) and load no third-party
  assets on them, so tokens cannot leak to other origins. The map
  placeholder deliberately loads no external tiles/CDN.
- Export downloads carry the token in the path, same as the page.

## API contract used

```
GET  /s/{token}
     -> { role, survey: {
          name,
          road_list: { total, matched, exceptions[] },
          drivers: [{ id, name, phone_model, free_gb, hours_per_day, link }],
          forecast: { finish_date, weather_days: [{ date, score, label }] },
          coverage: { total_lane_mi, covered_clean, covered_low_quality,
                      remaining, pct },
          free_sessions: [{ session_folder, uploaded_at, lane_mi_estimate }],
          advanced: { weather_override, rain_threshold, ... } } }
POST /s/{admin}/drivers            { name, hours_per_day } -> { driver, link }
POST /s/{admin}/links/{id}/revoke
POST /s/{admin}/links/{id}/regenerate     (kills the old link)
POST /s/{admin}/plan               {}     (Start survey)
POST /s/{admin}/advanced           { weather_override, rain_threshold,
                                     start_point, use_traffic, resolution }
POST /s/{admin}/attach-session     { session_folder }
POST /s/{admin}/planner/chat       { message }
     -> { reply, knobs_changed, plan_version,
          plan: { rows: [{ where, why, treatment, cost, verify_in_field }],
                  total, budget, proven_optimal, freshness } }
GET  /s/{admin}/planner/export.csv | export.pdf    (download links)
Expired link: HTTP 410 { error: 'link_expired', message }
```

Behaviour notes:

- **Honest coverage.** Clean and low-quality lane-miles are always shown
  separately; percentages are computed from the lane-mile figures, not from
  `coverage.pct`, so the bar and numbers cannot disagree. Low-quality
  coverage never counts toward the clean total.
- **Weather.** Day score may be `0..1` or `0..100`; labels like
  rain/drizzle/fog/snow always render as no-record days, overcast as good.
  The Advanced weather override carries the explicit warning that footage
  may be unusable for defect detection and coverage will be marked
  low-quality.
- **Resolution.** 4K default in Advanced, with copy stating it is never
  downgraded silently (short storage shortens the session instead).
- **Errors are loud.** API/network failures show a specific message, keep
  the last loaded data on screen, and offer retry where that makes sense.
  Expired links reassure that recordings already uploaded are safe.
- **Empty states** (one sentence + one action): no road list,
  parsed-with-exceptions, no drivers, expired link, no survey, no defects,
  budget too small (offers the cheapest meaningful plan), and a one-line
  empty state for free-recorded sessions.

## Contract gaps / assumptions to confirm with the backend

1. **Road-list upload endpoint is not in the contract.** The no-road-list
   empty state shows an "Upload road list PDF" button only if the host app
   passes `onUploadRoadList`; otherwise it tells the admin to send the PDF
   to CivicScan. Wire the real upload when the endpoint exists.
2. **View-link plan.** `GET /s/{token}` has no plan field in the contract,
   but the view page must show the plan. `SurveyView` renders
   `survey.plan` (or top-level `plan`) if present, else says no plan is
   published yet. Backend: include the current published plan in the GET
   response for view/admin roles, same shape as the planner chat plan.
3. **Advanced field names** beyond `weather_override`/`rain_threshold`
   (`start_point`, `use_traffic`, `resolution`) are this client's guess —
   rename in `SurveyAdmin.jsx` + here if the backend chose differently.
   `rain_threshold` is shown as a percent; if the API returns a fraction
   (0.3) the form converts for display and saves back as a fraction.
4. **Planner map coordinates.** Rows may optionally carry `coords` /
   `segment_coords` / `lat`+`lng`; the Show-map placeholder lists them with
   a simple scatter, and says plainly when coordinates are absent. Swap in
   the real map component when ready.
5. **Plan empty reason.** If the planner returns zero rows, the page picks
   the empty state from `plan.empty_reason` (`budget…` / `…defect…` /
   `…survey…`), `defect_count: 0`, or `cheapest_meaningful_cost > budget`
   when present; otherwise a generic "empty plan, try rephrasing" message.
6. `knobs_changed` may be a list of strings or an object; `freshness` may be
   a string or `{ survey_date, defect_count, generated_at }`. Both render.

## Tests

```
cd website
node --test "tests/*.test.mjs"     # or: npm test
```

17 tests: token/path parsing, coverage maths (clean vs low-quality),
weather tone, freshness/knobs formatting, plan empty-state selection, and
the client itself against a fake `fetch` (URL building + token encoding,
attach-session body, 410 expired-link handling, loud server/network
errors). JSX was additionally syntax-checked and server-render smoke-tested
with Babel + React from a sibling install (no esbuild available offline);
the admin/planner loaded states need a real browser + API to exercise
end-to-end, which has not been done yet.
