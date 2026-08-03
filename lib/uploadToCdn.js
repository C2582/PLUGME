const axios = require('axios');
const FormData = require('form-data');

// Hard-coded CDN upload endpoint per request
const CDN_UPLOAD = process.env.CDN_URL || 'https://cdn.crysnovax.link/upload';

async function uploadBuffer(buffer, filename = 'file.bin', contentType = 'application/octet-stream') {
  const form = new FormData();
  form.append('file', buffer, { filename, contentType });

  const res = await axios.post(CDN_UPLOAD, form, {
    headers: form.getHeaders(),
    timeout: 120000,
  });

  const url = res.data && res.data.url ? res.data.url : (res.data && res.data.link ? res.data.link : null);
  if (!url) throw new Error('No URL returned from CDN');

  const rawUrl = url.replace(/\/(upload|file)\//, '/raw/').replace(/\.html?$/, '.txt');
  return rawUrl;
}

module.exports = { uploadBuffer };
