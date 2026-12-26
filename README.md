# Clarity Lab (`theclaritylab.github.io`)

Static website, Editorial Field Guide design system, and early-access waitlist system for **Clarity Lab** across three educational labs:

- **Relationship Clarity Lab** (`/relationship/`) — communication, boundaries, heartbreak, trust, and steady love.
- **Health Clarity Lab** (`/health/`) — evidence-informed education on sleep, daily energy, and sustainable routines.
- **Finance Clarity Lab** (`/finance/`) — cash flow, safety buffers, budgeting, and calmer financial decisions.

Live URL: https://theclaritylab.github.io/

## Social Bio Deep-Links (`?lane=` + UTM Attribution)

Waitlist forms support case-insensitive `?lane=relationship|health|finance|all` pre-selection (persisted in `sessionStorage` across `/` and `/product/`) and capture `utm_source`, `utm_medium`, and `utm_campaign` into Google Sheets. Immediately after signup, `/thank-you/` opens the subscriber's matching **Starter Field Note** (with tabs to read all three labs).

Ready-to-paste bio URLs for each active channel:

| Brand / Channel | Bio URL |
| --- | --- |
| **Relationship — YouTube** | `https://theclaritylab.github.io/relationship/?lane=relationship&utm_source=youtube&utm_medium=bio&utm_campaign=waitlist#relationship-waitlist` |
| **Relationship — Instagram** | `https://theclaritylab.github.io/relationship/?lane=relationship&utm_source=instagram&utm_medium=bio&utm_campaign=waitlist#relationship-waitlist` |
| **Relationship — TikTok** | `https://theclaritylab.github.io/relationship/?lane=relationship&utm_source=tiktok&utm_medium=bio&utm_campaign=waitlist#relationship-waitlist` |
| **Relationship — Facebook** | `https://theclaritylab.github.io/relationship/?lane=relationship&utm_source=facebook&utm_medium=bio&utm_campaign=waitlist#relationship-waitlist` |
| **Health — YouTube** | `https://theclaritylab.github.io/health/?lane=health&utm_source=youtube&utm_medium=bio&utm_campaign=waitlist#health-waitlist` |
| **Health — Instagram** | `https://theclaritylab.github.io/health/?lane=health&utm_source=instagram&utm_medium=bio&utm_campaign=waitlist#health-waitlist` |
| **Health — TikTok** | `https://theclaritylab.github.io/health/?lane=health&utm_source=tiktok&utm_medium=bio&utm_campaign=waitlist#health-waitlist` |
| **Finance — General Bio** | `https://theclaritylab.github.io/finance/?lane=finance&utm_source=social&utm_medium=bio&utm_campaign=waitlist#finance-waitlist` |
| **Mother Brand — All Labs** | `https://theclaritylab.github.io/?lane=all&utm_source=social&utm_medium=bio&utm_campaign=waitlist#waitlist` |

## Architecture

- **Frontend:** Vanilla HTML5, responsive CSS (`styles.css`), and progressive JavaScript (`script.js`) hosted on GitHub Pages.
- **Assets:** Normalized transparent WebP emblems (`*.webp`) with resized PNG fallbacks (`*.png`), plus `favicon-32.png` and `apple-touch-icon.png`.
- **Waitlist Backend:** Google Apps Script Web App (`server/waitlist-apps-script.gs`) accepting `application/x-www-form-urlencoded` POST requests with honeypot spam filtering, spreadsheet formula-injection escaping, UTM attribution capture, and automatic per-email lane deduplication/merging into the `Waitlist` tab of **The Clarity Lab** Google Sheet.
- **Future Commercial Launch Stubs (`server/`):** Reference Node/serverless templates (`bachs-webhook.js`, `email-delivery.js`, `meta-capi.js`) and `.env.example` for deploying post-payment webhook verification and digital product delivery on a serverless runtime (e.g., Cloudflare Workers, Netlify, or Vercel). Never place secret keys in frontend files.
