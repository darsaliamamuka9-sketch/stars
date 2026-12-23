// სერვერი დამოკიდებულებების გარეშე: node server.mjs  (PORT, HOST, DATA_DIR გარემოს ცვლადებით)
import http from 'node:http'; import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'; import { randomUUID } from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(ROOT, 'public'), DATA = process.env.DATA_DIR || path.join(ROOT, 'data'), DB = path.join(DATA, 'stories.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
await mkdir(path.join(DATA, 'photos'), { recursive: true });
const read = async () => { try { return JSON.parse(await readFile(DB, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
let q = Promise.resolve(); const locked = f => (q = q.then(f, f));
const add = s => locked(async () => { const a = await read(); a.unshift(s); await writeFile(DB + '.tmp', JSON.stringify(a, null, 1)); await rename(DB + '.tmp', DB); });
const hits = new Map(), limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 36e5); if (hits.size > 5000) hits.clear(); a.push(n); hits.set(ip, a); return a.length > 5; };
const body = req => new Promise((ok, no) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > 3e6) { no(Object.assign(new Error('ფოტო ძალიან დიდია.'), { code: 413 })); req.pause(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c).toString('utf8'))); req.on('error', no); });
const clean = (v, m) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, m);
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN', 'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'" };
const send = (res, code, data, type = MIME['.json'], extra = {}) => { res.writeHead(code, { ...HEAD, 'content-type': type, ...extra }); res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
const server = http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/api/stories' && req.method === 'GET') return send(res, 200, (await read()).filter(s => s.status === 'approved').map(({ id, author, dog, city, text, photo }) => ({ id, author, dog, city, text, photo: photo ? `/photos/${id}.jpg` : '' })), undefined, { 'cache-control': 'no-store' });
    if (p === '/api/stories' && req.method === 'POST') {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'არასწორი ფორმატი.' });
      let b; try { b = JSON.parse(await body(req)); } catch (e) { return send(res, e.code || 400, { error: e.code ? e.message : 'არასწორი ფორმატი.' }, undefined, { connection: 'close' }); }
      if (!b || typeof b !== 'object') return send(res, 400, { error: 'არასწორი ფორმატი.' }); if (b.website) return send(res, 200, { id: randomUUID() });
      const s = { id: randomUUID(), author: clean(b.author, 60), dog: clean(b.dog, 60), city: clean(b.city, 60), text: clean(b.text, 6000) };
      if (!s.author || !s.dog || s.text.length < 80 || b.consent !== true) return send(res, 400, { error: 'შეავსე სახელები, თანხმობა და სულ მცირე 80 სიმბოლო.' });
      let img = null; if (b.photo) { const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.photo); img = m && Buffer.from(m[1], 'base64'); if (!img || img[0] !== 0xff || img[1] !== 0xd8) return send(res, 400, { error: 'ფოტო ვერ წავიკითხეთ.' }); }
      if (limited(req.socket.remoteAddress)) return send(res, 429, { error: 'ბევრი ამბავი გამოგზავნე. სცადე ერთ საათში.' });
      if (img) await writeFile(path.join(DATA, 'photos', s.id + '.jpg'), img); await add({ ...s, photo: !!img, status: 'pending', at: new Date().toISOString() }); return send(res, 201, { id: s.id });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'დაუშვებელი მეთოდი.' });
    const ph = /^\/photos\/([0-9a-f-]{36})\.jpg$/.exec(p); if (ph) { if (!(await read()).some(s => s.id === ph[1] && s.photo && s.status === 'approved')) return send(res, 404, 'not found', MIME['.txt']); return send(res, 200, await readFile(path.join(DATA, 'photos', ph[1] + '.jpg')), 'image/jpeg'); }
    const f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p)); if (!f.startsWith(PUB + path.sep)) return send(res, 403, 'forbidden', MIME['.txt']);
    const ext = path.extname(f); return send(res, 200, await readFile(f), MIME[ext] || 'application/octet-stream', { 'cache-control': /\/(vendor|fonts)\//.test(p) ? 'public,max-age=604800' : 'no-cache' });
  } catch (e) { if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(e.code)) return send(res, 404, 'not found', MIME['.txt']); if (e instanceof URIError) return send(res, 400, 'bad request', MIME['.txt']); console.error(e); send(res, 500, { error: 'სერვერის შეცდომა.' }); }
});
const PORT = +process.env.PORT || 4173; server.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
