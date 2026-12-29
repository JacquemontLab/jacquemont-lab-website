import { shatter } from './shatter.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const at = f => new URL(`../${f}`, import.meta.url).href;    // les pages françaises, dans fr/, partagent ces fichiers

// la photo « Break the ice » n'a que 900 px de large : au-delà, on la montre entière et moins large plutôt qu'agrandie
shatter($('#stage'), $('#shatter'), $('#other'), at('img/team.webp'), at($('#stage').clientWidth > 900 ? 'img/axes-full.webp' : 'img/axes.webp'), calm);

/* ---------- publications et médias : les flèches avancent d'autant de cartes qu'on en voit ---------- */
for (const strip of $$('.strip')) {
  const row = $('ul', strip), arrows = $$('.arrow', strip);
  const step = () => { const w = row.children[1].offsetLeft - row.children[0].offsetLeft; return w * Math.max(1, Math.floor(row.clientWidth / w + .1)); };
  const ends = () => { const x = row.scrollLeft, max = row.scrollWidth - row.clientWidth; arrows.forEach(a => a.setAttribute('aria-disabled', a.dataset.to < 0 ? x < 4 : x > max - 4)); };
  arrows.forEach(a => { a.hidden = false; a.addEventListener('click', () => row.scrollBy({ left: a.dataset.to * step(), behavior: calm.matches ? 'auto' : 'smooth' })); });
  row.addEventListener('scroll', ends, { passive: true });
  new ResizeObserver(ends).observe(row);
}

/* ---------- projets : un à la fois, son texte et sa figure s'ouvrent ---------- */
document.documentElement.classList.add('live');
const works = $$('.works li');
const showWork = k => works.forEach((li, i) => { li.classList.toggle('on', i === k); $('button', li).setAttribute('aria-expanded', i === k); });
works.forEach((li, k) => $('button', li).addEventListener('click', () => {
  showWork(k);
  const top = li.getBoundingClientRect().top - 90; if (top < 0) scrollBy(0, top); // le texte refermé au-dessus a pu faire remonter le titre
}));
showWork(0);

// les pipelines refermés, le bouton remonte : il reste à l'écran
$('.tools .rest').addEventListener('toggle', e => { if (!e.target.open) $('summary', e.target).scrollIntoView({ block: 'nearest' }); });

/* ---------- la paire de chromosomes : bandes à l'échelle, d'après data/bands.json ----------
   Le premier chromosome est typique ; le second perd la bande choisie, la garde ou la porte deux fois. */
const STAIN = { gneg: '#e9e5ef', gpos25: '#cbc3d8', gpos50: '#a99dbd', gpos75: '#7d6e97', gpos100: '#574772' }; // les mêmes teintes que dans explorer.js
const dose = { chr: 'chr16', band: 'p11.2', copies: 2 };
let bands = null, regions = [], drawn = '';                  // regions : pour chaque chromosome, les deux emplacements de la bande choisie
function piece(width, stain) {
  const i = document.createElement('i');
  i.style.width = `${width}px`; if (stain) i.style.background = STAIN[stain] ?? '#d8d2e2'; else i.className = 'region';
  return i;
}
function chromosome(list, scale) {
  const row = document.createElement('div'), arms = { p: document.createElement('span'), q: document.createElement('span') }, spots = [piece(0), piece(0)];
  for (const [name, from, to, stain] of list) arms[name[0]].append(...name === dose.band ? spots : [piece((to - from) * scale, stain)]);
  row.append(arms.p, arms.q);
  return [row, spots];
}
function drawPair() {
  const box = $('#pair'), key = [dose.chr, box.clientWidth].join();
  if (!bands || !box.clientWidth) return;
  const list = bands[dose.chr], [, from, to] = list.find(b => b[0] === dose.band);
  const scale = (box.clientWidth - 12) / (list.at(-1)[2] + to - from);                 // la place d'une duplication est prévue
  const rows = key === drawn ? [] : [0, 1].map(() => chromosome(list, scale));
  if (rows.length) { drawn = key; regions = rows.map(r => r[1]); }
  const width = Math.max(9, (to - from) * scale);                                      // une bande trop fine à l'écran est élargie
  regions.forEach((spots, k) => spots.forEach((e, i) => { e.style.width = `${i < (k ? dose.copies - 1 : 1) ? width : 0}px`; }));
  if (rows.length) box.replaceChildren(...rows.map(r => r[0]));
}
fetch(at('data/bands.json')).then(r => r.json()).then(d => { bands = d; drawPair(); }).catch(console.error);
new ResizeObserver(drawPair).observe($('#pair'));

// le bouton vers l'explorateur ouvre la région choisie ; si elle n'y est pas, il propose les autres
const explore = () => { const id = $('[data-locus][aria-pressed=true]').dataset.explore, [here, other] = $('#explore').children; $('#explore').hash = id ?? ''; here.hidden = !id; other.hidden = !!id; };
explore();
function changeDose(o) {
  Object.assign(dose, o);
  $$('[data-locus]').forEach(b => b.setAttribute('aria-pressed', b.dataset.locus === `${dose.chr},${dose.band}`));
  $$('[data-copies]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.copies === dose.copies));
  explore(); drawPair();
}
$$('[data-locus]').forEach(b => b.addEventListener('click', () => { const [chr, band] = b.dataset.locus.split(','); changeDose({ chr, band }); }));
$$('[data-copies]').forEach(b => b.addEventListener('click', () => changeDose({ copies: +b.dataset.copies })));
