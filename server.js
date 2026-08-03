const express = require('express');
const { createTelegramBot } = require('./connectors/telegram');

async function startServer() {
  const app = express();
  app.use(express.json());

  const bot = createTelegramBot();
  const webhookPath = '/telegram/webhook';

  app.post(webhookPath, (req, res, next) => {
    // Telegraf provides a middleware; use webhookCallback
    const cb = bot.webhookCallback(webhookPath);
    return cb(req, res, next);
  });

  const port = process.env.PORT || 3000;
  app.get('/health', (req, res) => res.json({ ok: true }));

  // set webhook if TELEGRAM_WEBHOOK_URL provided
  const publicUrl = process.env.TELEGRAM_WEBHOOK_URL || '';
  if (publicUrl) {
    const full = publicUrl.replace(/\/$/, '') + webhookPath;
    bot.telegram.setWebhook(full).then(() => console.log('Telegram webhook set to', full)).catch(err => console.warn('setWebhook failed', err.message));
  }

  app.listen(port, () => console.log('Webhook server listening on', port));
}

module.exports = { startServer };
