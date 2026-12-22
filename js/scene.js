// Construction du décor, de la voiture et des lettres en 3D.
import * as THREE from '../vendor/three.module.min.js';
import { GLYPHS, CAP } from './glyphs.js';
import { WORLDS, START, LEN, TOTAL, HALF, roadX, roadY, slope, headingAt, groundY, worldStart, worldAt, notesFor } from './track.js';

const ramp = new THREE.DataTexture(new Uint8Array([105,105,105,255, 185,185,185,255, 255,255,255,255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

// Tout le décor plonge vers l'horizon, comme posé sur une petite planète.
const bend = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wp = instanceMatrix * wp;
  #endif
  wp = modelMatrix * wp; vec2 dd = wp.xz - cameraPosition.xz; wp.y -= dot(dd, dd) * .00042;
  mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`); }; return m; };
export const toon = (o = {}) => bend(new THREE.MeshToonMaterial({ gradientMap: ramp, ...o }));
export const flat = (o = {}) => bend(new THREE.MeshBasicMaterial(o));
const vmat = toon({ vertexColors: true }), vmat2 = toon({ vertexColors: true, side: THREE.DoubleSide }), roadMat = flat({ vertexColors: true, side: THREE.DoubleSide });

export function merge(parts) { // [géométrie, couleur]
  const P = [], N = [], C = [];
  for (let [g, col] of parts) {
    if (g.index) g = g.toNonIndexed();
    g.computeVertexNormals(); const c = new THREE.Color(col), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i+1], p[i+2]); N.push(n[i], n[i+1], n[i+2]); C.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
const cone = (r, h, y, n = 6) => new THREE.ConeGeometry(r, h, n).translate(0, y + h / 2, 0);
const cyl = (a, b, h, y = 0, n = 6) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y + h / 2, 0);
const ball = (r, x, y, z, sy = 1) => new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const PROPS = {
  fir: () => merge([[cyl(.3,.4,2),'#6b3f2a'],[cone(2.6,4,1.4),'#17694a'],[cone(2.1,3.6,3.6),'#1f7d56'],[cone(1.4,3.2,5.8),'#2b9164']]),
  firSnow: () => merge([[cyl(.3,.4,2),'#5b3a4a'],[cone(2.6,4,1.2),'#1c5a5c'],[cone(2.0,2.6,2.8),'#ffffff'],[cone(2.1,3.4,3.6),'#226c6a'],[cone(1.5,2.2,5),'#ffffff'],[cone(1.3,3,6),'#2b7f7a'],[cone(.8,1.6,7.5),'#ffffff']]),
  birch: () => merge([[cyl(.16,.24,7),'#ffffff'],[box(.5,.18,.5,0,2,0),'#2b2b3a'],[box(.46,.18,.46,0,3.6,0),'#2b2b3a'],[ball(1.9,0,7.4,0,1.5),'#8fc94a'],[ball(1.2,1,6,.4,1.2),'#79b53c']]),
  acacia: () => merge([[cyl(.25,.45,4.5),'#5c2a1e'],[cyl(.12,.2,3).rotateZ(.8).translate(0,3,0),'#5c2a1e'],[cyl(4.6,3.4,.9,4.6,9),'#2f7a45'],[cyl(3,4.4,.6,5.5,9),'#4b9a4d']]),
  bush: () => merge([[ball(1,0,.5,0,.8),'#4f8f4a'],[ball(.7,.9,.35,.3,.8),'#3f7a40']]),
  rock: () => merge([[new THREE.DodecahedronGeometry(1.4,0).scale(1.2,.8,1).translate(0,.5,0),'#ffffff'],[new THREE.DodecahedronGeometry(.7,0).translate(1.6,.2,.5),'#e4dcd8']]),
  cypress: () => merge([[cyl(.2,.25,1.2),'#6b4632'],[ball(1.25,0,5,0,3.4),'#1d6b52']]),
  cactus: () => merge([[cyl(.45,.5,4.6,0,7),'#37b36b'],[cyl(.3,.3,1.8,0,6).translate(1.3,2.2,0),'#2f9a5c'],[box(1.3,.5,.5,.7,2.3,0),'#2f9a5c'],[cyl(.28,.28,1.4,0,6).translate(-1.2,1.6,0),'#2f9a5c'],[box(1.2,.45,.45,-.6,1.8,0),'#2f9a5c'],[ball(.35,0,4.7,0),'#ff5c8a']]),
  palm: () => { const p = [[cyl(.2,.34,7),'#8a5636']]; for (let i = 0; i < 7; i++) p.push([box(.7,.12,3.6,0,0,1.8).rotateX(.42).rotateY(i*.9).translate(0,7.1,0), i%2?'#2aa35a':'#1f8a4e']); return merge(p); },
  roundTree: () => merge([[cyl(.25,.35,3),'#7a3d28'],[ball(2.3,0,4.6,0,1.1),'#2f8a55'],[ball(1.5,1.4,3.8,.6),'#247347'],[ball(1.3,-1.2,5.6,-.3),'#43a366']]),
  roundRed: () => merge([[cyl(.25,.35,3),'#47235c'],[ball(2.3,0,4.6,0,1.1),'#ffd23f'],[ball(1.5,1.4,3.8,.6),'#ff9a2a']]),
  cedar: () => merge([[cyl(.35,.5,5),'#7a4a3a'],[cone(1.7,9,3,7),'#1f6b52'],[cone(1.2,6,7,7),'#2f8464']]),
  torii: () => merge([[cyl(.45,.5,9).translate(-4,0,0),'#e8002d'],[cyl(.45,.5,9).translate(4,0,0),'#e8002d'],[box(12,.8,1.1,0,9.3,0),'#e8002d'],[box(12.8,.4,1.4,0,9.9,0),'#26263a'],[box(9.6,.6,.7,0,7.4,0),'#e8002d']]),
  olive: () => merge([[cyl(.35,.6,1.8).rotateZ(.15),'#6e4a3a'],[ball(1.7,0,2.9,0,.8),'#7f9a5a'],[ball(1.2,1.3,2.5,.5,.8),'#6b864c'],[ball(1,-1.2,2.6,0,.8),'#93ad6c']]),
  column: () => merge([[box(2,.5,2,0,.25,0),'#ffffff'],[cyl(.65,.75,6,.5,10),'#fdf6ea'],[box(2,.5,2,0,6.7,0),'#ffffff']]),
  bale: () => merge([[new THREE.CylinderGeometry(1.2,1.2,1.7,12).rotateZ(Math.PI/2).translate(0,1.15,0),'#ffe9a0'],[new THREE.CylinderGeometry(.7,.7,1.74,12).rotateZ(Math.PI/2).translate(0,1.15,0),'#d99a1e']]),
  lapacho: () => merge([[cyl(.25,.4,3.6),'#5a2030'],[ball(2.5,0,5.2,0,.9),'#ff4f9a'],[ball(1.7,1.7,4.5,.5),'#e83584'],[ball(1.5,-1.6,5.6,0),'#ff86ba']]),
  araucaria: () => { const p = [[cyl(.25,.45,9),'#4c2c2c']]; for (const [r,y] of [[3.4,6.5],[2.8,7.8],[1.9,9]]) p.push([cyl(r,r*.35,.7,y,8),'#2c6b4e']); return merge(p); },
  fan: () => merge([[box(.55,1,.35,0,.95,0),'#ffffff'],[box(.2,.5,.25,-.15,.25,0),'#ffffff'],[box(.2,.5,.25,.15,.25,0),'#ffffff'],[ball(.26,0,1.75,0),'#ffffff'],[box(.15,.8,.15,-.45,1.75,0),'#ffffff'],[box(.15,.8,.15,.45,1.75,0),'#ffffff']]),
};

let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---- Lettres ----
function glyph(ch, width, depth) {
  const [adv, cmds] = GLYPHS[width][ch], sp = new THREE.ShapePath();
  for (const [o, ...a] of cmds) o === 'M' ? sp.moveTo(...a) : o === 'L' ? sp.lineTo(...a) : o === 'Q' ? sp.quadraticCurveTo(...a) : 0;
  const g = new THREE.ExtrudeGeometry(sp.toShapes(), { depth, bevelEnabled: false, curveSegments: 4 });
  return { g, adv };
}
export function letters(text, height, target, front, side, depth = 2.2) {
  const group = new THREE.Group(), k = height / CAP, chars = [...text];
  const wOf = w => chars.reduce((s, c) => s + GLYPHS[w][c][0], 0) * k;
  const width = [150, 100, 60].find(w => wOf(w) <= target) ?? 60, sx = Math.min(1.1, target / wOf(width));
  const mats = [flat({ color: front }), toon({ color: side })]; let x = -wOf(width) * sx / 2;
  for (const c of chars) {
    const { g, adv } = glyph(c, width, depth / k); g.scale(k * sx, k, k);
    const w = adv * k * sx; g.translate(-w / 2, -height / 2, -depth / 2);
    const m = new THREE.Mesh(g, mats); m.position.set(x + w / 2, height / 2, 0); m.frustumCulled = false; m.userData.home = m.position.clone(); group.add(m); x += w;
  }
  group.userData.width = wOf(width) * sx; return group;
}

// ---- Mondes ----
const OFF = [-170,-125,-92,-70,-52,-38,-28,-20,-14,-9.5,-HALF, HALF,9.5,14,20,28,38,52,70,92,125,170];
const BANDS = [-HALF,-3.1,-1.7,1.7,3.1,HALF];
export const place = (d, o, y = 0) => new THREE.Vector3(roadX(d) + o, groundY(d, o) + y, -d);

function buildWorld(i) {
  const w = WORLDS[i], g = new THREE.Group(), d0 = i ? worldStart(i) : -60, d1 = i === WORLDS.length - 1 ? TOTAL : i ? d0 + LEN : START;
  const step = 5, rows = Math.round((d1 - d0) / step), P = [], C = [], RP = [], RC = [];
  const c1 = new THREE.Color(w.pal.ground), c2 = new THREE.Color(w.pal.ground2), r1 = new THREE.Color(w.pal.road), r2 = new THREE.Color(w.pal.road2);
  const v = (d, o) => [roadX(d) + o, groundY(d, o), -d];
  for (let r = 0; r < rows; r++) {
    const a = d0 + r * step, b = a + step;
    for (let k = 0; k < OFF.length - 1; k++) {
      const p = [v(a, OFF[k]), v(a, OFF[k+1]), v(b, OFF[k+1]), v(b, OFF[k])];
      for (const t of [[0,1,2],[0,2,3]]) {
        const h = Math.max(...t.map(q => p[q][1])) - Math.min(...t.map(q => p[q][1])), col = h > 6.5 && k !== 10 ? c2 : c1;
        for (const q of t) { P.push(...p[q]); C.push(col.r, col.g, col.b); }
      }
    }
    for (let k = 0; k < BANDS.length - 1; k++) {
      const wa = 1 / Math.cos(headingAt(a)), wb = 1 / Math.cos(headingAt(b)), R = (d, o, s) => [roadX(d) + o * Math.min(s, 1.3), roadY(d) + .07, -d];
      const p = [R(a, BANDS[k], wa), R(a, BANDS[k+1], wa), R(b, BANDS[k+1], wb), R(b, BANDS[k], wb)], col = k % 2 ? r2 : r1;
      for (const q of [0,1,2,0,2,3]) { RP.push(...p[q]); RC.push(col.r, col.g, col.b); }
    }
  }
  const mk = (p, c, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.computeVertexNormals(); const e = new THREE.Mesh(q, m); e.frustumCulled = false; g.add(e); };
  mk(P, C, vmat); mk(RP, RC, roadMat);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), col = new THREE.Color();
  const inst = (type, list) => { const m = new THREE.InstancedMesh(PROPS[type](), vmat2, list.length); m.frustumCulled = false; list.forEach((q, n) => { M.compose(q.p, Q.setFromEuler(E.set(0, q.r, 0)), Sc.setScalar(q.s)); m.setMatrixAt(n, M); if (q.c) m.setColorAt(n, col.set(q.c)); }); g.add(m); };
  for (const [type, n] of w.props) {
    const list = [];
    for (let k = 0; k < n; k++) {
      const small = type === 'bush' || type === 'rock' || type === 'bale', side = rnd() < .5 ? -1 : 1;
      const o = side * ((small ? 8.5 : 15) + Math.pow(rnd(), 1.6) * (small ? 60 : 95)), d = d0 + (d1 - d0) * rnd();
      if (i && Math.abs(o) < 32 && (d - d0 < 14 || d1 - d < 14)) continue;
      if (!i && Math.abs(o) < 34) continue;
      if (type === 'torii') continue;
      list.push({ p: place(d, o, -.15), r: rnd() * 6.3, s: (.75 + rnd() * .7) * (type === 'rock' ? .5 + rnd() : 1), c: type === 'rock' ? (w.snow ? '#c9d0ff' : w.pal.ground2) : null });
    }
    if (type === 'torii') for (let k = 0; k < n; k++) { const d = d0 + 110 + k * 105; list.push({ p: new THREE.Vector3(roadX(d), roadY(d) - .4, -d), r: -headingAt(d), s: 1.75 }); }
    if (list.length) inst(type, list);
  }
  // Spectateurs à l'extérieur des virages, et à l'arrivée
  const fans = [], fc = ['#ff3b30','#ffffff','#2340e0','#ffc21a','#00a86b','#ff5c9a'];
  const crowd = (d, side, n) => { for (let k = 0; k < n; k++) { const o = side * (9 + rnd() * 5), dd = d + (rnd() - .5) * 26; fans.push({ p: place(dd, o), r: (side > 0 ? -1 : 1) * Math.PI / 2 + rnd() - .5, s: .85 + rnd() * .25, c: fc[Math.floor(rnd() * 6)] }); } };
  if (i) { notesFor(i).forEach((n, k) => k % 2 || crowd((n.d + n.end) / 2, -n.dir, 14)); crowd(d0 + 16, 1, 12); crowd(d0 + 16, -1, 12); } else { crowd(30, 1, 22); crowd(40, -1, 22); }
  inst('fan', fans);

  // Portique : le nom du rallye enjambe la route
  if (i) {
    const t = letters(w.sign, 10, 62, w.pal.panel, w.pal.ink, 2.6), half = t.userData.width / 2; t.position.set(roadX(d0), roadY(d0) + 7.4, -d0); g.add(t);
    const posts = merge([-1, 1].flatMap(s => { const x = s * Math.max(9.5, half * .62), o = groundY(d0, x) - 1; return [[box(1.3, 8.6 - o + roadY(d0), 1.3, x, (o + 7.6) / 2, 0), w.pal.ink]]; }).concat([[box(half * 2 + 2, .9, 1.6, 0, 7, 0), w.pal.ink]]));
    const pm = new THREE.Mesh(posts, vmat); pm.position.set(roadX(d0), roadY(d0), -d0); pm.frustumCulled = false; g.add(pm);
  }
  return g;
}

// ---- Voiture : dessin original, sans livrée réelle ----
function buildCar() {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const side = (pts, width, color) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false }).translate(0, 0, -width / 2).rotateY(Math.PI / 2); return [g, color]; };
  const W = '#ffffff', B = '#2340e0', R = '#ff3b30', K = '#1d1633', G = '#9fdcff';
  const parts = [
    side([[-2.05,.42],[-2.15,.95],[-1.9,1.12],[.75,1.08],[1.75,.86],[2.12,.66],[2.14,.36],[-1.9,.3]], 1.72, W),
    side([[-1.95,1.1],[-1.55,1.62],[-.1,1.68],[.95,1.06]], 1.44, K),
    side([[-1.62,1.55],[-1.5,1.7],[-.1,1.74],[.02,1.63]], 1.5, W),
    side([[-.55,1.09],[-.62,1.66],[-.5,1.66],[-.4,1.09]], 1.5, W),
    side([[.25,1.075],[.75,1.09],[1.76,.87],[2.13,.67],[2.13,.6],[1.2,.6]], 1.74, B),
    side([[-1.2,.45],[-.35,.98],[.1,.98],[-.75,.45]], 1.76, R), side([[-.6,.45],[.25,.98],[.45,.98],[-.4,.45]], 1.76, B),
    [box(2.02,.5,1.05, 0,.66,-1.32), B], [box(2.06,.54,1.1, 0,.68,1.3), R],
    [box(2.0,.12,.5, 0,.3,-2.12), K], [box(1.9,.34,.2, 0,.42,2.1), K],
    [box(1.96,.09,.62, 0,1.98,2.02), R], [box(1.96,.09,.4, 0,1.72,2.12), K], [box(.08,.5,.7, -.98,1.82,2.02), B], [box(.08,.5,.7, .98,1.82,2.02), B], [box(.12,.7,.3,-.5,1.5,1.85), K], [box(.12,.7,.3,.5,1.5,1.85), K],
    [box(.5,.16,.55, 0,1.8,-.0), K], [box(.42,.16,.08, -.6,.72,-2.1), '#fff7c9'], [box(.42,.16,.08, .6,.72,-2.1), '#fff7c9'], [box(.4,.16,.08, -.66,.9,2.13), '#ff2a2a'], [box(.4,.16,.08, .66,.9,2.13), '#ff2a2a'],
    [box(.2,.14,.22, -1.02,1.18,-.62), W], [box(.2,.14,.22, 1.02,1.18,-.62), W], [box(1,.02,.02), K],
  ];
  const bm = new THREE.Mesh(merge(parts), toon({ vertexColors: true, side: THREE.DoubleSide })); bm.frustumCulled = false; body.add(bm);
  const lamps = new THREE.Mesh(merge([-.6,-.2,.2,.6].map(x => [new THREE.CylinderGeometry(.17,.17,.16,10).rotateX(Math.PI/2).translate(x,.96,-2.0), '#fff7c9'])), flat({ vertexColors: true })); body.add(lamps);
  const beamG = new THREE.ConeGeometry(7, 30, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, -15).scale(1, .42, 1);
  const beams = new THREE.Mesh(beamG, flat({ color: '#fff2b0', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, fog: false })); beams.position.set(0, .9, -2); body.add(beams);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const paint = () => { x.fillStyle = '#fff'; x.fillRect(0,0,128,128); x.fillStyle = K; x.font = '900 78px Anybody, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('26', 64, 70); tex.needsUpdate = true; };
  paint(); document.fonts?.load('900 78px Anybody').then(paint).catch(() => {});
  const plate = (r, px, py, pz, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), flat({ map: tex })); m.rotation.set(...r); m.position.set(px, py, pz); body.add(m); };
  plate([0, Math.PI/2, 0], .91, .74, .3, .52); plate([0, -Math.PI/2, 0], -.91, .74, .3, .52); plate([-Math.PI/2, 0, 0], 0, 1.75, .75, .95);
  const wg = merge([[new THREE.CylinderGeometry(.43,.43,.32,16).rotateZ(Math.PI/2), K],[new THREE.CylinderGeometry(.27,.27,.34,7).rotateZ(Math.PI/2),'#ffffff'],[box(.36,.5,.09),'#ff3b30'],[box(.36,.09,.5),'#ff3b30']]);
  const wheels = [[-.86,-1.32],[.86,-1.32],[-.86,1.3],[.86,1.3]].map(([a, z], n) => { const p = new THREE.Group(), m = new THREE.Mesh(wg, vmat); p.position.set(a, .43, z); p.add(m); car.add(p); return { p, m, front: n < 2 }; });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5).rotateX(-Math.PI/2), flat({ color: '#000000', transparent: true, opacity: .28, depthWrite: false })); sh.position.y = .1; car.add(sh);
  car.traverse(o => o.frustumCulled = false);
  return { car, body, wheels, beams, shadow: sh };
}

export function buildStage(scene) {
  const worlds = WORLDS.map((w, i) => { const g = buildWorld(i); scene.add(g); return g; });
  const hero = new THREE.Group();
  const a = letters('WRC', 17, 46, '#ffffff', '#2340e0', 5), b = letters('2026', 7.5, 46, '#ffffff', '#2340e0', 5);
  a.position.y = 7.6; hero.add(a, b); hero.position.set(roadX(62), roadY(62), -62); scene.add(hero);
  // Chaque lettre vole au passage de la voiture ; sa trajectoire ne dépend que du scroll.
  hero.userData.letters = [...a.children, ...b.children].map(m => { const s = m.position.x / 23; return { m, home: m.userData.home, v: new THREE.Vector3(s * 34 + (rnd() - .5) * 8, 16 + rnd() * 14, -30 - rnd() * 26), r: new THREE.Vector3(rnd() * 5 - 2, rnd() * 4 - 2, -s * 5) }; });
  const car = buildCar(); scene.add(car.car);
  return { worlds, hero, ...car };
}
export { THREE };
