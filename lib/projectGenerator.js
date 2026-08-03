const archiver = require('archiver');

function parseFilesFromResponse(text) {
  const re = /```(?:\s*([^\n`]+)\n)?([\s\S]*?)```/g;
  const files = [];
  let idx = 1;
  let m;
  while ((m = re.exec(text)) !== null) {
    const maybeName = (m[1] || '').trim();
    const content = m[2] || '';
    const name = maybeName && maybeName.includes('.') ? maybeName : `file${idx++}.txt`;
    files.push({ name, content });
  }
  if (files.length === 0) files.push({ name: 'README.txt', content: text });
  return files;
}

async function createZipBuffer(files) {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const chunks = [];
    archive.on('error', (err) => reject(err));
    archive.on('data', (chunk) => chunks.push(chunk));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    for (const f of files) {
      archive.append(Buffer.from(f.content || ''), { name: f.name });
    }
    archive.finalize();
  });
}

module.exports = { parseFilesFromResponse, createZipBuffer };
