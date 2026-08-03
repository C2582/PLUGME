const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const ALGO = 'aes-256-gcm';

function normalizeKey(key) {
  if (!key) throw new Error('ENCRYPTION_KEY not set');
  // Accept hex (64 chars) or base64
  if (/^[0-9a-fA-F]{64}$/.test(key)) return Buffer.from(key, 'hex');
  return Buffer.from(key, 'base64');
}

async function ensureDir(dir) {
  try { await fs.mkdir(dir, { recursive: true }); } catch (e) { }
}

async function encryptFileBuffer(keyBuf, buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

async function decryptFileBuffer(keyBuf, b64) {
  const input = Buffer.from(b64, 'base64');
  const iv = input.slice(0, 12);
  const tag = input.slice(12, 28);
  const encrypted = input.slice(28);
  const decipher = crypto.createDecipheriv(ALGO, keyBuf, iv);
  decipher.setAuthTag(tag);
  const out = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return out;
}

async function encryptDir(plainDir, outDir, key) {
  const keyBuf = normalizeKey(key);
  await ensureDir(outDir);
  try {
    const files = await fs.readdir(plainDir);
    for (const f of files) {
      const full = path.join(plainDir, f);
      const stat = await fs.stat(full);
      if (!stat.isFile()) continue;
      const buf = await fs.readFile(full);
      const enc = await encryptFileBuffer(keyBuf, buf);
      const outPath = path.join(outDir, f + '.enc');
      await fs.writeFile(outPath, enc, { encoding: 'utf8' });
      // remove plaintext file
      await fs.unlink(full).catch(() => {});
    }
  } catch (e) {
    // ignore if dir doesn't exist
  }
}

async function decryptDir(encDir, outDir, key) {
  const keyBuf = normalizeKey(key);
  await ensureDir(outDir);
  try {
    const files = await fs.readdir(encDir);
    for (const f of files) {
      if (!f.endsWith('.enc')) continue;
      const encPath = path.join(encDir, f);
      const b64 = await fs.readFile(encPath, { encoding: 'utf8' });
      const buf = await decryptFileBuffer(keyBuf, b64);
      const origName = f.slice(0, -4);
      const outPath = path.join(outDir, origName);
      await fs.writeFile(outPath, buf);
    }
  } catch (e) {
    // ignore if dir doesn't exist
  }
}

module.exports = { encryptDir, decryptDir };
