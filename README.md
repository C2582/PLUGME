# PLUGME — Telegram & WhatsApp AI assistant

PLUGME is a developer-focused AI assistant that runs on both Telegram and WhatsApp, supports multiple pairing sessions (per-number/account), uses the CRYSNOVA pairing code, stores contextual memory using the plogme-memories worker, and generates/uploaded project ZIPs to the CRYSNOVA CDN.

Features
- Pair a phone/account using the exact pairing phrase: `PAIR CRYSNOVA <sessionName>`
- Auto-replies only to the paired account or when `PLUGME` is mentioned
- Developer-only `/agent @user` command (gate with DEV_IDS)
- Memory integration with https://plogme-memories.crysnova.qzz.io (x-plogme-worker-secret)
- Model integration with Prexzy endpoints (hard-coded)
- Project generation: extracts code blocks, zips output, uploads to CDN https://cdn.crysnovax.link/

Quick start (local)
1. Clone this repo and checkout branch `plogme/bot-scaffold`
2. Copy `.env.example` to `.env` and set the variables
3. Install deps:
   npm install
4. Start:
   node index.js

Environment variables (`.env`)
- TELEGRAM_BOT_TOKEN= (your Telegram bot token)
- DEV_IDS= (comma-separated developer IDs, e.g. whatsapp JIDs and telegram numeric IDs)
- MONGODB_URI= (optional — if unset the store falls back to an in-memory/file mode)
- PLOGME_WORKER_SECRET= (secret for plogme-memories; rotate frequently)
- CDN_URL=https://cdn.crysnovax.link/upload
- PREXZY_BASE_URL=https://prexzyapis.com
- ENCRYPTION_KEY= (for encrypting WA auth files; recommended)

Pairing (WhatsApp)
- Send message to bot: `PAIR CRYSNOVA my-session`
- The sender JID will be associated with session `my-session` and only that account will receive auto-replies (unless PLUGME is mentioned).

Project generation
- Trigger generation by sending messages starting with: `generate`, `create project`, or `build project`.
- PLUGME will parse returned code blocks, zip them, upload to the CDN and return the raw link.

Deploy
- Vercel: Use the Node.js deployment and set environment variables in the Vercel dashboard. (This repo is written to run in a long-running Node process; verify the hosting platform supports persistent connections for Baileys.)
- Render: Create a Web Service, provide environment variables, and run `node index.js`.
- pxxl / other platforms: standard Node deploy.

Security notes
- Do NOT commit secrets to the repo. Use the platform secret/ENV features.
- Rotate PLOGME_WORKER_SECRET if it was exposed publicly.
- `wa_auth/` is gitignored; WhatsApp auth files must be kept safe.

