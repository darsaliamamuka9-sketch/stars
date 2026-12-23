// პერსონაჟები: ძაღლი, პატარა მოგზაური, ვარდი, ვარსკვლავი
import * as THREE from 'three';
import { sculpt, mat, furry, solid, clock } from './sculpt.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
export { rnd };

/* ---------- ძაღლი ---------- */
export function dog({ pose = 'sit', coat = '#c9682c', belly = '#f4e3c4', mask = belly, ear = coat, ears = 'flop', tail = 'long', tip = belly, paws = belly, fur = .045, tag = false, muzzle = 1, tongue = false, sleep = false, size = 1 } = {}) {
  const g = new THREE.Group(), B = [], c = coat;
  let hp, tp, tr = 0;
  const two = f => { f(1); f(-1); };
  if (pose === 'sit') {
    B.push({ a: [0, .62, .08], s: [.22, .3, .22], c }, { a: [0, .76, .04], b: [0, .3, -.28], r: .19, r2: .27, c, k: .14 }, { a: [0, .56, .21], s: [.14, .24, .11], c: belly, k: .06 });
    two(s => B.push({ a: [s * .2, .23, -.16], s: [.14, .21, .24], c, k: .1 }, { a: [s * .24, .055, -.05], b: [s * .25, .05, .17], r: .065, c: paws, k: .06 },
      { a: [s * .12, .56, .19], b: [s * .125, .1, .26], r: .092, r2: .062, c, k: .07 }, { a: [s * .125, .05, .3], s: [.075, .055, .1], c: paws, k: .06 }));
    B.push({ a: [0, .8, .1], b: [0, 1.02, .17], r: .185, r2: .15, c, k: .12 }); hp = [0, 1.1, .18]; tp = [0, .13, -.47];
  } else if (pose === 'stand') {
    B.push({ a: [0, .68, .28], b: [0, .68, -.36], r: .225, r2: .19, c }, { a: [0, .62, .34], s: [.19, .24, .19], c: belly, k: .09 }, { a: [0, .55, 0], s: [.14, .13, .3], c: belly, k: .05 });
    two(s => { B.push({ a: [s * .13, .62, .3], b: [s * .13, .08, .32], r: .1, r2: .06, c, k: .08 }, { a: [s * .13, .05, .36], s: [.07, .052, .1], c: paws, k: .06 },
      { a: [s * .13, .62, -.34], b: [s * .15, .32, -.33], r: .15, r2: .085, c, k: .1 }, { a: [s * .15, .32, -.36], b: [s * .14, .08, -.42], r: .075, r2: .055, c, k: .06 }, { a: [s * .14, .05, -.37], s: [.07, .052, .1], c: paws, k: .06 }); });
    B.push({ a: [0, .76, .36], b: [0, 1.0, .52], r: .19, r2: .15, c, k: .12 }); hp = [0, 1.08, .56]; tp = [0, .78, -.5]; tr = .7;
  } else {
    B.push({ a: [0, .22, .28], b: [0, .21, -.36], r: .215, r2: .23, c }, { a: [0, .16, .34], s: [.17, .15, .18], c: belly, k: .08 });
    two(s => B.push({ a: [s * .23, .15, -.3], s: [.11, .15, .23], c, k: .08 }, { a: [s * .27, .05, -.2], b: [s * .27, .05, 0], r: .055, c: paws, k: .05 }, { a: [s * .17, .1, .32], b: [s * .15, .06, .74], r: .08, r2: .055, c, k: .06 }, { a: [s * .15, .05, .78], s: [.068, .05, .09], c: paws, k: .05 }));
    B.push({ a: [0, .3, .32], b: [0, sleep ? .24 : .46, .5], r: .17, r2: .14, c, k: .1 }); hp = sleep ? [0, .24, .6] : [0, .55, .54]; tp = [0, .16, -.55];
  }
  const body = furry(sculpt(B), fur); g.add(body);
  // თავი
  const H = [{ a: [0, .05, 0], s: [.19, .175, .195], c }, { a: [0, .0, .12], b: [0, -.03, .12 + .19 * muzzle], r: .108, r2: .074, c: mask, k: .08 }, { a: [0, .11, .13], s: [.035, .09, .06], c: mask, k: .05 }];
  two(s => { H.push({ a: [s * .09, -.02, .08], s: [.08, .09, .1], c: mask, k: .06 });
    if (ears === 'flop') H.push({ a: [s * .15, .14, -.02], b: [s * .235, -.08, .01], r: .058, r2: .068, c: ear, k: .035 });
    else if (ears === 'half') H.push({ a: [s * .12, .17, -.02], b: [s * .175, .29, -.01], r: .07, r2: .042, c: ear, k: .04 }, { a: [s * .175, .29, -.01], b: [s * .225, .21, .07], r: .042, r2: .03, c: ear, k: .02 });
    else H.push({ a: [s * .11, .17, -.02], b: [s * .155, .37, -.03], r: .08, r2: .02, c: ear, k: .04 }); });
  const head = new THREE.Group(); head.position.set(...hp); head.add(furry(sculpt(H, .024), fur * .55, 85, 10));
  const dark = { color: '#17100d', roughness: .18 }, nz = .12 + .19 * muzzle + .065;
  const nose = solid(S(.042), dark, { rimS: .1 }); nose.scale.set(1.15, .85, .8); nose.position.set(0, .012, nz); head.add(nose);
  two(s => {
    if (sleep) { const l = solid(new THREE.TorusGeometry(.032, .008, 6, 12, Math.PI), dark, { rimS: 0 }); l.rotation.z = Math.PI; l.position.set(s * .088, .08, .186); head.add(l); return; }
    const e = solid(S(.032), { ...dark, color: '#2a160c' }, { rimS: .1 }); e.position.set(s * .088, .085, .165); head.add(e);
    const w = new THREE.Mesh(S(.0095, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); w.position.set(s * .088 + .012, .1, .192); head.add(w);
  });
  if (tongue) { const t = solid(new THREE.CapsuleGeometry(.032, .06, 4, 10), { color: '#e8798a', roughness: .5 }); t.scale.z = .35; t.position.set(0, -.125, nz - .07); t.rotation.x = -.25; head.add(t); }
  if (tag) { const t = solid(new THREE.BoxGeometry(.016, .06, .05), { color: '#ffd21f', emissive: '#a87b00', emissiveIntensity: .35 }); t.position.set(ears === 'flop' ? .285 : .2, ears === 'flop' ? .0 : .24, .04); head.add(t); }
  g.add(head);
  // კუდი
  const T = [], tg = new THREE.Group(); tg.position.set(...tp);
  if (tail === 'stub') T.push({ a: [0, 0, 0], b: [0, .06, -.07], r: .06, r2: .045, c });
  else { const n = 9; let p = [0, 0, 0], a = tail === 'curl' ? 1.2 : pose === 'stand' ? .35 : pose === 'lie' ? -.32 : -.05;
    for (let i = 0; i < n; i++) { const L = tail === 'curl' ? .085 : .09, q = [p[0], p[1] + Math.sin(a) * L, p[2] - Math.cos(a) * L]; const bulge = tail === 'curl' ? .075 : .055 + .035 * Math.sin(i / n * 3);
      T.push({ a: p, b: q, r: bulge, c: i > n - 4 ? tip : c, k: .06 }); p = q; a += tail === 'curl' ? .52 : pose === 'stand' ? .1 : pose === 'lie' ? 0 : .06; } }
  tg.add(furry(sculpt(T, .028), fur * 1.5, 55)); g.add(tg); g.scale.setScalar(size);
  const ph = rnd() * 9;
  g.userData = { head, tail: tg, tick(t) {
    const wag = sleep ? .08 * Math.sin(t * 1.1 + ph) : Math.sin(t * 6 + ph) * .32 * (.35 + .65 * Math.max(0, Math.sin(t * .7 + ph)));
    tg.rotation.y = wag; tg.rotation.x = 0;
    if (sleep) { body.scale.y = 1 + .025 * Math.sin(t * 1.5); head.position.y = hp[1] + .008 * Math.sin(t * 1.5); }
    else { head.rotation.y = .32 * Math.sin(t * .43 + ph) + .1 * Math.sin(t * 1.1); head.rotation.z = .13 * Math.max(0, Math.sin(t * .31 + ph)) ; head.rotation.x = -.06 + .05 * Math.sin(t * .6); body.scale.set(1 + .008 * Math.sin(t * 2.4), 1, 1); }
  } };
  return g;
}

/* ---------- პატარა მოგზაური ---------- */
export function prince({ pose = 'sit', hug = 0, wind = 1 } = {}) {
  const g = new THREE.Group(), G = '#2f7a55', P = '#4d9468', K = '#f3c39b', B = '#6b3f22', c = [];
  let hy;
  const arm = (s, pts) => { for (let i = 0; i < pts.length - 1; i++) c.push({ a: pts[i], b: pts[i + 1], r: .088 - i * .01, r2: .076 - i * .008, c: G, k: .05 }); const e = pts[pts.length - 1]; c.push({ a: e, r: .062, c: K, k: .02 }); };
  if (pose === 'sit') {
    hy = 1.17; c.push({ a: [0, .3, 0], b: [0, .84, 0], r: .27, r2: .17, c: G }, { a: [0, .2, 0], s: [.37, .2, .33], c: G, k: .16 });
    for (const s of [1, -1]) c.push({ a: [s * .15, .22, .12], b: [s * .21, .42, .46], r: .12, r2: .1, c: P, k: .05 }, { a: [s * .21, .42, .46], b: [s * .18, .1, .66], r: .1, r2: .07, c: P, k: .05 }, { a: [s * .18, .06, .74], s: [.08, .065, .14], c: B, k: .02 });
    for (const s of [1, -1]) arm(s, hug === s ? [[s * .17, .84, 0], [s * .4, .72, -.08], [s * .66, .66, .02]] : [[s * .17, .84, 0], [s * .36, .6, .06], [s * .24, .42, .34]]);
  } else {
    hy = 1.52; c.push({ a: [0, .66, 0], b: [0, 1.18, 0], r: .22, r2: .155, c: G }, { a: [0, .58, 0], s: [.3, .16, .25], c: G, k: .14 });
    for (const s of [1, -1]) c.push({ a: [s * .11, .5, 0], b: [s * .12, .12, 0], r: .1, r2: .075, c: P, k: .05 }, { a: [s * .12, .06, .05], s: [.085, .07, .14], c: B, k: .02 });
    arm(1, [[.15, 1.17, 0], [.38, 1.1, .16], [.48, 1.34, .3]]); arm(-1, [[-.15, 1.17, 0], [-.33, .95, .02], [-.34, .72, .1]]);
  }
  c.push({ a: [0, hy - .3, 0], b: [0, hy - .1, 0], r: .085, c: K, k: .02 });
  g.add(solid(sculpt(c, .03, .07), { vertexColors: true, roughness: .92 }, { rim: '#9fe8c0', rimS: .4 }));
  const belt = solid(new THREE.TorusGeometry(pose === 'sit' ? .295 : .232, .026, 8, 40), { color: '#c98d35', roughness: .5 }); belt.rotation.x = Math.PI / 2; belt.position.y = pose === 'sit' ? .37 : .74; g.add(belt);
  const head = new THREE.Group(); head.position.y = hy; g.add(head);
  const f = [{ a: [0, 0, 0], s: [.225, .23, .22], c: K }, { a: [0, -.09, .05], s: [.16, .12, .15], c: K, k: .08 }, { a: [0, -.03, .225], r: .026, c: '#eba988', k: .03 }];
  for (const s of [1, -1]) f.push({ a: [s * .225, -.03, -.01], s: [.03, .055, .04], c: K, k: .03 }, { a: [s * .12, -.085, .165], s: [.045, .035, .025], c: '#f0a08a', k: .05 });
  head.add(solid(sculpt(f, .02), { vertexColors: true, roughness: .7 }, { rimS: .3 }));
  for (const s of [1, -1]) { const e = solid(S(.024), { color: '#1b2036', roughness: .15 }, { rimS: 0 }); e.scale.y = 1.35; e.position.set(s * .085, .0, .21); head.add(e); const w = new THREE.Mesh(S(.008, 6, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); w.position.set(s * .085 + .008, .014, .234); head.add(w); }
  const sm = solid(new THREE.TorusGeometry(.045, .007, 6, 14, Math.PI * .8), { color: '#a8513f' }, { rimS: 0 }); sm.rotation.z = Math.PI * 1.1; sm.position.set(0, -.09, .208); head.add(sm);
  // თმა: ქარისკენ გადაწეული კულულები
  const tuft = new THREE.CylinderGeometry(.012, .05, 1, 8, 9); tuft.translate(0, .5, 0); { const p = tuft.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = Math.pow(1 - y, .55) * (1.25 + .9 * Math.sin(y * 2.6)), r = Math.hypot(p.getX(i), p.getZ(i)) || 1; const k = r > .0001 ? .043 * w / r : 0; p.setXYZ(i, p.getX(i) * k * .62 + y * y * .3 - Math.max(0, y - .72) ** 2 * 1.9, y, p.getZ(i) * k * 1.25); } tuft.computeVertexNormals(); }
  const pts = []; for (let i = 0; i < 620; i++) { const y = 1 - 2 * (i + .5) / 620, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = V(Math.cos(a) * r, y, Math.sin(a) * r); if (y < -.5 || (n.z > .4 && y < .5) || (Math.abs(n.x) > .8 && y < .0 && n.z > -.2)) continue; pts.push(n); }
  const hair = new THREE.InstancedMesh(tuft, mat({ roughness: .5, color: '#fff' }, { rim: '#ffdf8a', rimS: .35, sway: .14 }), pts.length), O = new THREE.Object3D(), C = new THREE.Color(), Mx = new THREE.Matrix4();
  pts.forEach((n, i) => { const f = V(wind, .1, -.1), d = f.addScaledVector(n, -f.dot(n)).normalize().multiplyScalar(.9).addScaledVector(n, .5 + rnd() * .42).add(V((rnd() - .5) * .35, .12 + (rnd() - .5) * .35, (rnd() - .5) * .35)).normalize(), X = n.clone().negate().addScaledVector(d, n.dot(d)).normalize(), Z = X.clone().cross(d);
    O.quaternion.setFromRotationMatrix(Mx.makeBasis(X, d, Z)); O.position.copy(n).multiplyScalar(.195); O.scale.set(1, .26 + rnd() * .15, 1); O.scale.x = O.scale.z = .95 + rnd() * .4; O.updateMatrix(); hair.setMatrixAt(i, O.matrix); hair.setColorAt(i, C.setHSL(.098 + rnd() * .03, .88, .4 + rnd() * .15)); });
  head.add(hair);
  // შარფი
  const Y = { color: '#f4bb2a', roughness: .8, side: THREE.DoubleSide }, ring = solid(new THREE.TorusGeometry(.135, .068, 12, 30), Y, { rim: '#fff0b0', rimS: .55 }); ring.rotation.x = Math.PI / 2; ring.scale.z = 1.15; ring.position.y = hy - .23; g.add(ring);
  const ribs = [0, 1].map(k => { const m = solid(new THREE.PlaneGeometry(1, 1, 34, 4), Y, { rim: '#fff0b0', rimS: .4 }); m.frustumCulled = false; m.scale.x = wind; m.position.set(.08 * wind, hy - .22, pose === 'sit' ? -.1 : -.12); g.add(m); return { m, k, L: k ? 1.25 : 1.6 }; });
  const ph = rnd() * 6;
  g.userData = { head, tick(t) {
    head.rotation.y = .16 * Math.sin(t * .37 + ph); head.rotation.x = -.13 + .05 * Math.sin(t * .29 + ph); head.rotation.z = .05 * Math.sin(t * .5);
    for (const { m, k, L } of ribs) { const p = m.geometry.attributes.position;
      for (let j = 0; j <= 4; j++) for (let i = 0; i <= 34; i++) { const u = i / 34, v = j / 4 - .5, a = u * u; const w = .13 + .09 * u;
        const y = -.42 * a * (k ? 1.25 : .55) + Math.sin(t * 2.6 - u * 6.5 + k * 1.7) * .13 * u, z = Math.sin(t * 1.9 - u * 5 + k) * .16 * u - .12 * u;
        p.setXYZ(j * 35 + i, u * L * (k ? .8 : 1), y + v * w * Math.cos(u * 1.4 + Math.sin(t + u * 3) * .5), z + v * w * Math.sin(u * 1.4 + Math.sin(t + u * 3) * .5) - v * .03); }
      p.needsUpdate = true; m.geometry.computeVertexNormals(); }
  } };
  return g;
}

/* ---------- ვარსკვლავი ---------- */
export const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .44 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const e = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelThickness: .2, bevelSize: .16, bevelSegments: 2 }); e.translate(0, 0, -.03); return e; })();
export const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.42)'); g.addColorStop(.5, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };
export function star(size = 1) { const g = new THREE.Group(), m = mat({ color: '#e9bd76', emissive: '#ffc163', emissiveIntensity: .5, roughness: .42, metalness: .25, flatShading: true }, { rim: '#fff3cf', rimS: .5 }); const b = new THREE.Mesh(starGeo, m), h = glow('#ffc879', 5.2, .4); g.add(h, b); g.scale.setScalar(size); g.userData = { b, m, h, lit(v) { m.emissiveIntensity = .22 + v * 1.25; h.material.opacity = .1 + v * .62; } }; return g; }

