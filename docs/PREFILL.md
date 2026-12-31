# Prefilled county admin links

Goal: email a county one admin link; it opens ready-to-go (county name,
road-list/lane-mile status, drivers, planner context, budget prefilled).
Link works until generous expiry (180 days default) or revoke/regenerate.
No login.

## Real path (needs backend deploy — not deployed yet)
`scripts/prefill_county.py` mints it against the directions API:
POST /surveys (bootstrap-token header) -> add drivers -> seed planner
context/budget -> prints admin/view links. See script header for usage.
Road-list PDF parsing endpoint does not exist yet; prefill carries
lane-miles/status, PDF exceptions appear once that endpoint lands.

## Preview-only path (works now, no backend)
`/s/preview?county=Franklin%20County&lane_mi=1204&drivers=A,B&budget=50000`
renders the prefilled admin page from URL params with a clear
"Preview only" banner. Not a credential, not for emailing as a real link.

## API base
Website reads `NEXT_PUBLIC_DIRECTIONS_API_BASE` (empty = same-origin).
Until backend is deployed, real tokens show honest error/empty states,
never fake data.
