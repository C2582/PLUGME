const { generate } = require('./prexzyModel');
const memory = require('./memoryWorker');

async function buildPromptWithMemory(accountId, userPrompt, options = {}) {
  const mems = await memory.getMemories({ accountId, limit: options.memoryLimit || 8 }).catch(() => []);
  const recent = Array.isArray(mems) ? mems.slice(-8).map(m => `- ${m.content}`) : [];
  const memoryBlock = recent.length ? `Recent memories:\n${recent.join('\n')}\n\n` : '';
  const finalPrompt = `${memoryBlock}User: ${userPrompt}\nAssistant:`;
  return finalPrompt;
}

async function generateWithMemory(accountId, userPrompt, opts = {}) {
  const prompt = await buildPromptWithMemory(accountId, userPrompt, opts);
  const res = await generate(prompt, opts);
  return res;
}

module.exports = { generateWithMemory };
