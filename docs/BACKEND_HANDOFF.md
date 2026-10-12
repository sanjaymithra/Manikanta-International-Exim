# Backend Handoff Guide

## Overview
This frontend is designed to run standalone (using `mockAdapter` + sanitized `mailto:` / WhatsApp links) or connect seamlessly to a REST API once deployed.

## Environment Variables (`VITE_*`)
Copy `.env.example` to `.env.local` locally or configure via hosting dashboard:

| Variable | Public? | Effect |
|---|---|---|
| `VITE_SITE_URL` | Yes | Canonical domain used in metadata references (default `https://manikantainternationalexim.com`). |
| `VITE_API_BASE_URL` | Yes | When unset, `src/api/enquiries.ts` uses `mockAdapter` and `src/content/products.ts` uses the local catalog. When set (e.g. `https://api.manikantainternationalexim.com`), switches cleanly to `httpAdapter` and remote catalog fetch with automatic fallback. |
| `VITE_TURNSTILE_SITE_KEY` | Yes | Public Cloudflare Turnstile widget site key. Slot remains hidden/disabled until populated. |
| `VITE_MAINTENANCE_MODE` | Yes | Set `"true"` to show the branded Maintenance screen cleanly without taking DNS down. |

> **Critical rule:** Never store API secrets, database URLs, SMTP credentials, Turnstile secret keys, or private tokens in any `VITE_*` variable. `scripts/check-env.mjs` rejects secret-looking names before build.

## Pre-Launch Legal Gate
Before production deployment, open `src/content/legal.ts`, confirm every required Indian EXIM identifier from the business owner (entity constitution, full street address, IEC, GSTIN, APEDA RCMC, business hours, Grievance Officer name), change `verified: false` → `true`, and build via:

```sh
npm run build:prod
```

`npm run build:prod` blocks compilation if any required identifier remains unverified.

## Deployment Checklist
- [ ] Configure `VITE_API_BASE_URL` (optional) and `VITE_TURNSTILE_SITE_KEY` (optional) in Cloudflare Pages / Netlify / Vercel.
- [ ] Append API origin to `connect-src` in `public/_headers` and `vercel.json` (and `https://challenges.cloudflare.com` to `script-src`/`frame-src` if Turnstile is active).
- [ ] Verify SPA rewrite routing (`public/_redirects` on Netlify/Cloudflare, `vercel.json` `rewrites` on Vercel).
- [ ] Confirm `/robots.txt`, `/sitemap.xml`, and `/.well-known/security.txt` serve HTTP `200` on production.
- [ ] Run `npm run verify` cleanly against final configuration.
