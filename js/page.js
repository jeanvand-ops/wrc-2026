// Contenu de la page : sections des rallyes, classement, atelier de notes.
import { RALLIES, STANDINGS } from './data.js';
import { say } from './sound.js';
const $ = s => document.querySelector(s), km = n => Math.round(n) + ' km', label = r => r.sign.toLowerCase().replace(/(^|-)./g, c => c.toUpperCase());

// Un virage de grade 1 (épingle) à 6 (presque à fond), dessiné comme une flèche.
const TURN = { 1: 175, 2: 125, 3: 95, 4: 68, 5: 42, 6: 22 };
export function bendPath(dir, grade) {
  const a = TURN[grade] * Math.PI / 180, r = [0, 13, 19, 27, 38, 58, 100][grade], L = 24, pts = []; let x = 0, y = 0;
  pts.push([0, 0], [0, -L]); y = -L; const n = 14; for (let i = 1; i <= n; i++) { const t = a * i / n; pts.push([r - r * Math.cos(t), -L - r * Math.sin(t)]); }
  const e = pts.at(-1), E = [e[0] + Math.sin(a) * 20, e[1] - Math.cos(a) * 20]; pts.push(E);
  return { pts: pts.map(p => [p[0] * dir, p[1]]), a: a * dir, end: [E[0] * dir, E[1]] };
}
export function arrow(dir, grade) {
  const { pts, a, end } = bendPath(dir, grade), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = 20, x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + 8, s = Math.max(x1 - x0, y1 - y0);
  return `<svg viewBox="${(x0 + x1) / 2 - s / 2} ${(y0 + y1) / 2 - s / 2} ${s} ${s}" aria-hidden="true"><path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="11"/><path d="M-15 2L15 2L0 -18Z" fill="currentColor" transform="translate(${end}) rotate(${a * 180 / Math.PI})"/></svg>`;
}

export function setupPage({ go, drive }) {
  $('#rounds').innerHTML = RALLIES.map((r, i) => `<section data-round="${i + 1}" id="${r.id}" style="--panel:${r.pal.panel};--ink:${r.pal.ink}"><div class="hold"><article>
    <h2>${r.name}</h2><p class="when">${r.dates}, ${r.base}</p>
    <p class="win"><strong>${r.winner}</strong> et ${r.co}, ${r.car}</p><p class="time">${r.time}</p>
    <p>${r.story}</p><p class="facts">${r.stages} spéciales, ${km(r.km)}. ${r.surface}.</p>
    <button data-drive="${i + 1}">Conduire ici</button></article></div></section>`).join('');
  $('#strip').innerHTML = `<i></i>` + RALLIES.map((r, i) => `<a href="#${r.id}" data-go="${i + 1}" aria-label="${r.name}"><span>${label(r)}</span></a>`).join('');
  $('#table').innerHTML = STANDINGS.map(([n, t, p, w], i) => `<li class="${t.toLowerCase()}" style="--w:${p / 243}"><b>${p}</b><div class="lane"><span class="who">${n}<small>${t}</small></span><span class="wins">${w.map(k => `<button data-go="${k + 1}" title="Voir ${RALLIES[k].name}">${label(RALLIES[k])}</button>`).join('')}</span></div></li>`).join('');
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'), d = e.target.closest('[data-drive]'); if (g) { e.preventDefault(); go(+g.dataset.go); } if (d) drive(+d.dataset.drive); });

  // Atelier de notes
  let dir = -1, grade = 3; const words = { 1: 'Épingle. On se jette dedans au frein à main.', 2: 'Très serré. Première ou deuxième.', 3: 'Serré. Il faut vraiment freiner.', 4: 'Moyen. On freine un peu, on jette la voiture.', 5: 'Rapide. On lève à peine.', 6: 'Presque droit. À fond, si on y croit.' };
  const draw = () => {
    const { pts, a, end } = bendPath(dir, grade), P = 'M' + pts.map(p => p.join(' ')).join('L');
    $('#bend').innerHTML = `<path d="${P}" class="r1"/><path d="${P}" class="r2"/><path d="M-9 4L9 4L0 -13Z" class="r3" transform="translate(${end}) rotate(${a * 180 / Math.PI})"/>`;
    $('#call').textContent = `${dir < 0 ? 'Gauche' : 'Droite'} ${grade}`; $('#mean').textContent = words[grade]; $('#grade').value = grade;
    $('#left').setAttribute('aria-pressed', dir < 0); $('#right').setAttribute('aria-pressed', dir > 0);
  };
  $('#grade').oninput = e => { grade = +e.target.value; draw(); }; $('#left').onclick = () => { dir = -1; draw(); }; $('#right').onclick = () => { dir = 1; draw(); };
  $('#speak').onclick = () => say($('#call').textContent); draw();

  const links = [...document.querySelectorAll('#strip a')], root = document.documentElement.style;
  return {
    paint(i) { const p = i ? RALLIES[i - 1].pal : { panel: '#ffffff', ink: '#47235c' }; root.setProperty('--panel', p.panel); root.setProperty('--ink', p.ink); links.forEach((a, k) => k === i - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); },
    progress(p) { $('#strip').style.setProperty('--p', Math.max(0, Math.min(1, p))); },
  };
}
