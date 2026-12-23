// ამბების საცავი Vercel Blob-ში (დახურული). pending/ ელოდება წაკითხვას, approved/ ჩანს საიტზე
import { put, get, list, del } from '@vercel/blob';
const A = { access: 'private' };
export const ready = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const bytes = async p => { const r = await get(p, { ...A, useCache: false }); return r?.stream ? Buffer.from(await new Response(r.stream).arrayBuffer()) : null; };
const json = async p => { const b = await bytes(p); return b && JSON.parse(b.toString('utf8')); };
export async function all(kind) { const out = []; let cursor; do { const r = await list({ prefix: kind + '/', limit: 200, cursor }); out.push(...await Promise.all(r.blobs.map(b => json(b.pathname)))); cursor = r.hasMore ? r.cursor : null; } while (cursor); return out.filter(Boolean).sort((a, b) => a.at < b.at ? 1 : -1); }
export const full = async () => (await list({ prefix: 'pending/', limit: 500 })).blobs.length >= 500;
export async function add(s, img) { if (img) await put(`photo/${s.id}.jpg`, img, { ...A, contentType: 'image/jpeg' }); await put(`pending/${s.id}.json`, JSON.stringify(s), { ...A, contentType: 'application/json' }); }
export async function photo(id) { return await json(`approved/${id}.json`) ? bytes(`photo/${id}.jpg`) : null; }
export async function approve(id) { const s = await json(`pending/${id}.json`); if (!s) return null; await put(`approved/${id}.json`, JSON.stringify(s), { ...A, contentType: 'application/json', allowOverwrite: true }); await del(`pending/${id}.json`); return s; }
// უარყოფა ამბავსაც და ფოტოსაც სამუდამოდ შლის
export async function reject(id) { const s = await json(`pending/${id}.json`) || await json(`approved/${id}.json`); if (!s) return null; await del([`pending/${id}.json`, `approved/${id}.json`, `photo/${id}.jpg`]); return s; }
