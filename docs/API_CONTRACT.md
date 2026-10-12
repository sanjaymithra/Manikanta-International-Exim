# Backend API Contract

This document defines the HTTP interface consumed by `src/api/client.ts`, `src/api/enquiries.ts`, and `src/content/products.ts` when `VITE_API_BASE_URL` is set.

## Base URL & Transport
- Origin configured via `VITE_API_BASE_URL` (HTTPS required in production, no trailing slash).
- Browser calls omit credentials (`credentials: 'omit'`) and set `Accept: application/json` (`Content-Type: application/json` for `POST`).
- Timeout: `10000 ms` per request. Retries apply **only** to idempotent `GET` endpoints (max 2 retries); `POST` never auto-retries.

---

## Endpoints

### 1. Submit B2B Trade Enquiry
`POST /api/v1/enquiries`

#### Request Body (`application/json`)
Matches `EnquiryPayloadSchema` in `src/schemas/enquiry.ts`:

```json
{
  "company": "Apex Foods LLC",
  "country": "United Arab Emirates",
  "email": "procurement@example.com",
  "phone": "+971 50 000 0000",
  "products": ["Premium Teja Dry Red Chilli", "G9 Banana"],
  "quantity": "2 x 40 ft FCL",
  "message": "Interested in export packing options.",
  "turnstileResponse": "optional-turnstile-token-when-enabled"
}
```

| Field | Constraints | Personal Data (DPDP Act 2023) |
|---|---|---|
| `company` | Required string, 2–120 chars | Business identifier |
| `country` | Required string, 2–80 chars, `^[A-Za-z0-9\s.,'()-]+$` | Destination region |
| `email` | Optional string (validated email), max 160 chars | **Yes — personal contact data** |
| `phone` | Optional string (`^\+?[0-9\s()-]{6,24}$`), max 32 chars | **Yes — personal contact data** |
| `products` | Required non-empty array of 1–12 valid catalog names | Non-personal |
| `quantity` | Required string, 1–80 chars | Non-personal |
| `message` | Optional sanitized text, max 1,500 chars | May include personal contact notes |
| `turnstileResponse` | Optional string, max 2,048 chars (verify server-side when enabled) | Anti-bot verification signal |

#### Success Response (`201 Created` or `200 OK`)
```json
{
  "ok": true,
  "referenceId": "MIE-2026-000142",
  "message": "Enquiry received. Our export desk will respond from info@manikantainternationalexim.com."
}
```

#### Error Responses
Never expose raw stack traces or database internals. Return:
```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "message": "Please review your enquiry details and try again."
}
```
- `400 Bad Request` / `422 Unprocessable Entity`: Invalid payload or failed Turnstile check.
- `429 Too Many Requests`: Rate limit exceeded (recommended: max 5 requests / 15 min / IP, `Retry-After` header).
- `500 Internal Server Error`: Unexpected server error (frontend triggers mailto/WhatsApp fallback cleanly).

---

### 2. List Product Catalog (Optional Remote Override)
`GET /api/v1/products`

#### Success Response (`200 OK`)
JSON array validated against `ProductListSchema` in `src/schemas/product.ts`:

```json
[
  {
    "code": "P-001",
    "name": "Premium Teja Dry Red Chilli",
    "category": "Dried chilli",
    "image": "/product-images/teja-chilli.webp",
    "featured": true,
    "sourcing": "Guntur, Andhra Pradesh",
    "port": "Visakhapatnam",
    "fcl": ["20 ft FCL", "40 ft FCL"]
  }
]
```

*(Note: Keep sourcing, port, and FCL fields strictly scoped to confirmed products; leave omitted for products pending specification per enquiry.)*

---

## Security & Platform Expectations

1. **CORS:** Allow **only** the deployed frontend origin (`https://manikantainternationalexim.com` + preview hosts as needed), allowing `GET`, `POST`, `OPTIONS`, `Content-Type`, and `Accept`. Do not return `Access-Control-Allow-Origin: *` paired with credentials.
2. **CSRF:** Frontend sends stateless `application/json` without cookies (`credentials: 'omit'`). If session cookies are later introduced, enforce `SameSite=Lax`/`Strict` plus CSRF tokens.
3. **CAPTCHA Verification:** Verify `turnstileResponse` against Cloudflare Siteverify (`https://challenges.cloudflare.com/turnstile/v0/siteverify`) using the server-side **secret** key (never exposed in `VITE_*`).
4. **Rate Limiting & Sanitization:** Re-validate every field server-side (length limits, strip HTML/CRLF header injections before passing fields to SMTP/mailers).
5. **CSP Update:** Once the backend domain is live, append the API origin to `connect-src` in `public/_headers` and `vercel.json`.
