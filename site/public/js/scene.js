import * as THREE from 'three';
import { EffectComposer } from './../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './../vendor/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './../vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './../vendor/addons/postprocessing/OutputPass.js';
import { FXAAPass } from './../vendor/addons/postprocessing/FXAAPass.js';
import { clock, mat, solid, sculpt, reveal } from './sculpt.js';
import { dog, prince, rose, star, glow, glowTex, rnd } from './actors.js';
import { HEROES } from './stories.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 600;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

/* ხმაური პლანეტის ზედაპირისთვის */
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), h = (i, j, k) => hash(X + i, Y + j, Z + k); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), a), lerp(h(0, 1, 0), h(1, 1, 0), a), b), lerp(lerp(h(0, 0, 1), h(1, 0, 1), a), lerp(h(0, 1, 1), h(1, 1, 1), a), b), c); };
const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .28 + noise(x * 4.3, y * 4.3, z * 4.3) * .17;
function planet(R, lowC, highC, { rough = .035, detail = 48, freq = 3, flat = .5, craters = 0 } = {}) {
  const g = new THREE.IcosahedronGeometry(R, detail), p = g.attributes.position, c = [], A = new THREE.Color(lowC), B = new THREE.Color(highC), C = new THREE.Color(), v = V();
  const cr = Array.from({ length: craters }, () => { const a = rnd() * 6.28, y = rnd() * 1.5 - .85; const s = Math.sqrt(Math.max(0, 1 - y * y)); return [V(Math.cos(a) * s, y, Math.sin(a) * s).normalize(), .1 + rnd() * .16]; });
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let n = fbm(v.x * freq + 9, v.y * freq + 4, v.z * freq + 7), d = (n - .5) * 2;
    for (const [q, r] of cr) { const a = v.distanceTo(q) / r; if (a < 1.25) d += a < 1 ? (a * a - 1) * .9 + .25 : (1.25 - a); }
    d *= lerp(1, 1 - flat, clamp((v.y - .8) * 6, 0, 1)); v.multiplyScalar(R * (1 + d * rough)); p.setXYZ(i, v.x, v.y, v.z);
    C.copy(A).lerp(B, clamp(n * 1.5 - .25 + d * .2, 0, 1)); c.push(C.r, C.g, C.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = solid(g, { vertexColors: true, roughness: .95 }, { rim: '#7fc4d8', rimS: .55 }); m.position.y = -R; return m;
}
function grass(R, count, spread, { a = '#2f6b2c', b = '#a7d052', h = .3 } = {}) {
  const g = new THREE.PlaneGeometry(.035, 1, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5; p.setXYZ(i, p.getX(i) * (1 - y * .92), y, y * y * .3); } g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, mat({ side: THREE.DoubleSide, roughness: .8, color: '#fff' }, { sway: .28, rim: '#dfff9a', rimS: .12 }), count), O = new THREE.Object3D(), A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color();
  for (let i = 0; i < count; i++) { const t = Math.sqrt(rnd()) * spread, f = rnd() * 6.283, n = V(Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)); O.position.copy(n).multiplyScalar(R * .996); O.position.y -= R; O.quaternion.setFromUnitVectors(V(0, 1, 0), n.clone().add(V(rnd() - .5, 0, rnd() - .5).multiplyScalar(.5)).normalize()); O.rotateY(rnd() * 6.28); O.scale.set(1, h * (.45 + rnd() * .8), h); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.copy(A).lerp(B, rnd() * (1 - t / spread * .55))); }
  m.frustumCulled = false; return m;
}
const box = (w, h, d, c, o = {}) => solid(new THREE.BoxGeometry(w, h, d), { color: c, ...o }), cyl = (a, b, h, c, o = {}, s = 14) => solid(new THREE.CylinderGeometry(a, b, h, s), { color: c, ...o });
const at = (m, x, y, z, rx = 0, ry = 0, rz = 0) => (m.position.set(x, y, z), m.rotation.set(rx, ry, rz), m);
const grp = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };

