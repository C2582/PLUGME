# PLUGME — Telegram & WhatsApp AI assistant

PLUGME is a developer-focused AI assistant that runs on both Telegram and WhatsApp, supports multiple pairing sessions (per-number/account), uses the CRYSNOVA pairing code, stores contextual memory using the plogme-memories worker, and generates/uploaded project ZIPs to the CRYSNOVA CDN.

Features
- Pair a phone/account using the exact pairing phrase: `PAIR CRYSNOVA <sessionName>`
- Auto-replies only to the paired account or when `PLUGME` is mentioned
- Developer-only `/agent @user` command (gate with DEV_IDS)
- Memory integration with https://plogme-memories.crysnova.qzz.io (x-plogme-worker-secret)
- Model integration with Prexzy endpoints (hard-coded)
- Project generation: extracts code blocks, zips output, uploads to CDN https://cdn.crysnovax.link/


Deploy notes

Vercel
- Vercel is suitable only for Telegram webhook mode (serverless HTTP). It is not suitable for running WhatsApp (Baileys) because Baileys requires a persistent WebSocket connection.
- To deploy Telegram webhook on Vercel set `USE_TELEGRAM_WEBHOOK=true` and `TELEGRAM_WEBHOOK_URL` to your Vercel app URL (e.g. https://your-app.vercel.app).
- Add the required env vars in Vercel dashboard: TELEGRAM_BOT_TOKEN, PLOGME_WORKER_SECRET, DEV_IDS, CDN_URL.

Render (recommended for full bot)
- Render or any always-on host is recommended for running both WhatsApp and Telegram together.
- A `render.yaml` and `Dockerfile` are included for one-click deploy to Render.
- Add required env vars in Render: TELEGRAM_BOT_TOKEN, PLOGME_WORKER_SECRET, DEV_IDS, CDN_URL, ENCRYPTION_KEY.

ENCRYPTION_KEY
- ENCRYPTION_KEY is used to encrypt WhatsApp auth blobs at rest.
- Provide a 32-byte key as hex (64 hex chars) or base64. Generate with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- Set ENCRYPTION_KEY in the deployment environment; the app will decrypt encrypted auth blobs into `wa_auth/` before connecting and re-encrypt them after credentials update.

Quick start (local)
1. Clone this repo and checkout branch `plogme/bot-scaffold`
2. Copy `.env.example` to `.env` and set the variables
3. Install deps:
   npm install
4. Run in polling mode (Telegram):
   node index.js

Environment variables (`.env`)
- TELEGRAM_BOT_TOKEN= (your Telegram bot token)
- DEV_IDS= (comma-separated developer IDs, e.g. whatsapp JIDs and telegram numeric IDs)
- MONGODB_URI= (optional — if unset the store falls back to an in-memory/file mode)
- PLOGME_WORKER_SECRET= (secret for plogme-memories; rotate frequently)
- CDN_URL=https://cdn.crysnovax.link/upload
- PREXZY_BASE_URL=https://prexzyapis.com
- ENCRYPTION_KEY= (hex or base64, required to encrypt WA auth blobs)
- USE_TELEGRAM_WEBHOOK=true (optional, for webhook mode)
- TELEGRAM_WEBHOOK_URL=https://your-app.example.com