/* ---------- ვარდი: ფესვიდან ყვავილამდე ---------- */
function vine(pts, r0, r1, c0, c1, glowS = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), N = 70, R = 9, g = new THREE.TubeGeometry(curve, N, 1, R, false), p = g.attributes.position, ctr = [], uu = [], q = V(0, 0, 0);
  for (let i = 0; i <= N; i++) { const u = i / N; curve.getPointAt(u, q); const r = r0 + (r1 - r0) * u; for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; ctr.push(q.x, q.y, q.z); uu.push(u); p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } }
  g.setAttribute('ctr', new THREE.Float32BufferAttribute(ctr, 3)); g.setAttribute('uu', new THREE.Float32BufferAttribute(uu, 1));
  const grow = { value: 0 }, m = new THREE.MeshStandardMaterial({ roughness: .7 });
  m.customProgramCacheKey = () => 'vine';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uG: grow, uT: clock, c0: { value: new THREE.Color(c0) }, c1: { value: new THREE.Color(c1) }, uE: { value: glowS } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ctr;attribute float uu;uniform float uG;varying float vU;').replace('#include <begin_vertex>', 'vU=uu;vec3 transformed=mix(ctr,position,smoothstep(0.,.22,uG*1.22-uu));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uG,uT,uE;uniform vec3 c0,c1;varying float vU;').replace('#include <color_fragment>', 'if(vU>uG*1.22)discard;diffuseColor.rgb=mix(c0,c1,vU);')
      .replace('#include <opaque_fragment>', 'float pulse=pow(.5+.5*sin(vU*9.+uT*2.6),6.);outgoingLight+=mix(c0,c1,vU)*uE*(.35+pulse*1.6)+vec3(1.,.75,.6)*uE*smoothstep(.12,.0,abs(uG*1.22-.06-vU))*step(uG,.98);\n#include <opaque_fragment>'); };
  const mesh = new THREE.Mesh(g, m); return { mesh, curve, set: v => grow.value = Math.min(1, Math.max(0, v)) };
}
export function rose() {
  const g = new THREE.Group(), roots = [], add = (p, a, b, d, s = 1) => { const v = vine(p, a, b, '#ffd9b0', '#e9869a', .55); g.add(v.mesh); roots.push({ v, d, s }); };
  const z = .07;
  add([[0, .04, 0], [.02, -.25, z], [-.03, -.62, z], [.05, -1.0, z], [.0, -1.42, z]], .05, .008, 0);
  const R = [[-1, .16, .62, .75], [1, .22, .7, .62], [-1, .42, .55, 1.02], [1, .5, .5, 1.12], [-1, .7, .3, 1.3], [1, .78, .36, 1.32], [1, .1, .95, .42], [-1, .08, .98, .4]];
  R.forEach(([s, y, x, e], i) => { add([[0, -y, z], [s * x * .3, -y - .06, z + .02], [s * x * .68, -(y + e) / 2 - .02, z], [s * x, -e, z]], .03, .005, .12 + y * .35);
    add([[s * x * .5, -(y * .6 + e * .4) , z], [s * x * .62, -(y + e) / 2 - .16, z + .02], [s * x * .58, -e - .14, z]], .013, .003, .45 + y * .25); });
  const stem = vine([[0, 0, 0], [.07, .4, .03], [-.05, .85, .0], [.05, 1.28, .03], [.02, 1.6, .05]], .04, .026, '#3c6b3c', '#7dbb5a', .06); g.add(stem.mesh);
  // ფოთლები
  const lg = new THREE.PlaneGeometry(1, 1, 8, 10); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + .5, x = p.getX(i); const w = Math.sin(Math.pow(u, .75) * Math.PI) * .5 * (1 + .1 * Math.sin(u * 40)); p.setXYZ(i, x * w * 1.25, u, Math.abs(x) * w * .5 + u * (1 - u) * .22); } lg.computeVertexNormals(); }
  const leaves = [[.2, .5, 1, .34], [.38, 3.5, 1.1, .4], [.56, .1, 1, .36], [.72, 3.0, .9, .27]].map(([u, a, tilt, s]) => { const o = new THREE.Group(); o.position.copy(stem.curve.getPointAt(u)); o.rotation.set(0, a, 0); const m = solid(lg, { color: '#5fa04e', side: THREE.DoubleSide, roughness: .6 }, { rim: '#d8ff9a', rimS: .35 }); m.rotation.x = tilt; o.add(m); g.add(o); return { o, u, s, m, tilt }; });
  const thorns = [.13, .28, .47, .63].map((u, i) => { const m = solid(new THREE.ConeGeometry(.018, .075, 6), { color: '#c9805a' }); m.position.copy(stem.curve.getPointAt(u)); const s = i % 2 ? 1 : -1; m.position.x += s * .05; m.rotation.z = -s * 1.25; g.add(m); return { m, u }; });
  // ყვავილი
  const flower = new THREE.Group(); flower.position.copy(stem.curve.getPointAt(1)); flower.rotation.x = .78; g.add(flower);
  const pg = new THREE.PlaneGeometry(1, 1, 10, 12); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + .5, x = p.getX(i) * 2; const w = Math.pow(Math.sin(Math.min(1, u * 1.02 + .06) * Math.PI * .62), .8) * .42 * (1 - Math.pow(Math.max(0, u - .82) / .18, 2) * .35); const a = x * 1.05; p.setXYZ(i, Math.sin(a) * w, u * .62 - .035 * x * x * u, (Math.cos(a) - 1) * -w * .75 - .16 * Math.sin(u * Math.PI) + .3 * Math.pow(Math.max(0, u - .62), 2) * 2.4); } pg.computeVertexNormals(); }
  const petals = []; const n = 28; for (let i = 0; i < n; i++) { const t = i / (n - 1), o = new THREE.Group(); o.rotation.y = i * 2.39996; const m = solid(pg, { color: new THREE.Color().setHSL(.955 - .015 * t, .74, .42 + .24 * t), emissive: '#ff4f7c', emissiveIntensity: .1 + .12 * (1 - t), side: THREE.DoubleSide, roughness: .55 }, { rim: '#ffd0de', rimS: .3 }); m.position.z = .015 + .05 * t; o.add(m); flower.add(o); petals.push({ o, m, t }); }
  for (let i = 0; i < 5; i++) { const o = new THREE.Group(); o.rotation.y = i * 1.2566; const m = solid(lg, { color: '#5a9a4a', side: THREE.DoubleSide }); m.scale.set(.2, .34, .3); o.add(m); flower.add(o); petals.push({ o, m, sepal: true }); }
  const light = glow('#ff7f9f', 3.2, 0); flower.add(light); light.position.y = .3;
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  g.userData = { flower, set(p, t) {
    for (const r of roots) r.v.set(sm(r.d * .26, .2 + r.d * .22, p)); const s = sm(.26, .62, p); stem.set(s);
    for (const l of leaves) { const k = sm(l.u, l.u + .3, s * 1.32); l.o.scale.setScalar(Math.max(.0001, k * l.s)); l.m.rotation.x = l.tilt * (.35 + .65 * k) + .05 * Math.sin(t * 1.3 + l.u * 9); }
    for (const h of thorns) h.m.scale.setScalar(Math.max(.0001, sm(h.u, h.u + .15, s * 1.2)));
    const bud = sm(.56, .7, p), op = sm(.68, .97, p); flower.scale.setScalar(Math.max(.0001, bud * (.42 + .3 * op)));
    for (const q of petals) { if (q.sepal) { q.m.rotation.x = .12 + op * 1.75; continue; } const b = .04 + q.t * .1, e = .06 + Math.pow(q.t, 1.15) * 1.28; q.m.rotation.x = b + (e - b) * op + .015 * Math.sin(t * 1.4 + q.t * 7); q.m.scale.setScalar(.5 + .42 * q.t * (.55 + .45 * op) + .08 * op); }
    light.material.opacity = op * (.16 + .05 * Math.sin(t * 1.8)); light.scale.setScalar(3 + op * 2);
    stem.mesh.rotation.z = 0; g.rotation.z = .018 * Math.sin(t * .9);
  } };
  return g;
}
