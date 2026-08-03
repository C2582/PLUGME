require('dotenv').config();
const SessionStore = require('./lib/sessionStore');
const { startWhatsApp } = require('./connectors/whatsapp');
const { startTelegram, createTelegramBot } = require('./connectors/telegram');
const { startServer } = require('./server');

async function main() {
  const mongoUri = process.env.MONGODB_URI || '';
  if (mongoUri) {
    await SessionStore.connect(mongoUri);
  } else {
    console.log('MONGODB_URI not set — running with fallback session store');
  }

  // Start WhatsApp (requires persistent host)
  startWhatsApp().catch(err => console.error('WhatsApp failed to start:', err));

  const useWebhook = (process.env.USE_TELEGRAM_WEBHOOK || '').toLowerCase() === 'true';
  if (useWebhook) {
    // Start express server that mounts Telegram webhook handler
    startServer().catch(err => console.error('Server failed to start:', err));
  } else {
    // Start Telegram in polling mode
    startTelegram().catch(err => console.error('Telegram failed to start:', err));
  }

  console.log('PLUGME running (WhatsApp + Telegram)');
}

main().catch(err => {
  console.error('Fatal error starting PLUGME:', err);
  process.exit(1);
});