/* ---------- გმირების რეკვიზიტი ---------- */
const lamp = (h = 1.7, c = '#ffcf7a') => { const l = at(solid(new THREE.SphereGeometry(.11, 16, 12), { color: c, emissive: c, emissiveIntensity: 1.6 }), 0, h, 0), gl = glow(c, 1.7, .5); gl.position.y = h; const g = grp(at(cyl(.025, .045, h, '#2b3340', { metalness: .5, roughness: .5 }), 0, h / 2, 0), l, gl, at(cyl(.02, .17, .1, '#2b3340'), 0, h + .15, 0), at(cyl(.09, .11, .08, '#2b3340'), 0, .04, 0)); g.userData.tick = t => { const f = .85 + .15 * Math.sin(t * 2.1) * Math.sin(t * 7.3); l.material.emissiveIntensity = 1.7 * f; gl.material.opacity = .5 * f; }; return g; };
const pine = (s, snow) => { const g = new THREE.Group(); g.add(at(cyl(.04, .06, .25, '#5b3b26'), 0, .12, 0)); for (let i = 0; i < 3; i++) { g.add(at(cyl(.02, .32 - i * .08, .42, '#24564a', {}, 9), 0, .4 + i * .25, 0)); if (snow) g.add(at(cyl(.015, .22 - i * .06, .26, '#eaf4fa', {}, 9), 0, .5 + i * .25, 0)); } g.scale.setScalar(s); return g; };
const PROPS = {
  kupata(g) { // ზებრა, შუქნიშანი, პალმა
    for (let i = 0; i < 5; i++) g.add(at(box(.17, .03, .62, '#f3efe4'), -.62 + i * .31, .015 - Math.abs(i - 2) ** 2 * .022, .55, .22, 0, (2 - i) * .13));
    const l = ['#ff5a4d', '#ffc94a', '#5fe08a'].map((c, i) => at(solid(new THREE.SphereGeometry(.06, 14, 10), { color: c, emissive: c, emissiveIntensity: .2 }), 0, .16 - i * .16, .07));
    const tl = grp(at(cyl(.025, .03, 1.3, '#2b3340'), 0, .6, 0), at(grp(box(.19, .5, .13, '#232a35'), ...l), 0, 1.45, 0)); at(tl, -.72, -.24, -.1, 0, .25, .14); g.add(tl);
    const pal = new THREE.Group(), leaf = new THREE.ConeGeometry(.12, .8, 5); leaf.translate(0, .36, 0); for (let i = 0; i < 5; i++) pal.add(at(cyl(.045, .055, .3, '#8a6240', {}, 9), i * i * .014, .13 + i * .27, 0, 0, 0, -.08 * i)); for (let i = 0; i < 9; i++) { const f = solid(leaf, { color: '#3f9a5a', flatShading: true }); f.scale.z = .25; const o = grp(f); o.position.set(.24, 1.38, 0); o.rotation.y = i * .7; f.rotation.x = 1.25 + (i % 2) * .5; pal.add(o); } at(pal, .74, -.24, -.4); g.add(pal);
    return t => l.forEach((m, i) => m.material.emissiveIntensity = (Math.floor(t / 2.2) % 3) === (2 - i) ? 2.2 : .12);
  },
  hachiko(g) { const L = lamp(1.75); at(L, -.85, -.15, -.1); g.add(L, at(grp(at(box(.8, .05, .3, '#8b5a36'), 0, .3, 0), at(box(.8, .2, .04, '#8b5a36'), 0, .52, -.14, -.15), at(box(.05, .3, .26, '#2b3340'), -.33, .15, 0), at(box(.05, .3, .26, '#2b3340'), .33, .15, 0)), .8, -.14, -.35, 0, -.35, -.1));
    g.add(at(grp(at(box(.72, .3, .04, '#f6efe0'), 0, 0, 0), at(box(.72, .07, .045, '#c4412f'), 0, -.08, .002)), .02, 1.75, -.75), at(cyl(.02, .02, 1.7, '#2b3340'), -.28, .85, -.77), at(cyl(.02, .02, 1.7, '#2b3340'), .32, .85, -.77)); return L.userData.tick; },
  togo(g) { g.add(at(pine(1, 1), -.95, -.22, -.35, 0, 0, .12), at(pine(.7, 1), -.62, -.12, -.8), at(pine(.8, 1), 1.0, -.26, -.5, 0, 0, -.2));
    const s = new THREE.Group(); for (const z of [-.16, .16]) { s.add(at(box(.95, .03, .04, '#b5773c'), 0, .05, z), at(solid(new THREE.TorusGeometry(.12, .018, 6, 12, 1.6), { color: '#b5773c' }), .47, .17, z, 0, 0, -1.6)); for (const x of [-.3, .05]) s.add(at(box(.03, .15, .03, '#b5773c'), x, .13, z)); } s.add(at(box(.72, .03, .36, '#c98d4c'), -.1, .21, 0), at(box(.34, .2, .27, '#e9dfc8'), -.02, .32, 0), at(box(.36, .04, .29, '#b8402f'), -.02, .32, 0)); at(s, .78, -.13, .15, 0, .5, -.12); g.add(s); },
  barry(g) { for (const [x, z, h, r] of [[-1.05, -.75, 1.6, .7], [.95, -.85, 1.95, .8], [.1, -1.15, 1.35, .7]]) { const m = new THREE.ConeGeometry(r, h, 7, 6), p = m.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + .5; if (y > .02 && y < .98) { p.setX(i, p.getX(i) * (1 + (hash(i, 1, 2) - .5) * .35)); p.setZ(i, p.getZ(i) * (1 + (hash(i, 3, 2) - .5) * .35)); } const k = y > .52 ? [.92, .96, 1] : [.2, .27, .36]; c.push(...k); } m.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); m.computeVertexNormals(); g.add(at(solid(m, { vertexColors: true, flatShading: true }, { rim: '#9ed8ef' }), x, h / 2 - .5, z)); } },
  stubby(g) { const hel = grp(solid(new THREE.SphereGeometry(.19, 24, 10, 0, 6.3, 0, 1.45), { color: '#5d6b45', side: THREE.DoubleSide, roughness: .6 }), at(solid(new THREE.RingGeometry(.17, .31, 28), { color: '#525f3d', side: THREE.DoubleSide }), 0, .02, 0, -1.57)); at(hel, .62, .02, .38, -.25, 0, -.2); g.add(hel);
    const post = grp(...[-.95, -.45, .95].map((x, i) => at(cyl(.025, .03, .8, '#6d4a30', {}, 7), x, .15, -.35, 0, 0, (i - 1) * -.18))); g.add(post); const heads = [];
    for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = .55 + rnd() * .55, x = Math.cos(a) * r, z = Math.sin(a) * r * .8, h = .2 + rnd() * .22, y = -r * r * .34; const o = grp(at(cyl(.007, .009, h, '#4f8a45', {}, 5), 0, h / 2, 0), at(solid(new THREE.SphereGeometry(.055, 10, 6, 0, 6.3, 0, 1.7), { color: '#e23b32', emissive: '#7a0f0a', emissiveIntensity: .6, side: THREE.DoubleSide }), 0, h, 0, 3.1), at(solid(new THREE.SphereGeometry(.018, 8, 6), { color: '#1a1220' }), 0, h + .0, 0)); o.position.set(x, y, z); if (Math.abs(x) < .4 && z > -.4) continue; heads.push(o); g.add(o); } return t => heads.forEach((o, i) => o.rotation.z = .12 * Math.sin(t * 1.5 + i)); },
  fido(g) { for (const [x, z, s] of [[-1, -.5, 1], [-.65, -.85, 1.2], [1.05, -.6, .85]]) { const c = solid(new THREE.SphereGeometry(.17, 14, 16), { color: '#2c5a40', roughness: 1 }); c.scale.set(1, 4.2, 1); g.add(at(grp(at(c, 0, .82, 0), at(cyl(.03, .04, .3, '#5b3b26'), 0, .1, 0)), x, -.3, z)); g.children.at(-1).scale.setScalar(s); }
    const L = lamp(1.45); at(L, .72, -.1, -.05); g.add(L, at(grp(at(cyl(.02, .025, 1.5, '#d8d3c4'), 0, .7, 0), at(solid(new THREE.CylinderGeometry(.2, .2, .03, 28), { color: '#2f69b0' }), 0, 1.45, .02, 1.57), at(box(.2, .12, .02, '#fff8e8'), 0, 1.46, .045), at(box(.3, .16, .02, '#f0c14a'), 0, 1.15, .02)), -.6, -.08, .05, 0, .2, .06)); return L.userData.tick; },
  laika(g) { const r = new THREE.Group(), sat = grp(solid(new THREE.SphereGeometry(.12, 20, 14), { color: '#cfd8e2', metalness: .9, roughness: .25 })); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const w = cyl(.004, .006, .5, '#dfe7ee', { metalness: .8, roughness: .3 }, 5); w.geometry.translate(0, .28, 0); w.rotation.set(a * .5, 0, 1.57 + b * .5); sat.add(w); } sat.position.x = 1.35; r.add(sat); const o = solid(new THREE.TorusGeometry(1.35, .004, 6, 120), { color: '#f2c66d', emissive: '#f2c66d', emissiveIntensity: .8 }); o.rotation.x = Math.PI / 2; r.add(o); r.position.y = .75; r.rotation.set(.32, 0, .22); g.add(r);
    const k = at(grp(at(solid(new THREE.ConeGeometry(.17, .5, 20), { color: '#e9e4d8' }), 0, 1.12, 0), at(cyl(.17, .2, .8, '#e9e4d8', {}, 20), 0, .48, 0), at(cyl(.205, .205, .08, '#c4412f', {}, 20), 0, .25, 0), ...[0, 2.1, 4.2].map(a => at(box(.03, .3, .2, '#c4412f'), Math.sin(a) * .23, .1, Math.cos(a) * .23, 0, a))), -.85, -.2, -.45, 0, 0, .12); g.add(k); return t => { r.rotation.y = t * .5; }; },
  roselle(g) { for (let i = 0; i < 8; i++) g.add(at(box(.7, .13, .26, i % 2 ? '#d9cdb7' : '#c9bba2'), .55 - i * .02, -.1 + i * .13, -.35 - i * .2)); const ray = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 4, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: clock }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT;void main(){gl_FragColor=vec4(1.,.86,.6,.26*pow(1.-u.y,1.6)*(.85+.15*sin(uT)));}' })); g.add(at(ray, .4, 2.6, -1.85), at(grp(at(solid(new THREE.TorusGeometry(.2, .018, 8, 26, 3.2), { color: '#8a4a26' }), 0, 0, 0), at(solid(new THREE.TorusGeometry(.225, .02, 8, 26), { color: '#8a4a26' }), 0, -.23, .0)), 0, .98, -.02, -.2)); },
};

