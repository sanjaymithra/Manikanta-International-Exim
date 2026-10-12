# Legal & Regulatory Review Note

All legal notices, privacy policy text (Digital Personal Data Protection Act, 2023 / Information Technology Act, 2000), terms of use, trade disclaimers, and accessibility statements included in this repository are **structured draft templates to be reviewed by a qualified Indian legal professional before launch**.

## Pre-Launch Verification Steps
1. Obtain confirmed statutory identifiers from the business owner for every unverified field in `src/content/legal.ts`.
2. Populate each confirmed `value` and flip `verified: true`.
3. Never publish Bank AD code or PAN publicly (kept under the trade-document-on-request policy).
4. Run `npm run check:legal` and `npm run build:prod` to confirm the legal gate passes cleanly prior to production release.
