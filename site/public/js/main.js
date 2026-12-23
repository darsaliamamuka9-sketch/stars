import { HEROES } from './stories.js';
import { CARDS, ROLES, DATES } from './explain.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c.filter(x => x != null)); return e; };
let world = null; const W = f => world && f(world);
const views = ['home', 'stories', 'write', 'law'];

/* ---------- მარშრუტი ---------- */
let cur = ''; const homeStation = () => { const g = $('#grow').getBoundingClientRect(); return g.top < innerHeight * .55 ? 'rose' : 'home'; };
function scroll() { if (cur !== 'home') return; const g = $('#grow').getBoundingClientRect(); W(w => { w.go(homeStation()); w.bloomP = Math.min(1, Math.max(0, (innerHeight * .6 - g.top) / (g.height - innerHeight * .62))); }); }
async function route() {
  const [v = '', a, b] = location.hash.replace(/^#\/?/, '').split('/'), name = views.includes(v) ? v : 'home', changed = name !== cur; cur = name;
  for (const x of views) $('#' + x).hidden = x !== name; document.body.dataset.view = name;
  $$('nav a').forEach(n => n.getAttribute('href') === '#/' + name ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  if (changed) { scrollTo(0, 0); document.title = ({ home: '', stories: 'გმირები · ', write: 'შენი ისტორია · ', law: 'კანონი · ' })[name] + 'ერთგული ვარსკვლავი'; }
  if (name === 'home') scroll(); else W(w => w.go(name));
  if (name === 'stories') hero(Math.max(0, HEROES.findIndex(h => h.id === a)));
  if (name === 'write' && changed) wall();
  if (name === 'law') { const ex = a === 'explain'; $('#full').hidden = ex; $('#exp').hidden = !ex; $('#t-full').setAttribute('aria-selected', !ex); $('#t-exp').setAttribute('aria-selected', ex); if (!ex) await showDoc(a || doc?.key || 'base', b); }
}

/* ---------- გმირები ---------- */
let hi = -1;
function hero(i) {
  if (i === hi) return; hi = i; const h = HEROES[i]; W(w => w.active = i);
  const c = $('#hero-card'), links = h.src.flatMap(([t, u], k) => [k ? ', ' : '', el('a', { href: u, target: '_blank', rel: 'noopener', textContent: t })]);
  c.replaceChildren(el('h1', { textContent: h.name }), el('p', { className: 'where', textContent: `${h.place}, ${h.year}` }), el('p', { className: 'line', textContent: h.line }), ...h.text.map(t => el('p', { textContent: t })), h.note ? el('p', { className: 'note', textContent: h.note }) : '', el('p', { className: 'src' }, 'წყარო: ', ...links));
  c.style.animation = 'none'; c.offsetWidth; c.style.animation = '';
  $$('.dots button').forEach((b, k) => { b.setAttribute('aria-pressed', k === i); if (k === i) { const p = b.parentElement; p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); } });
}
const goHero = i => { location.hash = '#/stories/' + HEROES[(i + HEROES.length) % HEROES.length].id; };
$('.dots').append(...HEROES.map((h, i) => el('button', { type: 'button', textContent: h.name, onclick: () => goHero(i) })));
addEventListener('keydown', e => { if (cur !== 'stories' || e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowRight') goHero(hi + 1); if (e.key === 'ArrowLeft') goHero(hi - 1); });
{ let x0 = null; const s = $('#stories'); s.addEventListener('pointerdown', e => { x0 = e.target.closest('article,button') ? null : e.clientX; }); s.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 50) goHero(hi + (e.clientX < x0 ? 1 : -1)); x0 = null; }); s.style.touchAction = 'pan-y'; }

/* ---------- შენი ისტორია ---------- */
const F = $('#story'), MIN = 80, store = { get(k, d) { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } }, set(k, v) { try { localStorage[k] = JSON.stringify(v); } catch { } } };
let photo = '';
const len = () => F.text.value.trim().length;
function count() { const n = len(); $('#count').textContent = n < MIN ? `კიდევ ${MIN - n} სიმბოლო` : `${n} სიმბოლო`; W(w => w.starFill = Math.min(1, n / 500)); }
{ const d = store.get('draft', {}); for (const k of ['author', 'dog', 'city', 'text']) if (d[k]) F[k].value = d[k]; }
F.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); store.set('draft', { author: F.author.value, dog: F.dog.value, city: F.city.value, text: F.text.value }); count(); });
const setPhoto = p => { photo = p; $('#thumb').hidden = $('#nophoto').hidden = !p; if (p) $('#thumb').src = p; else F.photo.value = ''; };
$('#nophoto').onclick = () => setPhoto('');
const say = (t, bad) => { const m = $('#msg'); m.textContent = t; m.className = bad ? 'bad' : ''; };
F.photo.onchange = async () => { const f = F.photo.files[0]; if (!f) return; try { const b = await createImageBitmap(f), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = el('canvas', { width: b.width * k | 0, height: b.height * k | 0 }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); setPhoto(c.toDataURL('image/jpeg', .82)); say(''); } catch { say('ეს ფოტო ვერ გაიხსნა. სცადე JPG ან PNG.', true); } };
F.onsubmit = async e => {
  e.preventDefault(); const bad = [[F.author, !F.author.value.trim(), 'დაწერე შენი სახელი.'], [F.dog, !F.dog.value.trim(), 'დაწერე მეგობრის სახელი.'], [F.text, len() < MIN, `ამბავს კიდევ ${MIN - len()} სიმბოლო აკლია.`], [F.ok, !F.ok.checked, 'გამოსაქვეყნებლად მონიშნე თანხმობა.']].find(x => x[1]);
  if (bad) { bad[0].setAttribute('aria-invalid', true); bad[0].focus(); return say(bad[2], true); }
  const body = { author: F.author.value, dog: F.dog.value, city: F.city.value, text: F.text.value, consent: true, website: F.website.value, photo }, b = F.querySelector('.btn'); b.disabled = true; say('იგზავნება…');
  try { const r = await fetch('/api/stories', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'სერვერმა ამბავი ვერ მიიღო. ტექსტი შენახულია, სცადე ხელახლა.');
    store.set('mine', [{ id: j.id, author: body.author, dog: body.dog, city: body.city, text: body.text }, ...store.get('mine', [])].slice(0, 10)); store.set('draft', {}); F.reset(); setPhoto(''); say('შენი ვარსკვლავი გზაშია. ამბავი გამოქვეყნდება, როგორც კი წავიკითხავთ.'); $('#count').textContent = `სულ მცირე ${MIN} სიმბოლო`; W(w => w.sendStar()); wall();
  } catch (x) { say(x instanceof TypeError ? 'კავშირი ვერ დამყარდა. ტექსტი შენახულია, სცადე ხელახლა.' : x.message, true); } b.disabled = false;
};
async function wall() {
  let list = [], ok = true; try { const r = await fetch('/api/stories'); if (!r.ok) throw 0; list = await r.json(); } catch { ok = false; }
  const ids = new Set(list.map(s => s.id)), mine = store.get('mine', []).filter(m => !ids.has(m.id));
  const card = (s, w) => el('article', { className: 'tale' }, s.photo ? el('img', { src: s.photo, alt: `${s.dog}, ფოტო`, loading: 'lazy' }) : null, el('h3', { textContent: s.dog }), el('p', { className: 'by', textContent: [s.author, s.city].filter(Boolean).join(', ') }), w ? el('p', { className: 'wait', textContent: 'ელოდება წაკითხვას. ჯერ მხოლოდ შენ ხედავ.' }) : null, el('p', { textContent: s.text }));
  $('#wall').replaceChildren(...mine.map(m => card(m, 1)), ...list.map(s => card(s)), ...(mine.length + list.length ? [] : [el('p', { textContent: ok ? 'ცა ჯერ ცარიელია. პირველი ვარსკვლავი შეიძლება შენი იყოს.' : 'ამბები ახლა ვერ ჩაიტვირთა. სცადე მოგვიანებით.' })]));
}

