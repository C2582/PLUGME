require('dotenv').config();
const SessionStore = require('./lib/sessionStore');
const { startWhatsApp } = require('./connectors/whatsapp');
const { startTelegram } = require('./connectors/telegram');

async function main() {
  // Connect session store (MongoDB) if configured
  const mongoUri = process.env.MONGODB_URI || '';
  if (mongoUri) {
    await SessionStore.connect(mongoUri);
  } else {
    // SessionStore will fallback to in-memory/file store if not connected
    console.log('MONGODB_URI not set — running with fallback session store');
  }

  // Start connectors (WhatsApp + Telegram)
  startWhatsApp().catch(err => console.error('WhatsApp failed to start:', err));
  startTelegram().catch(err => console.error('Telegram failed to start:', err));

  console.log('PLUGME running (WhatsApp + Telegram)');
}

main().catch(err => {
  console.error('Fatal error starting PLUGME:', err);
  process.exit(1);
});
