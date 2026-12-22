import { THREE, buildStage, flat, place } from './scene.js';
import { RALLIES, STANDINGS } from './data.js';
import { WORLDS, START, LEN, TOTAL, HALF, roadX, roadY, headingAt, groundY, worldAt, worldStart, notesFor, clamp, smooth, mix } from './track.js';
import { Sound, say } from './sound.js';
import { setupPage, arrow } from './page.js';

const $ = s => document.querySelector(s), calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = setupPage({ go: goTo, drive: startDrive });
const canvas = $('#scene');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { document.body.classList.add('no-gl'); }

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .3, 900);
scene.fog = new THREE.Fog('#fff', 60, 330); scene.background = new THREE.Color();
const sunL = new THREE.DirectionalLight('#ffffff', 2.3), amb = new THREE.AmbientLight('#ffffff', 1.5); scene.add(sunL, sunL.target, amb);
const S = buildStage(scene);
const sun = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false })); sun.renderOrder = -1; sun.frustumCulled = false; scene.add(sun);

// Poussière, neige : des volumes pleins, pas de flou
const PN = 130, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), flat(), PN), puff = Array.from({ length: PN }, () => ({ t: 9, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1 })); let pi = 0;
puffs.frustumCulled = false; scene.add(puffs);
const FN = 500, fp = new Float32Array(FN * 3).map(() => Math.random()), flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3)), new THREE.PointsMaterial({ size: .32, color: '#fff', fog: false })); flakes.frustumCulled = false; scene.add(flakes);

const COL = WORLDS.map(w => Object.fromEntries(Object.entries(w.pal).map(([k, v]) => [k, new THREE.Color(v)])));
const st = { d: 20, o: 0, y: roadY(20), h: 0, v: 0, slip: 0, steer: 0, spin: 0, roll: 0, pitch: 0 };
const camP = new THREE.Vector3(), camL = new THREE.Vector3(), tmp = new THREE.Vector3(), mat = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3();
let shake = 0, wide = 1, camReady = false;

// ---------- Défilement -> distance ----------
let stops = [];
function measure() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); }
  camera.aspect = w / h; wide = w > 820 ? 1 : 0;
  stops = [...document.querySelectorAll('[data-round]')].map(e => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
}
function targetD() {
  if (!stops.length) return 20; // onglet ouvert en arrière-plan : pas encore de taille
  let y = scrollY, i = 0; while (i < stops.length - 1 && y >= stops[i + 1].top) i++;
  const p = clamp((y - stops[i].top) / stops[i].h, 0, 1);
  return i === 0 ? mix(20, START, Math.pow(p, 1.2)) : worldStart(i) + p * LEN * (i === stops.length - 1 ? .9 : 1);
}
function goTo(i) { const s = stops[i]; scrollTo({ top: s.top + s.h * (i ? .22 : 0), behavior: calmMotion ? 'auto' : 'smooth' }); }

