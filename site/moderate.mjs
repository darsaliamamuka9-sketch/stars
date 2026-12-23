// node moderate.mjs                 მომლოდინე ამბები
// node moderate.mjs approve <id>    გამოქვეყნება;  reject <id>  უარყოფა
import { readFile, writeFile, rename } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DB = path.join(process.env.DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data'), 'stories.json'), [cmd, id] = process.argv.slice(2);
const a = JSON.parse(await readFile(DB, 'utf8').catch(() => '[]'));
if (!cmd) { const w = a.filter(s => s.status === 'pending'); console.log(w.length ? w.map(s => `\n${s.id}\n${s.dog} / ${s.author}${s.city ? ', ' + s.city : ''}${s.photo ? `  [ფოტო: data/photos/${s.id}.jpg]` : ''}\n${s.text}`).join('\n') : 'მომლოდინე ამბავი არ არის.'); }
else { const s = a.find(s => s.id === id); if (!s || !['approve', 'reject'].includes(cmd)) { console.error('გამოყენება: node moderate.mjs approve|reject <id>'); process.exit(1); } s.status = cmd === 'approve' ? 'approved' : 'rejected'; await writeFile(DB + '.tmp', JSON.stringify(a, null, 1)); await rename(DB + '.tmp', DB); console.log(s.dog, '->', s.status); }