export class World {
  constructor(canvas, start = 'home', hero = 0) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, .1, 160); this.t = 0; this.mouse = V(); this.mx = V(); this.anim = []; this.st = {}; this.bloomP = 0; this.growT = 0; this.active = 0; this.ringA = 0; this.starFill = 0;
    this.scene.add(new THREE.HemisphereLight('#7fa6d8', '#2a2f45', 1.15)); const key = new THREE.DirectionalLight('#cfe2ff', 2.1); key.position.set(-5, 7, 5); this.scene.add(key); const back = new THREE.DirectionalLight('#ffc98a', 1.5); back.position.set(6, 4, -6); this.scene.add(back);
    this.pl = [new THREE.PointLight('#ffb35c', 0, 14, 1.6), new THREE.PointLight('#ff6f95', 0, 12, 1.6)]; this.scene.add(...this.pl);
    this.active = this.ringA = hero; this.mk = { home: () => this.home(), rose: () => this.roseStation(), stories: () => this.ring(), write: () => this.writeStation(), law: () => this.lawStation() };
    this.sky(); this.go(start, true);
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 })); this.comp.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .7, .82); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass()); this.fxaa = new FXAAPass(); this.fxaa.enabled = false; this.comp.addPass(this.fxaa);
    // სუსტ ვიდეობარათზე ავტომატურად ვამსუბუქებთ: ჯერ კიდეების გლუვობას, მერე გარჩევადობას
    const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; if (/UHD|HD Graphics|SwiftShader|Mali|Adreno|PowerVR/i.test(gpu)) this.light();
    this.resize(); addEventListener('resize', () => this.resize()); addEventListener('pointermove', e => this.mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0), { passive: true });
    this.dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.75); this.slow = 0; this.last = performance.now(); const loop = n => { this.raf = requestAnimationFrame(loop); this.frame(n); }; loop(this.last);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(this.raf); if (!document.hidden) { this.last = performance.now(); loop(this.last); } });
  }
  light() { this.lite = true; for (const k of ['renderTarget1', 'renderTarget2']) { this.comp[k].samples = 0; this.comp[k].dispose(); } this.fxaa.enabled = true; }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.dpr || 1.5); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.dpr || 1.5); this.comp.setSize(w, h); this.bloom.setSize(w * .4, h * .4); this.cam.aspect = w / h; this.wide = w > 900; this.shiftNow = null; }
  station(name, x, cfg) { const g = new THREE.Group(); g.position.x = x; this.scene.add(g); this.st[name] = { g, x, ...cfg }; return g; }

  /* ---------- ცა ---------- */
  sky() {
    const S = this.skyG = new THREE.Group(); this.scene.add(S);
    this.su = { uT: clock, uGlow: { value: new THREE.Color('#e2587f') }, uG: { value: 0 }, uP: { value: V(0, .1, -1) } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.su, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform float uT,uG;uniform vec3 uGlow,uP;
      float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
      void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(vec3(.008,.05,.075),vec3(.009,.022,.058),smoothstep(-.12,.34,y));c=mix(c,vec3(.004,.009,.03),smoothstep(.25,.85,y));
      float q=n(v*3.+vec3(uT*.012,0.,0.))*.6+n(v*7.-vec3(0.,uT*.015,0.))*.4;c+=vec3(.007,.024,.04)*smoothstep(.45,.85,q)*smoothstep(.6,.0,abs(y-.1));c+=vec3(.017,.007,.027)*smoothstep(.52,.9,n(v*4.+5.))*smoothstep(-.1,.4,y);
      float g=pow(max(dot(v,normalize(uP)),0.),26.);c+=uGlow*g*uG*.17;c+=(h(v*900.)-.5)*.004;gl_FragColor=vec4(c,1.);}` })); S.add(dome);
    // მტვერი და შორეული ვარსკვლავები
    const N = small ? 900 : 1600, p = [], a = [], c = []; for (let i = 0; i < N; i++) { const gold = i % 7 === 0, d = gold ? 12 + rnd() * 26 : 70 + rnd() * 30, th = (rnd() - .5) * 2.7, ph = (rnd() - .28) * 1.35; p.push(Math.sin(th) * Math.cos(ph) * d, Math.sin(ph) * d, -Math.cos(th) * Math.cos(ph) * d); a.push(gold ? 2.2 + rnd() * rnd() * 11 : 1 + rnd() * 2.6, rnd() * 6.28, gold ? 1 : 0); c.push(...(gold ? [1, .62 + rnd() * .15, .28] : [.8, .88, 1])); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); pg.setAttribute('a', new THREE.Float32BufferAttribute(a, 3)); pg.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); this.pr = { value: 1 };
    const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: clock, pr: this.pr }, vertexShader: `attribute vec3 a,col;uniform float uT,pr;varying vec3 c;varying float o,g;void main(){vec3 q=position;q+=a.z*vec3(sin(uT*.13+a.y),sin(uT*.17+a.y*2.),0.)*.7;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=a.x*pr;c=col;g=a.z;o=mix(.35+.65*pow(.5+.5*sin(uT*(.8+fract(a.y*3.)*1.6)+a.y),2.),.35+.4*sin(uT*.9+a.y*3.)*.5+.2,a.z);}`, fragmentShader: 'varying vec3 c;varying float o,g;void main(){float r=length(gl_PointCoord-.5)*2.;float s=mix(exp(-r*r*3.5),smoothstep(1.,.55,r)*.5+exp(-r*r*7.)*.9,g);if(r>1.)discard;gl_FragColor=vec4(c*o,s*o);}' })); S.add(pts);
    // ნამგალა მთვარეები
    for (const [x, y, z, r, a] of [[-17.5, 9.2, -42, 2.5, [.8, -.42, -.32]], [17.5, 8.6, -44, 1.8, [-.82, -.36, -.3]], [-9, 10.2, -46, .5, [.8, .1, .1]], [6.5, 7.6, -46, .55, [.8, -.1, .1]]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { L: { value: V(...a).normalize() } }, vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;uniform vec3 L;void main(){vec3 N=normalize(n);float e=smoothstep(.0,.35,N.z);float l=smoothstep(.86,1.06,length(N.xy+normalize(L.xy)*.42));gl_FragColor=vec4(mix(vec3(.02,.05,.08),vec3(.62,.84,.88),l),(l*.95+.07)*e);}' })); m.position.set(x, y, z); S.add(m); }
    // ხუთქიმიანი ვარსკვლავები
    const L = [[-.93, .8, .34], [-.74, .93, .26], [-.55, .72, .3], [-.36, .9, .36], [-.18, .66, .24], [-.04, .86, .5], [.13, .7, .3], [.27, .93, .32], [.4, .56, .24], [.5, .8, .44], [.66, .62, .28], [.76, .9, .36], [.9, .7, .4], [.97, .42, .26], [.6, .36, .2], [.12, .42, .19], [-.98, .46, .24], [-.3, .5, .18], [.32, .3, .17], [.84, .2, .2]];
    this.stars = L.map(([x, y, s], i) => { const d = 17 + (i * 7 % 5) * 2.2, o = star(s * d / 17 * 1.12), hm = V(x * d * .62, (y - .13) * d * .335, -d); o.position.copy(hm); o.rotation.set((rnd() - .5) * .5, (rnd() - .5) * .8, (rnd() - .5) * .7); S.add(o); return { o, hm, s: o.scale.x, x, rz: o.rotation.z, st: 0, k: 0 }; });
    // კუდი და ნაპერწკლები
    const M = this.M = 260, fg = new THREE.BufferGeometry(); this.fx = { p: new Float32Array(M * 3), a: new Float32Array(M), s: new Float32Array(M), v: Array.from({ length: M }, () => V()), i: 0 }; fg.setAttribute('position', new THREE.BufferAttribute(this.fx.p, 3)); fg.setAttribute('al', new THREE.BufferAttribute(this.fx.a, 1)); fg.setAttribute('sz', new THREE.BufferAttribute(this.fx.s, 1));
    this.fx.pts = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { pr: this.pr }, vertexShader: 'attribute float al,sz;uniform float pr;varying float o;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=sz*pr*al*18./-m.z;o=al;}', fragmentShader: 'varying float o;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.,.95,.75),o),exp(-r*r*3.)*o);}' })); this.fx.pts.frustumCulled = false; S.add(this.fx.pts); this.nextFall = 3.5; this.falls = 0;
  }
  spark(p, v, s) { const f = this.fx, i = f.i = (f.i + 1) % this.M; f.p.set([p.x, p.y, p.z], i * 3); f.a[i] = 1; f.s[i] = s; f.v[i].copy(v); }
  fall(k) { const c = this.stars.filter(s => s.st === 0 && s.hm.y > 1.4); const s = k ?? c[Math.floor(Math.random() * c.length)]; if (s) { s.st = 1; s.k = 0; s.dir = s.x > 0 ? -1 : 1; this.falls++; } }
  tickSky(t, dt) {
    this.pr.value = this.r.getPixelRatio(); this.skyG.position.copy(this.cam.position); this.skyG.quaternion.identity();
    if (!calm && t > this.nextFall) { this.fall(); this.nextFall = t + 5.5 + Math.random() * 4; }
    const beat = t * 1.5, tmp = V();
    for (const s of this.stars) { const o = s.o, w = Math.pow(.5 + .5 * Math.sin(beat - s.x * 3.4), 4), idle = () => { o.position.set(s.hm.x, s.hm.y + .1 * Math.sin(t * .7 + s.x * 9), s.hm.z); o.rotation.y = .5 * Math.sin(t * .5 + s.x * 7); o.rotation.z = s.rz + .06 * Math.sin(t * .8 + s.x * 5); };
      if (s.st === 0) { idle(); o.userData.lit(w); o.scale.setScalar(s.s * (1 + .07 * w)); }
      else if (s.st === 1) { s.k += dt / 1.1; idle(); o.position.x += Math.sin(t * 46) * .05 * s.k; o.rotation.z += Math.sin(t * 38) * .16 * s.k; o.userData.lit(.4 + s.k * 1.3); if (s.k >= 1) { s.st = 2; s.k = 0; for (let i = 0; i < 16; i++) this.spark(o.position, tmp.set(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(2.4), 5); } }
      else if (s.st === 2) { s.k += dt / 2; const k = s.k, e = k * k * (1.6 - .6 * k); o.position.set(s.hm.x + s.dir * e * 6.5, s.hm.y + Math.sin(Math.min(1, k * 3.2) * Math.PI) * .22 - e * (s.hm.y + 6.4), s.hm.z + e * 3); o.rotation.z += dt * (3 + 9 * k) * -s.dir; o.userData.lit(1.7); o.scale.setScalar(s.s * (1 - .35 * k));
        for (let i = 0; i < 3; i++) this.spark(tmp.copy(o.position).add(V((Math.random() - .5) * .25, (Math.random() - .5) * .25, 0)), V((Math.random() - .5) * .5 - s.dir * .5, .7 * Math.random(), 0), 3 + 8 * Math.random());
        if (k >= 1) { s.st = 3; s.k = 0; for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI; this.spark(o.position, V(Math.cos(a) * 3.4 * Math.random(), 1 + Math.sin(a) * 4.4 * Math.random(), 0), 4 + 7 * Math.random()); } o.visible = false; } }
      else { s.k += dt / 5; if (s.k > .55) { o.visible = true; idle(); const q = clamp((s.k - .55) / .45, 0, 1), b = 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2); o.scale.setScalar(Math.max(.001, s.s * b)); o.userData.lit(1.4 * (1 - q) + w * q); } if (s.k >= 1) s.st = 0; } }
    const f = this.fx; for (let i = 0; i < this.M; i++) if (f.a[i] > 0) { f.a[i] = Math.max(0, f.a[i] - dt * (.55 + (i % 7) * .09)); f.v[i].y -= dt * 1.5; f.p[i * 3] += f.v[i].x * dt; f.p[i * 3 + 1] += f.v[i].y * dt; } for (const k of ['position', 'al', 'sz']) f.pts.geometry.attributes[k].needsUpdate = true;
  }

  /* ---------- სადგურები ---------- */
  home() {
    const g = this.station('home', 0, { cam: [0, 1.75, 6.5], look: [0, 1.32, 0], shift: [.2, .2], light: [[1.8, 2.6, 2.4], '#ffc06a', 9], glow: ['#4d9fb8', .55, [.25, -.02, -1]], mob: 1.32 });
    g.add(planet(5, '#16301a', '#34551f', { rough: .015 }), grass(5, small ? 6000 : 13000, .66, { h: .25 }));
    const p = prince({ hug: 1, wind: -1 }); p.position.set(.46, -.02, 0); p.rotation.y = Math.PI; g.add(p);
    const d = dog({ coat: '#c4622a', belly: '#f3e0bf', ear: '#7d3515', ears: 'flop', tag: true, tail: 'long', fur: .055, size: 1.04 }); d.position.set(-.42, -.02, .04); d.rotation.y = Math.PI - .16; g.add(d); d.userData.tail.position.x += .1; d.userData.tail.rotation.order = 'YXZ';
    const k = d.userData.tick; d.userData.tick = t => { k(t); d.userData.tail.rotation.y -= .75; d.userData.head.rotation.x = -.16 + .05 * Math.sin(t * .6); d.userData.head.rotation.z = -.1 + .12 * Math.sin(t * .31); d.userData.head.rotation.y = .42 + .5 * Math.sin(t * .33); };
    this.anim.push([g, p.userData.tick], [g, d.userData.tick]); this.homeP = p; this.homeD = d; reveal(p, d);
  }
  roseStation() {
    const g = this.station('rose', 60, { cam: [0, .5, 7.4], look: [0, .1, 0], shift: [.17, .1], light: [[1.6, 1.9, 2.6], '#ffd2b0', 5], glow: ['#e2587f', 1, [.12, .06, -1]], mob: 1.25 });
    const R = 2, back = planet(R, '#4a4f62', '#8a86a0', { rough: .035, craters: 9 }); { const q = back.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getZ(i) > 0) q.setZ(i, 0); } g.add(back);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), gr = x.createRadialGradient(256, 120, 30, 256, 256, 260); gr.addColorStop(0, '#6d4038'); gr.addColorStop(.45, '#4a2c33'); gr.addColorStop(.8, '#2e2131'); gr.addColorStop(1, '#4b4660'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { const a = rnd() * 512, b = rnd() * 512, s = rnd() * rnd() * 7 + 1; x.fillStyle = `rgba(${rnd() > .5 ? '255,210,190' : '20,8,20'},${.05 + rnd() * .13})`; x.beginPath(); x.ellipse(a, b, s * 1.5, s, rnd() * 3, 0, 7); x.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const face = solid(new THREE.CircleGeometry(R * .995, 90), { map: tex, roughness: 1 }, { rimS: 0 }); face.position.set(0, -R, .02); g.add(face);
    const edge = solid(new THREE.TorusGeometry(R * .995, .035, 8, 120), { color: '#9c93ad' }, { rim: '#ffc0d0', rimS: .6 }); edge.position.set(0, -R, .02); g.add(edge);
    const r = this.rose = rose(); r.position.z = .0; r.scale.setScalar(1.06); g.add(r);
    // მინის გუმბათი
    const pr = [[.92, 0], [.92, 1.45]]; for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; pr.push([Math.cos(a) * .92, 1.45 + Math.sin(a) * .92]); }
    const glass = this.glass = new THREE.Mesh(new THREE.LatheGeometry(pr.map(([a, b]) => new THREE.Vector2(a, b)), 72), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: clock, o: { value: 0 } }, vertexShader: 'varying vec3 n,v;varying vec3 p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v,p;uniform float o,uT;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),3.2);float s=smoothstep(.06,.0,abs(atan(p.x,p.z)+.75))*.28*smoothstep(.1,.5,p.y)*smoothstep(2.0,1.4,p.y);gl_FragColor=vec4(mix(vec3(.7,.9,1.),vec3(1.,.75,.82),f),(f*.8+s+.018)*o);}' })); glass.position.z = -.02; g.add(glass);
    const base = solid(new THREE.TorusGeometry(.95, .05, 12, 70), { color: '#d98a78', roughness: .5 }, { rim: '#ffd0c0' }); base.rotation.x = Math.PI / 2; base.position.y = .03; g.add(base);
    const fl = this.flies = Array.from({ length: 16 }, (_, i) => { const s = glow(i % 3 ? '#ffb3c6' : '#ffd98a', .1 + rnd() * .09, .9); s.userData = [rnd() * 6.28, .25 + rnd() * .5, .3 + rnd() * 1.6, .2 + rnd() * .5]; g.add(s); return s; });
    this.anim.push([g, (t, dt) => { this.growT = damp(this.growT, this.bloomP, 2.6, dt); r.userData.set(this.growT, t); glass.material.uniforms.o.value = clamp((this.growT - .3) * 2, 0, 1); const b = clamp((this.growT - .7) * 4, 0, 1); for (const s of fl) { const [a, q, y, w] = s.userData; s.position.set(Math.cos(a + t * w) * q, y + .15 * Math.sin(t * w * 2 + a), Math.sin(a + t * w) * q * .8); s.material.opacity = b * (.5 + .5 * Math.sin(t * 2 + a * 5)); } }]);
  }
  lawStation() {
    const g = this.station('law', 120, { cam: [0, 1.25, 6.4], look: [0, .95, 0], shift: [.31, .3], light: [[-.45, 2.1, .7], '#ffb24d', 16], glow: ['#e0a04c', .4, [.35, 0, -1]], mob: 1.3 });
    g.add(planet(2.6, '#2b3a54', '#5b7186', { craters: 7, rough: .03 }), grass(2.6, 4200, .62, { a: '#2f7a52', b: '#9fd07a', h: .11 }));
    const L = lamp(2.15, '#ffc065'); L.position.set(-.5, -.06, -.1); L.children[2].scale.setScalar(3.2); g.add(L); const d = dog({ pose: 'lie', sleep: true, coat: '#d9b27a', belly: '#fbf0d8', ear: '#9a5f33', tag: true, fur: .05 }); d.position.set(.34, -.03, .12); d.rotation.y = -1.05; g.add(d); reveal(d);
    const bk = new THREE.Group(); [['#a83c38', .5, .07], ['#2f7a55', .44, .06], ['#d49a35', .4, .055]].forEach(([c, w, h], i) => { bk.add(at(grp(box(w, h, w * .72, c), at(box(w * .96, h * .66, w * .7, '#f5ead0'), .02, 0, .008)), 0, .035 + i * .066, 0, 0, i * .35)); }); at(bk, -.82, -.1, .42, 0, .4, .1); g.add(bk); this.anim.push([g, L.userData.tick], [g, d.userData.tick]);
  }
  writeStation() {
    const g = this.station('write', 180, { cam: [0, 1.45, 6.6], look: [0, 1.25, 0], shift: [.29, .23], light: [[.7, 2.3, 1.4], '#ffce78', 12], glow: ['#d8a04e', .5, [.35, .1, -1]], mob: 1.3 });
    g.add(planet(3.2, '#3a3556', '#756a93', { craters: 8 }), grass(3.2, 5200, .6, { a: '#3a8050', b: '#aedc78', h: .12 }));
    const p = prince({ pose: 'stand', wind: -1 }); p.position.set(-.5, -.03, 0); p.rotation.y = .22; g.add(p); const d = dog({ coat: '#f0e6d4', belly: '#fffaf0', ear: '#8a5230', mask: '#fffaf0', ears: 'half', tag: true, tongue: true, tip: '#8a5230' }); d.position.set(.5, -.05, .12); d.rotation.y = -.25; g.add(d); reveal(p, d);
    const s = this.wstar = star(.2); s.position.set(.04, 1.66, .4); g.add(s); this.fly = null;
    this.anim.push([g, p.userData.tick], [g, d.userData.tick], [g, (t, dt) => { this.sf = damp(this.sf || 0, this.starFill, 4, dt); if (this.fly != null) { this.fly += dt / 2.4; const k = Math.min(1, this.fly), e = k * k * (3 - 2 * k); s.position.set(.04 - e * 1.6, 1.66 + e * 4.2, .4 - e * 7); s.rotation.y = t * 6; s.userData.lit(1.8); if (Math.random() < .7) this.spark(this.toSky(s), V((Math.random() - .5) * .6, -.6, 0), 4 + Math.random() * 5); if (k >= 1) { this.fly = null; this.starFill = 0; this.sf = 0; } return; } s.position.set(.04, 1.66 + .04 * Math.sin(t * 1.6), .4); s.rotation.y = Math.sin(t * .8) * .7; s.scale.setScalar(.13 + .15 * this.sf); s.userData.lit(.15 + this.sf * 1.1 + .25 * Math.sin(t * 2.2)); }]);
  }
  toSky(o) { return o.getWorldPosition(V()).sub(this.skyG.position); }
  sendStar() { this.fly = 0; }
  ring() {
    this.station('stories', 240, { cam: [0, .95, 6.1], look: [0, .42, 0], shift: [.2, .19], light: [[1.6, 2.4, 2.2], '#ffd49a', 9], glow: ['#5a86c8', .5, [.2, 0, -1]], mob: 1.42 }); this.pl8 = [];
  }
  hero(i) { // გმირის პლანეტა მხოლოდ საჭიროებისას იძერწება
    if (this.pl8[i]) return this.pl8[i]; const h = HEROES[i], o = new THREE.Group(), w = h.world, pr = new THREE.Group(); o.add(planet(1.5, w.low, w.high, { detail: 26, craters: w.craters || 0, rough: .03 }));
    if (w.grass) o.add(grass(1.5, 2600, 1.05, { ...w.grass, h: .09 })); const tick = PROPS[h.id]?.(pr); o.add(pr); const d = dog(h.dog); d.position.set(0, -.03, .22); d.rotation.y = h.turn ?? .35; o.add(d); reveal(d);
    let fl; if (w.fall) { const n = 70, p = new Float32Array(n * 3), q = []; for (let k = 0; k < n; k++) q.push([rnd() * 3.4 - 1.7, rnd() * 3, rnd() * 2.6 - 1, .16 + rnd() * .3]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); fl = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: w.fall, size: w.fallS || .07, transparent: true, depthWrite: false, opacity: .95 })); fl.frustumCulled = false; o.add(fl); fl.userData.t = t => { q.forEach((a, k) => { p[k * 3] = a[0] + .25 * Math.sin(t * .8 + k); p[k * 3 + 1] = 2.4 - ((a[1] + t * a[3]) % 3); p[k * 3 + 2] = a[2]; }); g.attributes.position.needsUpdate = true; }; }
    o.userData.tick = t => { d.userData.tick(t); tick?.(t); fl?.userData.t(t); }; o.visible = false; this.st.stories.g.add(o); return this.pl8[i] = o;
  }
  tickRing(t, dt) {
    const n = HEROES.length; let d = this.active - this.ringA; d -= Math.round(d / n) * n; this.ringA = calm ? this.active : this.ringA + d * (1 - Math.exp(-3.4 * dt));
    if (!this.pl8[this.active]) this.hero(this.active); else if (!Object.keys(this.mk).length && (this.lazy = (this.lazy || 0) + dt) > .7) { this.lazy = 0; const i = [1, -1, 2, -2, 3, -3, 4].map(k => (this.active + k + n) % n).find(i => !this.pl8[i]); if (i != null) this.hero(i); }
    this.pl8.forEach((o, i) => { let a = i - this.ringA; a -= Math.round(a / n) * n; o.visible = a > -.98 && a < (this.lite ? 1.6 : 2.6); if (!o.visible) return; if (this.lite) { const far = Math.abs(a) > .5; if (o.userData.far !== far) { o.userData.far = far; o.traverse(m => { if (m.isInstancedMesh && m.count) { m.userData.n ??= m.count; m.count = far && m.userData.n < 20 ? Math.ceil(m.userData.n / 3) : m.userData.n; } }); } } const q = a * .72; o.position.set(Math.sin(q) * 6.4, -Math.abs(a) * .25 - 5 * clamp(-a, 0, 1) + .03 * Math.sin(t + i), Math.cos(q) * 6.4 - 6.4); o.rotation.y = -q * .4; if (Math.abs(a) < (this.lite ? .9 : 1.6)) o.userData.tick(t); });
  }

  /* ---------- კამერა ---------- */
  build(name) { const f = this.mk[name]; if (f) { delete this.mk[name]; f(); } }
  go(name, now) { this.build(name); const s = this.st[name]; if (!s || this.cur === name) return; const from = this.st[this.cur]; this.cur = name; const near = from && Math.abs(from.x - s.x) < 1; if (now || !from || calm) { this.fl = null; this.base = V(s.x + s.cam[0], s.cam[1], s.cam[2]); this.lk = V(s.x + s.look[0], s.look[1], 0); } else this.fl = { a: this.base.clone(), b: this.lk.clone(), k: 0, d: near ? .8 : 1.7 }; }
  // თუ კადრი ნელია, ხარისხს ვამცირებთ; თუ ამან ვერ უშველა (ეკრანი თვითონაა შეზღუდული), უკან ვაბრუნებთ
  tune(dt) {
    if (dt > .3 || this.locked) return; this.ema = this.ema ? this.ema * .95 + dt * .05 : dt; if (++this.slow < 90) return; this.slow = 0;
    if (this.was && this.ema > this.was.ema * .9) { this.dpr = this.was.dpr; this.locked = true; this.resize(); return; }
    this.was = null; if (this.ema < .028) return; if (!this.lite) { this.light(); return; } if (this.dpr > .75) { this.was = { ema: this.ema, dpr: this.dpr }; this.dpr = Math.max(.75, this.dpr * .8); this.resize(); }
  }
  frame(now) {
    let dt = (now - this.last) / 1000; this.last = now; this.tune(dt);
    dt = Math.min(dt, .05); const sp = calm ? 0 : 1; this.t += dt * sp; const t = clock.value = this.t, s = this.st[this.cur], W = this.wide;
    const tgt = V(s.x + s.cam[0], s.cam[1], s.cam[2] * (W ? 1 : s.mob)), lt = V(s.x + s.look[0], s.look[1], 0);
    if (this.cur === 'rose') { const p = this.growT; const y = lerp(-.95, .78, THREE.MathUtils.smoothstep(p, .12, .8)); lt.y = y; tgt.y = y + .45; tgt.z *= lerp(.8, .93, p); }
    if (this.fl) { const f = this.fl; f.k = Math.min(1, f.k + dt / f.d); const e = f.k < .5 ? 4 * f.k ** 3 : 1 - (-2 * f.k + 2) ** 3 / 2; this.base.lerpVectors(f.a, tgt, e); this.lk.lerpVectors(f.b, lt, e); const up = Math.sin(e * Math.PI); this.base.z += up * 7; this.base.y += up * 1.6; this.lk.y += up * 1.6; if (f.k >= 1) this.fl = null; } else { const k = calm ? 1 : 1 - Math.exp(-5 * dt); this.base.lerp(tgt, k); this.lk.lerp(lt, k); }
    this.mx.lerp(this.mouse, 1 - Math.exp(-2.5 * dt)); this.cam.position.copy(this.base); if (!calm) { this.cam.position.x += this.mx.x * .38 + .06 * Math.sin(t * .3); this.cam.position.y += this.mx.y * .16; } this.cam.lookAt(this.lk);
    const sh = W ? [s.shift[0], 0] : [0, s.shift[1]]; this.shiftNow = this.shiftNow || sh.slice(); for (const i of [0, 1]) this.shiftNow[i] = calm ? sh[i] : damp(this.shiftNow[i], sh[i], 3, dt); const w = innerWidth, h = innerHeight; this.cam.setViewOffset(w, h, -this.shiftNow[0] * w, this.shiftNow[1] * h, w, h);
    const q = 1 - Math.exp(-3 * dt), P = this.pl[0], [lp, lc, li] = s.light; P.position.lerp(V(s.x + lp[0], lp[1], lp[2]), this.fl ? q : .2); P.color.lerp(new THREE.Color(lc), q); P.intensity = damp(P.intensity, li, 3, dt); this.pl[1].position.set(60, 2, .9); this.pl[1].intensity = this.cur === 'rose' ? 2.4 * clamp((this.growT - .6) * 3, 0, 1) : 0;
    const u = this.su; u.uGlow.value.lerp(new THREE.Color(s.glow[0]), q); u.uG.value = damp(u.uG.value, s.glow[1] * (this.cur === 'rose' ? .4 + .9 * this.growT : 1), 3, dt); u.uP.value.lerp(V(...s.glow[2]), q);
    for (const k in this.st) this.st[k].g.visible = Math.abs(this.cam.position.x - this.st[k].x) < 26;
    this.tickSky(t, dt); for (const [g, f] of this.anim) if (g.visible) f(t, dt); if (this.st.stories?.g.visible) this.tickRing(t, dt);
    this.comp.render(dt); if ((this.idle = (this.idle || 0) + dt) > 1.6 && !this.fl) { this.idle = 0; const k = Object.keys(this.mk)[0]; if (k) this.build(k); } // დანარჩენი სცენები ფონურად
  }
}
