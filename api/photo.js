import * as store from '../site/blob.mjs';
export default async function handler(req, res) {
  const id = String(req.query.id || ''); if (!/^[0-9a-f-]{36}$/.test(id) || !store.ready()) return res.status(404).send('not found');
  try { const b = await store.photo(id); if (!b) return res.status(404).send('not found'); res.setHeader('content-type', 'image/jpeg'); res.setHeader('cache-control', 'public, max-age=3600'); return res.status(200).send(b); }
  catch (e) { console.error(e); return res.status(500).send('error'); }
}