/* ---------- კანონი ---------- */
const DOCS = [['base', 'მთავარი კანონი: შინაურ ბინადარ ცხოველთა შესახებ'], ['amend', '2026 წლის 10 დეკემბრის ცვლილება'], ['fines', 'ჯარიმები: ადმინისტრაციული კოდექსის 103−103⁴ მუხლები'], ['adm2', 'ადმინისტრაციული კოდექსის ცვლილება'], ['crim', 'სისხლის სამართლის კოდექსის ცვლილება']], cache = {}; let doc = null;
$('.docs').append(...DOCS.map(([k, t]) => el('button', { type: 'button', textContent: t, onclick: () => { location.hash = '#/law/' + k; } }))); $$('.docs button').forEach((b, i) => b.dataset.k = DOCS[i][0]);
const load = async k => cache[k] ??= await fetch(`/law/${k}.json`).then(r => { if (!r.ok) throw 0; return r.json(); });
async function showDoc(k, art) {
  if (!DOCS.some(d => d[0] === k)) k = 'base'; $$('.docs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  if (doc?.key !== k) { let d; try { d = await load(k); } catch { $('#text').textContent = 'ტექსტი ვერ ჩაიტვირთა. განაახლე გვერდი.'; return; } doc = d;
    $('#srcline').replaceChildren(d.sub + '. ', el('a', { href: d.url, target: '_blank', rel: 'noopener', textContent: 'ორიგინალი მაცნეზე' }), '. ტექსტი უცვლელია, გადმოწერილია 2026 წლის 23 დეკემბერს.' + (k === 'base' || k === 'fines' ? ' კვადრატულ ფრჩხილებში ის ნაწილია, რომელიც მითითებულ თარიღამდე ჯერ არ მოქმედებს.' : ''));
    // JSON მხოლოდ <b> <i> <sup> ტეგებს შეიცავს, იმპორტი ამას უზრუნველყოფს
    $('#text').replaceChildren(...d.articles.filter(a => a.blocks.length).map(a => { const s = el('section', { id: 'a-' + a.id }); s.append(...a.blocks.map(b => el('p', { innerHTML: b }))); return s; }));
    $('#toc').replaceChildren(el('option', { value: '', textContent: 'აირჩიე' }), ...d.articles.filter(a => a.title).map(a => { const n = a.id.replace(/_(\d+)/, (_, x) => [...x].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')).replace(/x+$/, ''); const t = a.title.replace(/^მუხლი\s+[\d\s]+\.?\s*/, ''); return el('option', { value: a.id, textContent: `${n}. ${t.length > 70 ? t.slice(0, 68) + '…' : t}` }); })); $('#q').value = ''; $('#hits').textContent = ''; }
  if (art) jump(art);
}
function jump(id) { const s = document.getElementById('a-' + id); if (!s) return; s.scrollIntoView(); s.classList.remove('flash'); s.offsetWidth; s.classList.add('flash'); }
$('#toc').onchange = e => { if (e.target.value) jump(e.target.value); e.target.value = ''; };
let mk = [], mi = 0, tq;
$('#q').oninput = () => { clearTimeout(tq); tq = setTimeout(() => find($('#q').value.trim()), 220); }; $('#q').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); } };
const step = d => { if (!mk.length) return; mk[mi].classList.remove('on'); mi = (mi + d + mk.length) % mk.length; mk[mi].classList.add('on'); mk[mi].scrollIntoView({ block: 'center' }); };
function find(q) {
  $$('#text mark').forEach(m => m.replaceWith(...m.childNodes)); $('#text').normalize(); mk = []; mi = 0; const H = $('#hits'); if (q.length < 2) { H.textContent = ''; return; }
  const w = document.createTreeWalker($('#text'), NodeFilter.SHOW_TEXT), ns = []; while (w.nextNode()) ns.push(w.currentNode); const L = q.toLowerCase();
  for (let n of ns) { let i; while ((i = n.data.toLowerCase().indexOf(L)) >= 0) { const m = n.splitText(i); n = m.splitText(q.length); const k = el('mark'); m.replaceWith(k); k.append(m); mk.push(k); } }
  H.replaceChildren(mk.length ? `ნაპოვნია ${mk.length}` : 'ასეთი სიტყვა ტექსტში არ არის', ...(mk.length ? [el('button', { type: 'button', className: 'lnk', textContent: 'წინა', onclick: () => step(-1) }), el('button', { type: 'button', className: 'lnk', textContent: 'შემდეგი', onclick: () => step(1) })] : [])); if (mk.length) mk[0].classList.add('on');
}

/* ---------- გასაგებ ენაზე ---------- */
let role = 'all', mode = 'a'; const MON = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
{ const now = new Date(); now.setHours(0, 0, 0, 0); $('#dates').append(...DATES.map(([d, t]) => { const [y, m, q] = d.split('-').map(Number), left = Math.round((new Date(y, m - 1, q) - now) / 864e5); return el('li', { className: left <= 0 ? 'past' : '' }, el('b', { textContent: `${q} ${MON[m - 1]}, ${y}` }), el('span', {}, t, left > 0 ? el('em', { textContent: left === 1 ? 'ხვალ' : `დარჩა ${left} დღე` }) : el('em', { textContent: 'უკვე მოქმედებს', style: 'color:#2f6b4a' }))); })); }
$('#roles').append(...ROLES.map(([k, t]) => el('button', { type: 'button', textContent: t, ariaPressed: String(k === role), onclick: e => { role = k; press('#roles', e.target); cards(); } })));
const press = (s, b) => $$(s + ' button').forEach(x => x.setAttribute('aria-pressed', x === b));
$$('#mode button').forEach(b => b.onclick = () => { mode = b.dataset.m; press('#mode', b); cards(); }); $('#ask').oninput = () => cards();
const NAMES = { base: 'კანონი', amend: 'ცვლილება', fines: 'ჯარიმები', adm2: 'ადმინ. ცვლილება', crim: 'სისხლის სამართალი' }, sup = s => s.replace(/_(\d+)/, (_, x) => [...x].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''));
// ქართული ბრუნვის დაბოლოებებს ვაშორებთ, რომ „ჯარიმას“ და „ჯარიმდება“ ერთნაირად მოიძებნოს
const stem = w => w.length > 5 ? w.slice(0, Math.max(4, w.length - 2)) : w.length > 4 ? w.slice(0, 4) : w;
function cards() {
  const STOP = ['როგორ', 'რატომ', 'როდის', 'სად', 'ძაღლი', 'ძაღლის', 'ძაღლს', 'ძაღლმა', 'შეიძლება', 'მინდა', 'ვარ', 'რომ'], raw = $('#ask').value.toLowerCase().split(/[\s,.?!]+/).filter(w => w.length > 2 && !STOP.includes(w)), ws = raw.map(w => [w, stem(w)]);
  const score = c => { const T = (c.q + ' ').repeat(3).toLowerCase() + c.a.join(' ').toLowerCase(), G = c.t.split(' '); return ws.reduce((s, [w, r]) => s + T.split(r).length - 1 + 6 * G.filter(g => w.includes(g)).length, 0); };
  let L = CARDS.filter(c => role === 'all' || c.r.includes(role)); if (ws.length) L = CARDS.map(c => [score(c), c]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  $('#cards').replaceChildren(...L.map((c, i) => el('details', { open: i === 0 }, el('summary', { textContent: c.q }), el('div', { className: 'in' }, ...c[mode].map(t => el('p', { textContent: t })), el('p', { className: 'refs' }, ...c.ref.map(([d, a]) => el('a', { href: `#/law/${d}/${a}`, textContent: `${NAMES[d]}, მუხლი ${sup(a)}` })))))), ...(L.length ? [] : [el('p', {}, 'ამაზე განმარტება ჯერ არ გვაქვს. სცადე სხვა სიტყვა ან ', el('a', { href: '#/law', textContent: 'მოძებნე სრულ ტექსტში' }), '.')]));
}
cards();

addEventListener('hashchange', route); addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll); route();
import('./scene.js').then(({ World }) => { world = window.__world = new World($('#sky'), cur === 'home' ? homeStation() : cur, Math.max(0, hi)); scroll(); count(); if (!len()) $('#count').textContent = `სულ მცირე ${MIN} სიმბოლო`; }).catch(e => console.error('3D ვერ ჩაირთო, საიტი მუშაობს სტატიკური ფონით', e));
