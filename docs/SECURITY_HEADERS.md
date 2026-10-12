# Security Headers Reference

Both `public/_headers` (Cloudflare Pages / Netlify) and `vercel.json` (Vercel) ship the HTTP response headers below:

| Header | Configured Value | Purpose |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto: https://wa.me; object-src 'none'; upgrade-insecure-requests` | Blocks external scripts, inline scripts, plugins (`object-src 'none'`), and iframe embedding (`frame-ancestors 'none'`). Uses `'unsafe-inline'` in `style-src` strictly because GSAP/Lenis animate inline CSS transforms and element dimensions. Append the backend API origin to `connect-src` once `VITE_API_BASE_URL` is deployed (and `https://challenges.cloudflare.com` to `script-src`/`frame-src` only when Turnstile is enabled). |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Forces HTTPS across the domain and subdomains for 2 years. |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME type sniffing. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Sends full path only to same-origin requests; sends origin only across HTTPS origins. |
| `Permissions-Policy` | `accelerometer=(), autoplay=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()` | Disables sensitive browser hardware APIs not used by this brochure/enquiry site. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates the top-level browsing context from cross-origin windows. |
| `X-Frame-Options` | `DENY` | Legacy clickjacking defense complementing `frame-ancestors 'none'`. |
