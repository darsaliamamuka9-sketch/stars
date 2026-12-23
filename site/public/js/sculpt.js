// 3D მასალები და ძერწვის მართვა. თავად გამოთვლა shape.js-შია
import * as THREE from 'three';
import { shape } from './shape.js';

const jobs = new Map(); let W = [], n = 0;
const put = (g, s) => { g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(s.col, 3)); g.setIndex(new THREE.BufferAttribute(s.idx, 1)); waiting = waiting.filter(w => !show(w)); };
// ფიგურები ერთად ჩნდება, მხოლოდ მაშინ, როცა ყველა ნაწილი მზადაა
let waiting = [];
const show = groups => { let ok = true; for (const g of groups) g.traverse(m => { if (m.isMesh && !m.geometry.attributes.position) ok = false; }); for (const g of groups) g.visible = ok; return ok; };
export const reveal = (...groups) => { if (!show(groups)) waiting.push(groups); };
const direct = () => { W = null; for (const [g, a] of jobs.values()) put(g, shape(...a)); jobs.clear(); };
try { W = [0, 1].map(() => { const w = new Worker(new URL('./shape.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: [id, s] }) => { const j = jobs.get(id); if (j) { jobs.delete(id); put(j[0], s); } }; w.onerror = () => W && direct(); return w; }); } catch { W = null; }
export function sculpt(prims, res = 0.035, k0 = 0.08) {
  const g = new THREE.BufferGeometry(), b = new THREE.Box3(), v = new THREE.Vector3();
  for (const p of prims) for (const q of [p.a, p.b || p.a]) b.expandByPoint(v.set(...q)); // საზღვრები წინასწარ, სანამ ფორმა მზად იქნება
  g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += Math.max(...prims.map(p => Math.max(...(p.s || [p.r, p.r2 || 0])))) + .1; g.boundingBox = b;
  if (W) { jobs.set(++n, [g, [prims, res, k0]]); W[n % W.length].postMessage([n, prims, res, k0]); } else put(g, shape(prims, res, k0));
  return g;
}

export const clock = { value: 0 };
/* კონტურის ნათება, ბეწვი და ქარი ერთ მასალაში */
export function mat(o = {}, { rim = '#ffd58a', rimS = .35, fur = 0, dens = 60, shells = 1, sway = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, ...o });
  const u = { uT: clock, uRim: { value: new THREE.Color(rim) }, uRimS: { value: rimS }, uLen: { value: fur }, uD: { value: dens }, uN: { value: shells }, uSway: { value: sway } };
  m.customProgramCacheKey = () => `m${+!!fur}${+!!sway}`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uLen,uN,uSway;varying vec3 vP;varying float vH;')
      .replace('#include <begin_vertex>', fur
        ? 'vH=float(gl_InstanceID)/uN;vP=position;vec3 transformed=position+(normal*vH+vec3(0.,-.55,0.)*vH*vH)*uLen;'
        : 'vH=0.;vP=position;vec3 transformed=position;' + (sway ? `
          vec3 o0=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float w=position.y*position.y*uSway;
          transformed.x+=w*(sin(uT*1.7+o0.x*1.6+o0.z)+.45*sin(uT*3.9+o0.z*4.));` : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uRim;uniform float uRimS,uD;varying vec3 vP;varying float vH;
      float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (fur ? `
      if(vH>0.){vec3 q=vP*uD;float r=h31(floor(q));if(r<vH*.92||length(fract(q)-.5)>.68*(1.-vH)+.16)discard;}
      diffuseColor.rgb*=mix(.5,1.2,vH)*(.88+.24*h31(floor(vP*9.)));` : ''))
      .replace('#include <opaque_fragment>', 'outgoingLight+=uRim*uRimS*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);\n#include <opaque_fragment>');
  };
  return m;
}
export function furry(geo, len = .045, dens = 62, shells = 12, opt = {}) {
  const m = new THREE.InstancedMesh(geo, mat({ vertexColors: true, roughness: .95 }, { fur: len, dens, shells, rimS: .3, ...opt }), shells);
  const I = new THREE.Matrix4(); for (let i = 0; i < shells; i++) m.setMatrixAt(i, I);
  return m;
}
export const solid = (geo, o, r) => new THREE.Mesh(geo, mat(o, r));
