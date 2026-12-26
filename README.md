# Clarity Lab (`theclaritylab.github.io`)

Static website and early-access waitlist system for **Clarity Lab** across three educational lanes:

- **Relationship Clarity Lab** (`/relationship/`) — communication, boundaries, heartbreak, trust, and healthy love.
- **Health Clarity Lab** (`/health/`) — evidence-informed education on sleep, daily energy, and sustainable living.
- **Finance Clarity Lab** (`/finance/`) — calm budgeting, saving, and steadier money decisions.

Live URL: https://theclaritylab.github.io/

## Architecture

- **Frontend:** Vanilla HTML5, responsive mobile-first CSS (`styles.css`), and progressive JavaScript (`script.js`) hosted on GitHub Pages.
- **Assets:** Lightweight WebP logos (`*.webp`) with resized PNG fallbacks (`*.png`, also used for absolute Open Graph social previews), plus `favicon-32.png` and `apple-touch-icon.png`.
- **Waitlist Backend:** Google Apps Script Web App (`server/waitlist-apps-script.gs`) accepting `application/x-www-form-urlencoded` POST requests with honeypot spam filtering, spreadsheet formula-injection escaping, UTM attribution capture, and automatic per-email lane deduplication/merging into the `Waitlist` tab of **The Clarity Lab** Google Sheet.
- **Future Commercial Launch Stubs (`server/`):** Reference Node/serverless templates (`bachs-webhook.js`, `email-delivery.js`, `meta-capi.js`) and `.env.example` for deploying post-payment webhook verification and digital product delivery on a serverless runtime (e.g., Cloudflare Workers, Netlify, or Vercel). Never place secret keys in frontend files.
