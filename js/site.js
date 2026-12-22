const $ = s => document.querySelector(s), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const two = n => String(n).padStart(2, '0'), fr = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 0 });

// Accueil : trois vues, commandées par les flèches
const VUES = [
  { num:'26', petit:'Championnat du monde des rallyes', titre:'WRC 2026', sous:'13 rallyes, 247 spéciales, un titre joué au dernier virage', lien:['Voir les rallyes','#rallyes'] },
  { num:'33', petit:'Elfyn Evans et Scott Martin', titre:'Evans', sous:'champion du monde, 243 points', lien:['Voir le classement','#pilotes'] },
  { num:'27', petit:'Reprise le 21 janvier', titre:'2027', sous:'15 rallyes et de nouvelles voitures', lien:['Voir le calendrier','#suite'] },
];
VUES[0].sous = `13 rallyes, ${RALLYES.reduce((s, r) => s + r.speciales, 0)} spéciales, un titre joué au dernier virage`;
let vue = 0;
function montre(i) {
  vue = (i + VUES.length) % VUES.length; const v = VUES[vue];
  $('#h-num').textContent = v.num; $('#h-petit').textContent = v.petit; $('#h-titre').textContent = v.titre; $('#h-sous').textContent = v.sous;
  $('#h-lien').textContent = v.lien[0]; $('#h-lien').href = v.lien[1];
  document.querySelectorAll('.visuels img').forEach((im, k) => { im.loading = 'eager'; im.classList.toggle('on', k === vue); });
}
$('#h-prev').onclick = () => montre(vue - 1); $('#h-next').onclick = () => montre(vue + 1); montre(0);

// Compte à rebours jusqu'au premier jour du Monte-Carlo 2027, heure de Paris
const DEPART = Date.parse('2027-01-21T00:00:00+01:00');
function rebours() { const r = DEPART - Date.now(); if (r <= 0) { $('.rebours').hidden = true; return; } const m = Math.floor(r / 6e4); $('#r-j').textContent = two(Math.floor(m / 1440)); $('#r-h').textContent = two(Math.floor(m / 60) % 24); $('#r-m').textContent = two(m % 60); }
rebours(); setInterval(rebours, 1e4);

// Rallyes
$('#grille').innerHTML = RALLYES.map((r, i) => `<button class="carte" data-i="${i}" data-s="${r.surface}"><span class="fantome" aria-hidden="true">${two(i + 1)}</span><span class="c-nom">${r.nom}</span><span class="c-dates">${r.dates}</span><span class="c-bas"><span><strong>${r.pilote}</strong>${r.equipe}</span><span class="pilule">${r.surface}</span></span></button>`).join('');
const S = ['Tous', 'Terre', 'Asphalte', 'Neige', 'Mixte'];
$('#filtres').innerHTML = S.map((s, i) => `<button class="pilule" aria-pressed="${!i}" data-f="${s}">${s} ${i ? RALLYES.filter(r => r.surface === s).length : RALLYES.length}</button>`).join('');
$('#filtres').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#filtres button').forEach(x => x.setAttribute('aria-pressed', x === b)); const f = b.dataset.f; document.querySelectorAll('.carte').forEach(c => c.hidden = f !== 'Tous' && c.dataset.s !== f); $('#rallyes').classList.toggle('filtre', f !== 'Tous'); };

