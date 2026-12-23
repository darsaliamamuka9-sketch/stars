// ამბის შემოწმება: საერთოა ადგილობრივი სერვერისა და Vercel-ისთვის
import { randomUUID } from 'node:crypto';
const clean = (v, m) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, m);
const hits = new Map();
export const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 36e5); if (hits.size > 5000) hits.clear(); a.push(n); hits.set(ip, a); return a.length > 5; };
export function check(b) { // აბრუნებს {error} ან {bot} ან {story, img}
  if (!b || typeof b !== 'object') return { error: 'არასწორი ფორმატი.' }; if (b.website) return { bot: randomUUID() };
  const s = { id: randomUUID(), author: clean(b.author, 60), dog: clean(b.dog, 60), city: clean(b.city, 60), text: clean(b.text, 6000) };
  if (!s.author || !s.dog || s.text.length < 80 || b.consent !== true) return { error: 'შეავსე სახელები, თანხმობა და სულ მცირე 80 სიმბოლო.' };
  let img = null; if (b.photo) { const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.photo); img = m && Buffer.from(m[1], 'base64'); if (!img || img[0] !== 0xff || img[1] !== 0xd8) return { error: 'ფოტო ვერ წავიკითხეთ.' }; }
  return { story: { ...s, photo: !!img, at: new Date().toISOString() }, img };
}
export const open = ({ id, author, dog, city, text, photo }) => ({ id, author, dog, city, text, photo: photo ? `/photos/${id}.jpg` : '' });
