// La route : une seule spéciale continue, décrite par la distance d.
// Les z sont négatifs vers l'avant, x est une fonction de d : la route ne se recoupe jamais.
import { RALLIES, HERO } from './data.js';
export const START = 200, LEN = 640, HALF = 5.2;
export const WORLDS = [HERO, ...RALLIES];
export const TOTAL = START + RALLIES.length * LEN + 360;
export const worldAt = d => d < START ? 0 : Math.min(RALLIES.length, 1 + Math.floor((d - START) / LEN));
export const worldStart = i => i === 0 ? 0 : START + (i - 1) * LEN;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const mix = (a, b, t) => a + (b - a) * t;

const N = TOTAL + 400, X = new Float32Array(N), Y = new Float32Array(N), S = new Float32Array(N);
for (let d = 1; d < N; d++) {
  const i = worldAt(d), w = WORLDS[i], s0 = worldStart(i), end = i ? s0 + LEN : START;
  const calm = i ? smooth(s0 + 15, s0 + 80, d) * (i === RALLIES.length && d > end ? 0 : 1 - smooth(end - 90, end - 20, d)) : smooth(110, 150, d) * (1 - smooth(150, 190, d));
  S[d] = 1.2 * w.twist * calm * (.75 * Math.sin(d / 34) + .55 * Math.sin(d / 19.3 + 2) + .35 * Math.sin(d / 61 + 1));
  X[d] = X[d - 1] + S[d];
  Y[d] = w.bumps * calm * (Math.sin(d / 27) + .5 * Math.sin(d / 13.7)) ;
}
const at = (A, d) => { d = clamp(d, 0, N - 2); const i = Math.floor(d); return A[i] + (A[i + 1] - A[i]) * (d - i); };
export const roadX = d => at(X, d), roadY = d => at(Y, d), slope = d => at(S, d);
export const headingAt = d => Math.atan(slope(d));

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
export function groundY(d, o) { // o : écart latéral au centre de la route
  const a = Math.abs(o), i = worldAt(d);
  const near = Math.min(d - worldStart(i), (i ? worldStart(i) + LEN : START) - d);
  const r = WORLDS[i].relief * (.35 + .65 * smooth(0, 90, near));
  return roadY(d) * (1 - smooth(20, 90, a)) - (a > HALF ? .12 : 0)
    + r * smooth(9, 75, a) * (noise(d / 46 + 7, o / 30 + 3) * 1.5 - .25)
    + smooth(7, 16, a) * (noise(d / 9, o / 8) - .3) * 1.5;
}

// Notes du copilote, calculées depuis la courbure. 1 = épingle, 6 = presque à fond.
export function notesFor(i) {
  const a = worldStart(i) + 40, b = worldStart(i) + LEN - 40, out = []; let cur = null;
  for (let d = a; d < b; d += 2) {
    const k = (headingAt(d + 6) - headingAt(d - 6)) / 12, dir = k > .0045 ? 1 : k < -.0045 ? -1 : 0;
    if (cur && dir !== cur.dir) { if (cur.turn > .16) out.push(cur); cur = null; }
    if (dir) { cur ??= { d, dir, turn: 0, k: 0 }; cur.end = d; cur.turn += Math.abs(k) * 2; cur.k = Math.max(cur.k, Math.abs(k)); }
  }
  for (const n of out) n.grade = clamp(Math.round(7 - n.k * 115), 1, 6);
  return out;
}
