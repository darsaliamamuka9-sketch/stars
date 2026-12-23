// სერვერი დამოკიდებულებების გარეშე: node server.mjs  (PORT, HOST, DATA_DIR გარემოს ცვლადებით)
import http from 'node:http'; import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { check, limited, open } from './story.mjs';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(ROOT, 'public'), DATA = process.env.DATA_DIR || path.join(ROOT, 'data'), DB = path.join(DATA, 'stories.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
await mkdir(path.join(DATA, 'photos'), { recursive: true });
const read = async () => { try { return JSON.parse(await readFile(DB, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
let q = Promise.resolve(); const locked = f => (q = q.then(f, f));
const add = s => locked(async () => { const a = await read(); a.unshift(s); await writeFile(DB + '.tmp', JSON.stringify(a, null, 1)); await rename(DB + '.tmp', DB); });
const body = req => new Promise((ok, no) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > 3e6) { no(Object.assign(new Error('ფოტო ძალიან დიდია.'), { code: 413 })); req.pause(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c).toString('utf8'))); req.on('error', no); });
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN', 'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'" };
const send = (res, code, data, type = MIME['.json'], extra = {}) => { res.writeHead(code, { ...HEAD, 'content-type': type, ...extra }); res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
const server = http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/api/stories' && req.method === 'GET') return send(res, 200, (await read()).filter(s => s.status === 'approved').map(open), undefined, { 'cache-control': 'no-store' });
    if (p === '/api/stories' && req.method === 'POST') {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'არასწორი ფორმატი.' });
      let b; try { b = JSON.parse(await body(req)); } catch (e) { return send(res, e.code || 400, { error: e.code ? e.message : 'არასწორი ფორმატი.' }, undefined, { connection: 'close' }); }
      const r = check(b); if (r.error) return send(res, 400, { error: r.error }); if (r.bot) return send(res, 200, { id: r.bot }); const s = r.story, img = r.img;
      if (limited(req.socket.remoteAddress)) return send(res, 429, { error: 'ბევრი ამბავი გამოგზავნე. სცადე ერთ საათში.' });
      if (img) await writeFile(path.join(DATA, 'photos', s.id + '.jpg'), img); await add({ ...s, status: 'pending' }); return send(res, 201, { id: s.id });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'დაუშვებელი მეთოდი.' });
    const ph = /^\/photos\/([0-9a-f-]{36})\.jpg$/.exec(p); if (ph) { if (!(await read()).some(s => s.id === ph[1] && s.photo && s.status === 'approved')) return send(res, 404, 'not found', MIME['.txt']); return send(res, 200, await readFile(path.join(DATA, 'photos', ph[1] + '.jpg')), 'image/jpeg'); }
    const f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p)); if (!f.startsWith(PUB + path.sep)) return send(res, 403, 'forbidden', MIME['.txt']);
    const ext = path.extname(f); return send(res, 200, await readFile(f), MIME[ext] || 'application/octet-stream', { 'cache-control': /\/(vendor|fonts)\//.test(p) ? 'public,max-age=604800' : 'no-cache' });
  } catch (e) { if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(e.code)) return send(res, 404, 'not found', MIME['.txt']); if (e instanceof URIError) return send(res, 400, 'bad request', MIME['.txt']); console.error(e); send(res, 500, { error: 'სერვერის შეცდომა.' }); }
});
const PORT = +process.env.PORT || 4173; server.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