const D = $('#fiche'); let cur = 0;
function fiche(i) {
  cur = (i + RALLYES.length) % RALLYES.length; const r = RALLYES[cur], p = RALLYES[(cur + 12) % 13], n = RALLYES[(cur + 1) % 13];
  $('#f-num').textContent = two(cur + 1); $('#f-dates').textContent = `${r.dates} 2026`; $('#f-titre').textContent = r.titre; $('#f-pilote').textContent = r.pilote; $('#f-co').textContent = `et ${r.copilote}, ${r.equipe}`; $('#f-temps').textContent = r.temps; $('#f-recit').textContent = r.recit;
  $('#f-infos').innerHTML = [['Départ', r.base], ['Surface', r.surface], ['Spéciales', r.speciales], ['Chronométrés', fr(r.km) + ' km']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#f-prev').textContent = p.nom; $('#f-next').textContent = n.nom; if (!D.open) { D.showModal(); document.documentElement.style.overflow = 'hidden'; }
}
D.addEventListener('close', () => document.documentElement.style.overflow = ''); D.addEventListener('click', e => { if (e.target === D) D.close(); });
$('#f-x').onclick = () => D.close(); $('#f-prev').onclick = () => fiche(cur - 1); $('#f-next').onclick = () => fiche(cur + 1);
D.addEventListener('keydown', e => { if (e.key === 'ArrowRight') fiche(cur + 1); if (e.key === 'ArrowLeft') fiche(cur - 1); });
document.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) fiche(+b.dataset.i); });

// Classement
$('#table').innerHTML = PILOTES.map(([n, p, t, num, pts, v], i) => `<li data-num="${num}" data-nom="${n}" style="--v:${pts / 243}"><span class="rang">${i + 1}</span><span class="qui"><strong>${n}</strong><small>${p}, ${t}</small></span><span class="vict">${v.map(k => `<button data-i="${k - 1}">${RALLYES[k - 1].nom}</button>`).join('')}</span><b>${pts}</b></li>`).join('');
$('#table').addEventListener('pointerover', e => { const l = e.target.closest('li'); if (l) { $('#c-num').textContent = l.dataset.num; $('#c-nom').textContent = l.dataset.nom; } });

$('#cal').innerHTML = SAISON_2027.map(([n, d, s, k]) => `<li><strong>${n}</strong><span>${d}</span><span>${s}${k ? `<em>${k}</em>` : ''}</span></li>`).join('');

// Casque : 36 images, tournées au scroll, à la souris ou aux flèches du clavier
const F = $('#casque'), cv = F.querySelector('canvas'), cx = cv.getContext('2d'), imgs = []; let off = 0, scr = 0, drag = null, charge = false;
function dessine() { const k = ((Math.round(scr + off) % 36) + 36) % 36, im = imgs[k]; F.setAttribute('aria-valuenow', k * 10); if (im?.complete && im.naturalWidth) { cx.clearRect(0, 0, 640, 640); cx.drawImage(im, 0, 0); } }
new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting || charge) return; charge = true; ob.disconnect(); for (let k = 0; k < 36; k++) { const im = new Image(); im.onload = dessine; im.src = `img/casque/${two(k)}.webp`; imgs[k] = im; } }, { rootMargin: '900px' }).observe(F);
F.addEventListener('pointerdown', e => { drag = { x: e.clientX, o: off }; F.setPointerCapture(e.pointerId); });
F.addEventListener('pointermove', e => { if (drag) { off = drag.o + (e.clientX - drag.x) / 14; dessine(); } });
for (const t of ['pointerup', 'pointercancel']) F.addEventListener(t, () => drag = null);
F.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { off += d; dessine(); e.preventDefault(); } });

// Parallaxe légère : les pilotes glissent devant les cadres
const par = [...document.querySelectorAll('.deborde, footer>img')]; let prevu = false;
function defile() { prevu = false; const h = innerHeight; if (!drag) { const r = F.getBoundingClientRect(); scr = (h - r.top) / h * 11 + 31; dessine(); } if (calme) return; for (const e of par) { const r = e.parentElement.getBoundingClientRect(); if (r.bottom > -200 && r.top < h + 200) e.style.setProperty('--y', ((r.bottom - h) * .07).toFixed(1) + 'px'); } }
addEventListener('scroll', () => { if (!prevu) { prevu = true; requestAnimationFrame(defile); } }, { passive: true }); addEventListener('resize', defile); defile();
