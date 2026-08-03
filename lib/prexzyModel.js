const axios = require('axios');

// Hard-coded Prexzy base URL
const BASE = process.env.PREXZY_BASE_URL || 'https://prexzyapis.com';

async function codeAdvanced(text) {
  const url = `${BASE}/ai/code-advanced`;
  const res = await axios.get(url, { params: { text }, timeout: 60000 });
  return res.data;
}

async function deepQuery({ prompt = '', file = '', history = '' }) {
  const url = `${BASE}/ai/deepquery`;
  const params = { prompt, file, history };
  const res = await axios.get(url, { params, timeout: 60000 });
  return res.data;
}

async function askGpt5({ prompt = '', state = '', media = '', model = '', web_search = '' }) {
  const url = `${BASE}/ai/askgpt5`;
  const params = { prompt, state, media, model, web_search };
  const res = await axios.get(url, { params, timeout: 60000 });
  return res.data;
}

async function generate(prompt, opts = {}) {
  const type = opts.type || 'ask';
  if (type === 'code') return await codeAdvanced(prompt);
  if (type === 'deepquery') return await deepQuery({ prompt, file: opts.file || '', history: opts.history || '' });
  return await askGpt5({ prompt, state: opts.state || '', model: opts.model || '', web_search: opts.web_search || '' });
}

module.exports = { generate, codeAdvanced, deepQuery, askGpt5 };
