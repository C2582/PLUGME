const axios = require('axios');

// Hard-coded worker base URL
const BASE_URL = process.env.PLOGME_WORKER_URL || 'https://plogme-memories.crysnova.qzz.io';
const HEADER_NAME = 'x-plogme-worker-secret';
const WORKER_SECRET = process.env.PLOGME_WORKER_SECRET || '';

async function createMemory({ accountId, kind = 'fact', content, meta = {} }) {
  const payload = { accountId, kind, content, meta };
  const res = await axios.post(`${BASE_URL}/memories`, payload, {
    headers: { 'Content-Type': 'application/json', [HEADER_NAME]: WORKER_SECRET },
    timeout: 15000,
  });
  return res.data;
}

async function getMemories({ accountId, kind, limit = 50, offset = 0 }) {
  const params = {};
  if (accountId) params.accountId = accountId;
  if (kind) params.kind = kind;
  params.limit = limit;
  params.offset = offset;

  const res = await axios.get(`${BASE_URL}/memories`, {
    headers: { [HEADER_NAME]: WORKER_SECRET },
    params,
    timeout: 15000,
  });
  return res.data;
}

async function getMemoryById(id) {
  const res = await axios.get(`${BASE_URL}/memories/${id}`, {
    headers: { [HEADER_NAME]: WORKER_SECRET },
    timeout: 15000,
  });
  return res.data;
}

async function deleteMemory(id) {
  const res = await axios.delete(`${BASE_URL}/memories/${id}`, {
    headers: { [HEADER_NAME]: WORKER_SECRET },
    timeout: 15000,
  });
  return res.data;
}

module.exports = { createMemory, getMemories, getMemoryById, deleteMemory };