// ---------- Mode pilotage ----------
const key = {}, touch = { l: 0, r: 0, b: 0 }; let drive = null, savedY = 0;
const codes = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'down', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => { if (!drive) return; if (e.code === 'Escape') return stopDrive(); if (e.code === 'KeyR' && drive.state !== 'end') return startDrive(drive.i); if (codes[e.code] && !(drive.state === 'end')) { key[codes[e.code]] = 1; e.preventDefault(); } });
addEventListener('keyup', e => { if (codes[e.code]) key[codes[e.code]] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
document.querySelectorAll('[data-touch]').forEach(b => { const k = b.dataset.touch; b.addEventListener('pointerdown', e => { e.preventDefault(); touch[k] = 1; b.setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => touch[k] = 0); b.addEventListener('contextmenu', e => e.preventDefault()); });
const coarse = matchMedia('(pointer: coarse)').matches;
const best = { get(id) { try { return +localStorage.getItem('wrc26-' + id) || null; } catch { return null; } }, set(id, t) { try { localStorage.setItem('wrc26-' + id, t); } catch {} } };
const fmt = t => { const m = Math.floor(t / 60), s = (t % 60).toFixed(1); return m ? `${m}:${s.padStart(4, '0')}` : s; };

function startDrive(i) {
  if (!renderer) return;
  if (!drive) savedY = scrollY;
  const d0 = worldStart(i) + 14;
  drive = { i, state: 'count', t: -3.2, x: roadX(d0), z: -d0, h: headingAt(d0), vx: 0, vz: 0, vy: 0, y: roadY(d0), off: 0, top: 0, notes: notesFor(i), n: 0, last: 9 };
  camReady = false; document.body.classList.add('driving'); $('#hud').hidden = false; $('#result').hidden = true; $('#hud-name').textContent = RALLIES[i - 1].name;
  $('#hud-help').textContent = coarse ? 'Tu accélères tout seul. Gauche et droite pour tourner, au centre pour freiner.' : 'Flèches ou ZQSD pour conduire, espace pour freiner, R pour recommencer.';
  page.paint(i); Sound.start(); $('#hud-quit').focus({ preventScroll: true });
}
function stopDrive(to) {
  const i = drive.i; drive = null; Sound.stop(); document.body.classList.remove('driving'); $('#hud').hidden = true; measure();
  st.o = 0; camReady = false; const s = stops[i]; scrollTo({ top: to ?? (s.top + s.h * .22), behavior: 'instant' }); st.d = targetD();
}
$('#hud-quit').onclick = () => stopDrive(); $('#again').onclick = () => startDrive(drive.i); $('#next').onclick = () => startDrive(drive.i % 13 + 1); $('#back').onclick = () => stopDrive();
$('#sound').onclick = e => { const on = Sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Son activé' : 'Son coupé'; };

function physics(dt) {
  const D = drive, w = WORLDS[D.i]; D.t += dt;
  if (D.state === 'count') { const n = Math.ceil(-D.t); if (n !== D.last && n <= 3) { D.last = n; n > 0 ? Sound.beep(440) : 0; } $('#count').textContent = n > 0 && n <= 3 ? n : ''; if (D.t >= 0) { D.state = 'run'; D.t = 0; Sound.beep(880); $('#count').textContent = 'Partez'; setTimeout(() => $('#count').textContent = '', 700); } }
  const run = D.state === 'run', d = -D.z, o = D.x - roadX(d), onRoad = Math.abs(o) < HALF * 1.15;
  const gas = run && (key.up || (coarse && !touch.b)) ? 1 : 0, brake = D.state === 'end' ? .6 : run && (key.down || touch.b) ? 1 : 0;
  const steer = run ? (key.r || touch.r ? 1 : 0) - (key.l || touch.l ? 1 : 0) : 0; st.steer += (steer - st.steer) * (1 - Math.exp(-dt * 9));
  const fx = Math.sin(D.h), fz = -Math.cos(D.h), rx = Math.cos(D.h), rz = Math.sin(D.h);
  let vf = D.vx * fx + D.vz * fz, vl = D.vx * rx + D.vz * rz; const air = D.y > roadY(d) + .25 && onRoad;
  if (!air) {
    vf += (gas * 24 * (.75 + .25 * w.grip) - brake * 42 * (.55 + .45 * w.grip) * Math.sign(vf > .3 ? 1 : 0) - vf * (.42 + (onRoad ? 0 : 1.1)) * 1) * dt; if (brake && vf < .4) vf = Math.max(0, vf);
    vl *= Math.exp(-dt * (1.6 + 5.2 * w.grip) * (brake ? .6 : 1));
    D.h += st.steer * dt * 2.15 * clamp(vf / 11, 0, 1) * (1 - .3 * clamp(vf / 55, 0, 1)) * (brake ? 1.25 : 1);
  }
  D.vx = fx * vf + rx * vl; D.vz = fz * vf + rz * vl; D.x += D.vx * dt; D.z += D.vz * dt;
  const nd = clamp(-D.z, worldStart(D.i) + 2, TOTAL); D.z = -nd; let no = D.x - roadX(nd);
  if (Math.abs(no) > 11.5) { const s = Math.sign(no); D.x = roadX(nd) + s * 11.4; const hd = headingAt(nd), k = Math.max(0, D.vx * Math.sin(hd) - D.vz * Math.cos(hd)) * .55; if (vf > 9) { shake = .7; Sound.thud(); } D.h = mix(D.h, hd - s * .12, .7); D.vx = Math.sin(hd) * k; D.vz = -Math.cos(hd) * k; no = s * 11.4; }
  const gy = Math.abs(no) < HALF ? roadY(nd) : groundY(nd, no);
  if (D.y > gy + .02) { D.vy -= 26 * dt; D.y += D.vy * dt; if (D.y < gy) { if (D.vy < -5) shake = Math.max(shake, .35); D.y = gy; } } else { const ny = gy; D.vy = clamp((ny - D.y) / Math.max(dt, .001), -30, 9); D.y = ny; }
  const speed = Math.hypot(D.vx, D.vz); D.top = Math.max(D.top, speed);
  Object.assign(st, { d: nd, o: no, y: D.y, h: D.h, v: speed, slip: clamp(vl / 22, -.55, .55) }); if (!onRoad && speed > 8) shake = Math.max(shake, .16);
  Sound.engine(speed / 48, gas, onRoad);
  const finish = worldStart(D.i) + LEN;
  if (run && nd >= finish) {
    D.state = 'end'; const id = RALLIES[D.i - 1].id, old = best.get(id), rec = !old || D.t < old; if (rec) best.set(id, D.t);
    $('#res-time').textContent = fmt(D.t); $('#res-note').textContent = rec ? (old ? `Nouveau record, ${(old - D.t).toFixed(1)} s de mieux.` : 'Premier chrono enregistré sur ce rallye.') : `À ${(D.t - old).toFixed(1)} s de ton record (${fmt(old)}).`;
    $('#res-top').textContent = `Vitesse de pointe : ${Math.round(D.top * 3.6)} km/h`; $('#result').hidden = false; $('#again').focus({ preventScroll: true });
  }
  $('#hud-time').textContent = D.state === 'count' ? '0.0' : D.state === 'run' ? fmt(D.t) : $('#res-time').textContent; $('#hud-speed').textContent = Math.round(speed * 3.6);
  $('#hud-bar').style.transform = `scaleX(${clamp((nd - worldStart(D.i)) / LEN, 0, 1)})`;
  while (D.n < D.notes.length && nd > D.notes[D.n].end - 6) D.n++;
  const n = D.notes[D.n], box = $('#note');
  if (n && D.state !== 'end') { const m = Math.max(0, Math.round((n.d - nd) / 10) * 10); box.hidden = false; if (D.shown !== n) { D.shown = n; $('#note-arrow').innerHTML = arrow(n.dir, n.grade); $('#note-text').textContent = `${n.dir > 0 ? 'Droite' : 'Gauche'} ${n.grade}`; } $('#note-dist').textContent = m ? m + ' m' : 'maintenant'; if (!n.said && n.d - nd < 30 + speed * 1.7) { n.said = 1; if (Sound.on) say(`${n.dir > 0 ? 'Droite' : 'Gauche'} ${n.grade}`); } } else box.hidden = true;
}

// ---------- Boucle ----------
function carPose(dt) {
  const { car, body, wheels, beams, shadow } = S, ground = Math.abs(st.o) < HALF ? roadY(st.d) : groundY(st.d, st.o);
  car.position.set(roadX(st.d) + st.o, st.y + .07, -st.d); car.rotation.set(0, -st.h, 0);
  const airborne = st.y > ground + .1, pitch = airborne ? st.pitch * .98 : Math.atan2(roadY(st.d + 2) - roadY(st.d - 2), 4);
  st.pitch += (pitch - st.pitch) * (1 - Math.exp(-dt * 10)); st.roll += (clamp(-st.steer * st.v * .0022, -.11, .11) - st.roll) * (1 - Math.exp(-dt * 7));
  body.rotation.set(st.pitch, 0, st.roll); body.position.y = (calmMotion ? 0 : Math.sin(performance.now() / 28) * .012 * clamp(st.v / 10, 0, 1)); shadow.position.y = ground - st.y + .06;
  st.spin -= st.v * dt / .43; for (const w of wheels) { w.m.rotation.x = st.spin; if (w.front) w.p.rotation.y = -st.steer * .5; }
  beams.visible = !!WORLDS[worldAt(st.d)].night;
}
let dustT = 0;
function particles(dt, W) {
  dustT += st.v * dt; const grounded = st.y < (Math.abs(st.o) < HALF ? roadY(st.d) : groundY(st.d, st.o)) + .3, tar = WORLDS[W].surface === 'Asphalte' && Math.abs(st.o) < HALF;
  while (dustT > (tar ? 5 : 1.1)) { dustT -= tar ? 5 : 1.1; if (!grounded || st.v < 5) continue; const p = puff[pi = (pi + 1) % PN], side = pi % 2 ? .85 : -.85, c = Math.cos(st.h), s = Math.sin(st.h);
    p.p.set(S.car.position.x + c * side - s * 1.7, st.y + .3, S.car.position.z + s * side + c * 1.7); p.v.set((Math.random() - .5) * 3 + c * side * 1.6, 1.6 + Math.random() * 2.2, (Math.random() - .5) * 3); p.t = 0; p.life = .6 + Math.random() * .7; p.s = .16 + Math.random() * .3 * clamp(st.v / 30, .5, 1.5); }
  puff.forEach((p, i) => { p.t += dt; const k = p.t / p.life; if (k < 1) { p.p.addScaledVector(p.v, dt); p.v.y -= dt * 1.5; } const s = k < 1 ? p.s * Math.sin(Math.PI * Math.pow(k, .55)) * 1.7 : 0; mat.compose(p.p, q0.setFromAxisAngle(tmp.set(0, 1, .3).normalize(), i + p.t), sc.setScalar(Math.max(s, .0001))); puffs.setMatrixAt(i, mat); });
  puffs.instanceMatrix.needsUpdate = true;
  const petal = WORLDS[W].id === 'paraguay', on = WORLDS[W].snow || petal; flakes.visible = !!on;
  if (on) { flakes.material.color.set(petal ? '#ff4f9a' : '#ffffff'); const a = flakes.geometry.attributes.position, t = performance.now() / 1000, R = 60; for (let i = 0; i < FN; i++) { const f = (v, m) => ((v % m) + m) % m; a.setXYZ(i, camera.position.x - R + f(fp[i*3] * 2 * R + t * 3 - camera.position.x, 2 * R), camera.position.y - 20 + f(fp[i*3+1] * 45 - t * (petal ? 2.5 : 6) - camera.position.y, 45), camera.position.z - R + f(fp[i*3+2] * 2 * R - camera.position.z, 2 * R)); } a.needsUpdate = true; }
}
const sky = new THREE.Color(COL[0].sky);
function atmosphere(W, dt) {
  sky.lerp(COL[W].sky, 1 - Math.exp(-dt * 5)); scene.background.copy(sky); scene.fog.color.copy(sky);
  sun.material.color.lerp(COL[W].sun, 1 - Math.exp(-dt * 5)); puffs.material.color.copy(COL[W].dust);
  const night = WORLDS[W].night; sunL.intensity += ((night ? 1.5 : 2.3) - sunL.intensity) * .06; amb.intensity += ((night ? 1.0 : 1.5) - amb.intensity) * .06; amb.color.set(night ? '#aab6ff' : '#ffffff');
  sunL.target.position.copy(S.car.position); sunL.position.copy(S.car.position).add(tmp.set(-40, 60, 30));
  S.worlds.forEach((g, i) => { const a = worldStart(i), b = i ? a + LEN : START; g.visible = st.d > a - 360 && st.d < b + 60; });
}
function cameraMove(dt, W) {
  let c; const u = drive ? [0, 3.5, 8.6, 0, 1.5, 12, 60 + st.v * .28] : null;
  if (u) c = u; else { // un plan par rallye, fondu autour des portiques
    const s = worldStart(W), L = W ? LEN : START, t = (st.d - s) / L, A = WORLDS[W].cam; c = A.slice();
    const e = .13; if (t < e && W) { const B = WORLDS[W - 1].cam, k = .5 + .5 * smooth(0, e, t); c = A.map((v, i) => mix(B[i], v, k)); } else if (t > 1 - e && W < WORLDS.length - 1) { const B = WORLDS[W + 1].cam, k = .5 * smooth(1 - e, 1, t); c = A.map((v, i) => mix(v, B[i], k)); }
  }
  const h = drive ? st.h * .55 + headingAt(st.d + 14) * .45 : headingAt(st.d + 5), C = Math.cos(h), N = Math.sin(h), px = S.car.position.x, pz = S.car.position.z;
  const far = wide || drive ? 1 : 1.35, sx = c[0] * (wide || drive || W ? far : .5), bk = c[2] * far;
  tmp.set(px + C * sx - N * bk, 0, pz + N * sx + C * bk); const td = -tmp.z, gnd = groundY(td, tmp.x - roadX(td)); tmp.y = Math.max((drive ? mix(roadY(st.d), st.y, .4) : st.y) + c[1] * far, gnd + 1);
  const k = camReady ? 1 - Math.exp(-dt * (drive ? 11 : 14)) : 1; camP.lerp(tmp, k); camP.y = Math.max(camP.y, groundY(-camP.z, camP.x - roadX(-camP.z)) + .8);
  const ls = wide || drive || W ? c[3] : .4; tmp.set(px + C * ls + N * c[5], st.y + c[4], pz + N * ls - C * c[5]); camL.lerp(tmp, camReady ? 1 - Math.exp(-dt * 16) : 1); camReady = true;
  camera.position.copy(camP); shake *= Math.exp(-dt * 5); if (!calmMotion && shake > .01) camera.position.add(tmp.set((Math.random() - .5) * shake, (Math.random() - .5) * shake, 0)); camera.lookAt(camL);
  const w = innerWidth, H = innerHeight; camera.fov = c[6] * (camera.aspect < 1 ? (W === 0 && !drive ? 1.45 : 1.22) : 1);
  if (drive) camera.setViewOffset(w, H, 0, wide || drive ? 0 : H * .06, w, H); else wide ? camera.setViewOffset(w, H, -w * .15, 0, w, H) : camera.setViewOffset(w, H, 0, H * .2, w, H);
  camera.updateProjectionMatrix();
  const dir = tmp.set(N, 0, -C).multiplyScalar(560); sun.position.copy(camera.position).add(dir); sun.position.x += C * 150; sun.position.z += N * 150; sun.position.y += 60; sun.scale.setScalar(W === 7 ? 120 : 82); sun.lookAt(camera.position);
}
function heroLetters() {
  const t = Math.max(0, (st.d - 57) / 60), on = st.d < START + 200; S.hero.visible = on; if (!on) return;
  for (const { m, home, v, r } of S.hero.userData.letters) { const e = t * 1.7; m.position.set(home.x + v.x * e, Math.max(home.y + v.y * e - 17 * e * e, -40), v.z * e); m.rotation.set(r.x * e, r.y * e, r.z * e); }
}
let last = performance.now(), curW = -1;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (dt <= 0) return; if (!stops.length) { measure(); if (!stops.length) return; }
  const seasonEnd = $('#saison').getBoundingClientRect().bottom; $('#strip').hidden = !drive && seasonEnd < innerHeight * .6; if (!drive && seasonEnd < -20) return;
  if (drive) physics(dt);
  else { const t = targetD(), old = st.d; st.d += (t - st.d) * (1 - Math.exp(-dt * (calmMotion ? 60 : 6))); if (Math.abs(t - st.d) < .01) st.d = t;
    st.v = Math.abs(st.d - old) / dt; st.o *= .9; st.y = roadY(st.d); st.h = headingAt(st.d); st.slip = 0; st.steer = clamp((headingAt(st.d + 8) - headingAt(st.d - 4)) * 1.6, -1, 1) * (st.v > 1 ? 1 : .3); }
  const W = worldAt(st.d); carPose(dt); heroLetters(); cameraMove(dt, W); atmosphere(W, dt); particles(dt, W);
  if (W !== curW) { curW = W; if (!drive) page.paint(W); } if (!drive) page.progress((st.d - START) / (13 * LEN));
  renderer.render(scene, camera);
}
measure(); new ResizeObserver(measure).observe($('main')); addEventListener('resize', measure); document.fonts?.ready.then(measure);
if (renderer) { st.d = targetD(); atmosphere(worldAt(st.d), 1); requestAnimationFrame(frame); document.body.classList.add('ready'); }
window.__wrc = { st, get drive() { return drive; }, key, startDrive, measure, S };
