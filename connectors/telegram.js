const { Telegraf } = require('telegraf');
const SessionStore = require('../lib/sessionStore');
const { generateWithMemory } = require('../lib/plogmeModelWrapper');
const { parseFilesFromResponse, createZipBuffer } = require('../lib/projectGenerator');
const { uploadBuffer } = require('../lib/uploadToCdn');

function createTelegramBot(){
  const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
  bot.start((ctx) => ctx.reply('PLUGME assistant online.'));

  bot.command('pair', async (ctx) => {
    const parts = (ctx.message.text || '').split(/\s+/);
    const sessionName = parts[1] || `plogme-tg-${ctx.from.id}`;
    await SessionStore.createSession({ name: sessionName, platform: 'telegram', pairedJid: `telegram:${ctx.from.id}` });
    ctx.reply(`✅ Paired session "${sessionName}" to your Telegram id`);
  });

  bot.command('agent', async (ctx) => {
    const text = ctx.message.text || '';
    const match = text.match(/^\/agent\s+@?([^\s]+)/i);
    if (!match) return ctx.reply('Usage: /agent @username');
    const target = match[1];
    const devs = (process.env.DEV_IDS || '').split(',').map(x => x.trim()).filter(Boolean);
    if (!devs.includes(String(ctx.from.id))) return ctx.reply('✘ Not authorized');
    ctx.reply(`Agent will reply to ${target}`);
  });

  bot.on('text', async (ctx) => {
    const text = ctx.message.text || '';
    const accountId = `telegram:${ctx.from.id}`;
    const s = await SessionStore.getSessionByName(`plogme-tg-${ctx.from.id}`) || await SessionStore.getSessionByName('default');
    const isCalled = /plogme/i.test(text) || (ctx.message.entities || []).some(e => e.type === 'mention' && ctx.message.text.slice(e.offset, e.offset + e.length).toLowerCase().includes('plogme'));
    if (!isCalled) return;

    if (/^(generate|create project|build project)/i.test(text)) {
      await ctx.reply('⏳ Generating project...');
      const resp = await generateWithMemory(accountId, text, { type: 'code', memoryLimit: 12 });
      const modelText = resp.response || resp?.responseText || JSON.stringify(resp);
      const files = parseFilesFromResponse(modelText);
      const zipBuf = await createZipBuffer(files);
      const cdnUrl = await uploadBuffer(zipBuf, `${s?.name || 'plogme'}-project.zip`, 'application/zip');
      ctx.reply(`✅ Project generated: ${cdnUrl}`);
      return;
    }

    await ctx.reply('⏳ Thinking...');
    const res = await generateWithMemory(accountId, text, { type: 'ask', memoryLimit: 6 });
    const replyText = res.response || res?.responseText || JSON.stringify(res);
    ctx.reply(replyText);
  });

  return bot;
}

async function startTelegram(){
  const bot = createTelegramBot();
  await bot.launch();
  console.log('Telegram bot launched (polling)');
}

module.exports = { createTelegramBot, startTelegram };
