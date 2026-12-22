const $ = s => document.querySelector(s);

// Zones de la voiture : le menu et les points font la même chose, la vue s'approche de la zone
$('#menu').innerHTML = `<button data-z="">Vue d’ensemble</button>` + POINTS.map(p => `<button data-z="${p.id}">${p.menu}</button>`).join('');
$('#points').innerHTML = POINTS.map(p => `<div class="point ${p.cote}" data-p="${p.id}" style="left:${p.x}%;top:${p.y}%"><button data-z="${p.id}" aria-label="${p.titre}"></button><div class="bulle"><strong>${p.titre}</strong><p>${p.texte}</p></div></div>`).join('');
let zone = '';
function vise(id) {
  zone = id; const p = POINTS.find(q => q.id === id), a = $('#auto'), petit = innerWidth < 900;
  document.querySelectorAll('#menu button').forEach(b => b.setAttribute('aria-pressed', b.dataset.z === id));
  document.querySelectorAll('.point').forEach(e => e.classList.toggle('on', e.dataset.p === id)); a.classList.toggle('zoom', !!p);
  const z = p ? (petit ? 1.25 : 1 + (p.zoom - 1) * .55) : 1; a.style.setProperty('--z', z);
  a.style.setProperty('--tx', p ? (50 - p.x) * .42 * (petit ? 1.3 : 1) + '%' : '0%'); a.style.setProperty('--ty', p ? (48 - p.y) * .3 + '%' : '0%');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) vise(b.dataset.z === zone ? '' : b.dataset.z); });
addEventListener('keydown', e => { if (e.key === 'Escape') vise(''); }); vise('');

// La voiture suit légèrement la souris
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calme && matchMedia('(hover: hover)').matches) $('.scene').addEventListener('pointermove', e => { const a = $('#auto'); a.style.setProperty('--mx', ((e.clientX / innerWidth - .5) * -14).toFixed(1) + 'px'); a.style.setProperty('--my', ((e.clientY / innerHeight - .5) * -8).toFixed(1) + 'px'); });

// Teintes : l'image et l'ambiance changent ensemble
const TEINTES = [['bleu', 'Bleu nuit', '#1a35ff'], ['violet', 'Violet', '#8a2be2'], ['vert', 'Vert', '#0c9a5f'], ['graphite', 'Graphite', '#8b93a3']];
$('#teintes').innerHTML = TEINTES.map(([k, n, c]) => `<button data-t="${k}" style="--c:${c}" aria-label="${n}" title="${n}" aria-pressed="${k === 'bleu'}"></button>`).join('');
$('#teintes').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const im = new Image(); im.src = `img/puma-${b.dataset.t}.webp`; try { await im.decode(); } catch { return; }
  $('#puma').src = im.src; document.documentElement.dataset.teinte = b.dataset.t; document.querySelectorAll('#teintes button').forEach(x => x.setAttribute('aria-pressed', x === b)); };

const R = $('#chiffres'), pas = d => R.scrollBy({ left: d * R.clientWidth * .6, behavior: calme ? 'auto' : 'smooth' });
$('#av').onclick = () => pas(1); $('#ar').onclick = () => pas(-1);
function bouts() { $('#ar').disabled = R.scrollLeft < 4; $('#av').disabled = R.scrollLeft > R.scrollWidth - R.clientWidth - 4; } R.addEventListener('scroll', bouts, { passive: true }); addEventListener('resize', bouts); bouts();
$('#plus').onclick = e => { const i = $('#infos'); i.hidden = !i.hidden; e.currentTarget.setAttribute('aria-expanded', !i.hidden); };

$('#liste').innerHTML = RALLYES.map(r => `<details name="rallye"><summary><strong>${r.nom}</strong><span>${r.dates}</span><span>${r.pilote}, ${r.equipe}</span><b>${r.temps}</b></summary><div><p>${r.recit}</p><p>${r.speciales} spéciales, ${Math.round(r.km)} km. ${r.surface}. Base : ${r.base}.</p></div></details>`).join('');
$('#gens').innerHTML = EQUIPAGES.map(([p, c, t]) => { const i = p.indexOf(' '); return `<li><strong><small>${p.slice(0, i)}</small>${p.slice(i + 1)}</strong><p>avec ${c}</p><span>${t}</span></li>`; }).join('');
$('#cal').innerHTML = SAISON_2027.map(([n, d, s, k]) => `<li><strong>${n}</strong><span>${d}</span><span>${s}${k ? `<em>${k}</em>` : ''}</span></li>`).join('');

// Rubrique active dans le menu
const liens = [...document.querySelectorAll('nav a')];
new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) liens.forEach(l => l.hash === '#' + e.target.id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -50%' }).observe($('#voiture'));
