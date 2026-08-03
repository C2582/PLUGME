require('dotenv').config();
const { makeWASocket, useMultiFileAuthState } = require('@crysnovax/baileys');
const P = require('pino');
const path = require('path');
const fs = require('fs').promises;
const SessionStore = require('../lib/sessionStore');
const { generateWithMemory } = require('../lib/plogmeModelWrapper');
const { parseFilesFromResponse, createZipBuffer } = require('../lib/projectGenerator');
const { uploadBuffer } = require('../lib/uploadToCdn');
const secureFs = require('../lib/secureFs');

const SESSIONS_DIR = path.resolve('./wa_auth');
const ENC_DIR = path.resolve('./wa_auth_enc');

async function ensureDir(dir) {
  try { await fs.mkdir(dir, { recursive: true }); } catch (e) { }
}

async function startWhatsApp(){
  const encKey = process.env.ENCRYPTION_KEY || '';
  // If encryption key provided, decrypt existing encrypted auth blobs into SESSIONS_DIR
  if (encKey) {
    await ensureDir(ENC_DIR);
    await ensureDir(SESSIONS_DIR);
    await secureFs.decryptDir(ENC_DIR, SESSIONS_DIR, encKey).catch(err => console.warn('decryptDir', err.message));
  }

  const { state, saveCreds } = await useMultiFileAuthState(SESSIONS_DIR);
  const sock = makeWASocket({ printQRInTerminal: true, auth: state, logger: P({ level: 'info' }) });

  // Wrap saveCreds to encrypt after saving
  const wrappedSaveCreds = async () => {
    try {
      await saveCreds();
      if (encKey) {
        await secureFs.encryptDir(SESSIONS_DIR, ENC_DIR, encKey).catch(err => console.warn('encryptDir', err.message));
        // attempt to remove any leftover plaintext files
        // (encryptDir already removes plaintext files)
      }
    } catch (e) {
      console.error('saveCreds wrapped error', e);
    }
  };

  sock.ev.on('creds.update', wrappedSaveCreds);

  sock.ev.on('messages.upsert', async (m) => {
    try {
      const msg = m.messages[0];
      if (!msg || msg.key?.remoteJid === 'status@broadcast') return;
      const from = msg.key.remoteJid;
      const sender = (msg.key.fromMe ? (sock.user && sock.user.id) : (msg.participant || msg.key.remoteJid));
      const text = (msg.message?.conversation || msg.message?.extendedTextMessage?.text || '').toString();

      if (/^PAIR\s+CRYSNOVA(\s+(\S+))?/i.test(text)){
        const match = text.match(/^PAIR\s+CRYSNOVA(?:\s+(\S+))?/i);
        const sessionName = match && match[1] ? match[1] : `plogme-${Date.now()}`;
        const s = await SessionStore.getSessionByName(sessionName);
        if (!s) await SessionStore.createSession({ name: sessionName, platform: 'whatsapp', pairedJid: sender });
        else await SessionStore.setPairedJid(sessionName, sender);
        await sock.sendMessage(from, { text: `✅ Paired session "${sessionName}" to ${sender}` });
        return;
      }

      const sessions = await SessionStore.listSessions();
      for (const s of sessions){
        if (s.pairedJid === sender) {
          const nameCalled = /plogme/i.test(text);
          const isDirect = from === sender && !from.includes('@g.us');
          const isMentioned = (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || []).includes(sock.user?.id);
          if (!isDirect && !nameCalled && !isMentioned) return;

          if (/^\/agent\s+@?([0-9A-Za-z_@.]+)/i.test(text)) {
            const match = text.match(/^\/agent\s+@?([0-9A-Za-z_@.]+)/i);
            const target = match[1];
            const devs = (process.env.DEV_IDS || '').split(',').map(x => x.trim()).filter(Boolean);
            if (!devs.includes(sender)) {
              await sock.sendMessage(from, { text: '✘ You are not authorized to use /agent.' });
              return;
            }
            await sock.sendMessage(from, { text: `Agent mode on. I will reply to ${target}.` });
            return;
          }

          if (/^(generate|create project|build project)/i.test(text)) {
            await sock.sendMessage(from, { text: '⏳ Generating project... (this may take a while)' });
            const resp = await generateWithMemory(sender, text, { type: 'code', memoryLimit: 12 });
            const modelText = resp.response || resp?.responseText || JSON.stringify(resp);
            const files = parseFilesFromResponse(modelText);
            const zipBuf = await createZipBuffer(files);
            const cdnUrl = await uploadBuffer(zipBuf, `${s.name || 'plogme'}-project.zip`, 'application/zip');
            await sock.sendMessage(from, { text: `✅ Project generated: ${cdnUrl}` });
            return;
          }

          await sock.sendMessage(from, { text: '⏳ Thinking...' });
          const res = await generateWithMemory(sender, text, { type: 'ask', memoryLimit: 6 });
          const replyText = res.response || res?.responseText || JSON.stringify(res);
          await sock.sendMessage(from, { text: replyText });
        }
      }
    } catch (err) {
      console.error('WA handler', err);
    }
  });

  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('WhatsApp open');
    if (u.connection === 'close') console.log('WhatsApp closed', u);
  });
}

module.exports = { startWhatsApp };
