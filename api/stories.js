import { check, limited, open } from '../site/story.mjs';
import * as store from '../site/blob.mjs';
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  try {
    if (req.method === 'GET') return res.status(200).json(store.ready() ? (await store.all('approved')).map(open) : []);
    if (req.method !== 'POST') return res.status(405).json({ error: 'დაუშვებელი მეთოდი.' });
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'არასწორი ფორმატი.' });
    let b; try { b = req.body; } catch { return res.status(400).json({ error: 'არასწორი ფორმატი.' }); }
    const r = check(b); if (r.error) return res.status(400).json({ error: r.error }); if (r.bot) return res.status(200).json({ id: r.bot });
    if (!store.ready()) return res.status(503).json({ error: 'ამბების მიღება ჯერ ჩართული არ არის. შენი ტექსტი ამ ბრაუზერში შენახულია.' });
    if (limited(String(req.headers['x-real-ip'] || ''))) return res.status(429).json({ error: 'ბევრი ამბავი გამოგზავნე. სცადე ერთ საათში.' });
    if (await store.full()) return res.status(503).json({ error: 'წასაკითხი ამბები დაგვიგროვდა. სცადე მოგვიანებით.' });
    await store.add(r.story, r.img); return res.status(201).json({ id: r.story.id });
  } catch (e) { console.error(e); return res.status(500).json({ error: 'სერვერის შეცდომა.' }); }
}
