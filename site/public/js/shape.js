// რბილი ფორმების „ძერწვა“: SDF პრიმიტივების შერწყმა და surface-nets ბადე. მუშაობს ცალკე ნაკადში, რომ გვერდი არ გაჩერდეს.
const col = new Map();
const rgb = h => { if (!col.has(h)) { const n = parseInt(h.length === 4 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1), 16), L = v => (v /= 255) < .04045 ? v * .0773993808 : Math.pow(v * .9478672986 + .0521327014, 2.4); col.set(h, [L(n >> 16), L(n >> 8 & 255), L(n & 255)]); } return col.get(h); };

/* prim: {a:[x,y,z], b?:[x,y,z], r, r2?, s?:[rx,ry,rz], c:'#hex', k?:შერწყმის სირბილე} */
export function shape(prims, res = 0.035, k0 = 0.08) {
  const P = prims.map(p => ({ ...p, b: p.b || p.a, r2: p.r2 ?? p.r, k: p.k ?? k0, C: rgb(p.c) }));
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of P) for (let i = 0; i < 3; i++) {
    const R = p.s ? p.s[i] : Math.max(p.r, p.r2);
    lo[i] = Math.min(lo[i], p.a[i] - R, p.b[i] - R); hi[i] = Math.max(hi[i], p.a[i] + R, p.b[i] + R);
  }
  for (let i = 0; i < 3; i++) { lo[i] -= res * 3; hi[i] += res * 3; }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / res) + 1), [nx, ny, nz] = n;
  const out = [0, 0, 0];
  const prim = (p, x, y, z) => {
    if (p.s) {
      const X = x - p.a[0], Y = y - p.a[1], Z = z - p.a[2], [a, b, c] = p.s;
      const k = Math.hypot(X / a, Y / b, Z / c), q = Math.hypot(X / a / a, Y / b / b, Z / c / c);
      return q < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / q;
    }
    const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], X = x - p.a[0], Y = y - p.a[1], Z = z - p.a[2];
    const L = bx * bx + by * by + bz * bz, t = L ? Math.min(1, Math.max(0, (X * bx + Y * by + Z * bz) / L)) : 0;
    return Math.hypot(X - bx * t, Y - by * t, Z - bz * t) - (p.r + (p.r2 - p.r) * t);
  };
  const f = (x, y, z, wantC) => {
    let d = 1e9;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], e = prim(p, x, y, z);
      if (i === 0) { d = e; if (wantC) { out[0] = p.C[0]; out[1] = p.C[1]; out[2] = p.C[2]; } continue; }
      const h = Math.max(p.k - Math.abs(d - e), 0) / p.k, m = h * h * .5, w = e < d ? 1 - m : m;
      if (wantC) for (let j = 0; j < 3; j++) out[j] += (p.C[j] - out[j]) * w;
      d = Math.min(d, e) - h * h * p.k * .25;
    }
    return d;
  };
  const V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    V[id(i, j, k)] = f(lo[0] + i * res, lo[1] + j * res, lo[2] + k * res);
  const map = new Int32Array(V.length).fill(-1), pos = [], idx = [];
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, c = 0, X = 0, Y = 0, Z = 0; const v = [];
    for (let q = 0; q < 8; q++) { v[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m++; }
    if (m === 0 || m === 8) continue;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]); c++;
      X += (a & 1) + t * ((b & 1) - (a & 1)); Y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); Z += (a >> 2) + t * ((b >> 2) - (a >> 2));
    }
    map[id(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + X / c) * res, lo[1] + (j + Y / c) * res, lo[2] + (k + Z / c) * res);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(map[id(i, j - 1, k - 1)], map[id(i, j, k - 1)], map[id(i, j, k)], map[id(i, j - 1, k)], !s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(map[id(i - 1, j, k - 1)], map[id(i - 1, j, k)], map[id(i, j, k)], map[id(i, j, k - 1)], !s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(map[id(i - 1, j - 1, k)], map[id(i, j - 1, k)], map[id(i, j, k)], map[id(i - 1, j, k)], !s);
  }
  const N = [], C = [], e = res * .6;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), L = Math.hypot(a, b, c) || 1;
    N.push(a / L, b / L, c / L); f(x, y, z, true); C.push(...out);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(N), col: new Float32Array(C), idx: new Uint32Array(idx) };
}

if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) self.onmessage = ({ data: [id, ...a] }) => { const s = shape(...a); self.postMessage([id, s], [s.pos.buffer, s.nor.buffer, s.col.buffer, s.idx.buffer]); };
