#!/usr/bin/env python3
"""Mint a prefilled county admin link (ready to email).

READY TO RUN once the directions backend is deployed (not yet deployed
as of 2026-12-31). Creates the survey with county name / lane-miles /
location, adds drivers, sets Advanced, and seeds planner context+budget
via an initial planner chat, then prints the admin + view links.
Admin link works until generous expiry (backend default 180 days) or
revoke/regenerate.

Usage:
  DIRECTIONS_API_BASE=https://<api> BOOTSTRAP_TOKEN=... \
  python3 scripts/prefill_county.py --county "Franklin County" \
    --lane-mi 1204 --lat 46.2 --lon -119.1 \
    --driver "A Driver:7" --driver "B Driver:7" \
    --budget 50000 --context-file agency_context.md \
    --site-base https://<website>
Bootstrap token comes from env only, never argv/git.
"""
import argparse, json, os, sys, urllib.request

def call(base, method, path, body=None, headers=None):
    req = urllib.request.Request(base.rstrip('/') + path, method=method,
        data=json.dumps(body or {}).encode() if method != 'GET' else None,
        headers={'content-type': 'application/json', **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read() or b'{}')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--county', required=True)
    ap.add_argument('--lane-mi', type=float)
    ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--driver', action='append', default=[], help='"Name:hours_per_day"')
    ap.add_argument('--budget', type=float)
    ap.add_argument('--context-file')
    ap.add_argument('--expiry-days', type=int, default=180)
    ap.add_argument('--site-base', default=os.environ.get('SITE_BASE', ''))
    a = ap.parse_args()
    base = os.environ.get('DIRECTIONS_API_BASE')
    boot = os.environ.get('BOOTSTRAP_TOKEN')
    if not base or not boot:
        sys.exit('Set DIRECTIONS_API_BASE and BOOTSTRAP_TOKEN env (backend must be deployed first).')
    created = call(base, 'POST', '/surveys',
        {'name': a.county, 'total_lane_mi': a.lane_mi, 'lat': a.lat, 'lon': a.lon,
         'expiry_days': a.expiry_days},
        {'x-bootstrap-token': boot})
    admin = created['admin_link']['token']; view = created['view_link']['token']
    for spec in a.driver:
        name, _, hours = spec.partition(':')
        out = call(base, 'POST', f'/s/{admin}/drivers',
                   {'name': name.strip(), 'hours_per_day': float(hours or 7)})
        print('driver', name.strip(), 'link path:', (out.get('link') or {}).get('path') or out.get('link'))
    context = open(a.context_file).read() if a.context_file else ''
    if a.budget:
        context = (context + f'\nbudget: {a.budget:.0f}\n').strip()
    if context:
        # Seeds context_md + first plan version; county opens planner ready.
        call(base, 'POST', f'/s/{admin}/planner/chat',
             {'message': 'Initial plan from prefilled context.', 'context_md': context})
    site = a.site_base.rstrip('/')
    print('ADMIN LINK (email this):', f'{site}/s/{admin}' if site else f'/s/{admin}')
    print('VIEW LINK:', f'{site}/s/{view}' if site else f'/s/{view}')
    print('Tokens shown once; only hashes stored server-side. Expires in', a.expiry_days, 'days or on revoke.')

if __name__ == '__main__':
    main()
