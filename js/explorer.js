/* explorer.js — l'explorateur de CNV : l'anneau du génome, la région choisie, ses gènes et les articles du labo.
   Données : data/cnv.json, une ligne par région et une par article. Les textes fixes sont dans content/explorer.html ; ceux écrits ici le sont dans les deux langues. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = $('svg').namespaceURI;
// crée un élément ; les textes passent par textContent, jamais par du HTML
function el(tag, attrs = {}, ...kids) {
  const svg = /^(svg|g|path|rect|text|circle|polygon|title|line|clipPath)$/.test(tag);
  const e = svg ? document.createElementNS(NS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k === 'on') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f); else if (v !== null && v !== undefined) e.setAttribute(k, v);
  e.append(...kids.filter(x => x !== null));
  return e;
}

/* ---------- textes ---------- */
const T = {
  en: {
    ring: 'The human genome drawn as a ring of 24 chromosomes, with four regions to choose from', papersN: n => `${n} papers`, chr: 'Chromosome',
    prox: 'Proximal', dist: 'Distal', letters: n => `about ${n} DNA letters`, million: 'million', genesN: n => `${n} genes`,
    failed: 'The data could not be loaded. Please reload the page.', tap: 'Choose a gene to see its full name.', ncbi: 'See it at NCBI Gene', genes: 'Genes', papers: 'Our papers',
    about: 'On this region', compare: 'Across several regions', all: 'All', more: n => `Show ${n} more`, also: 'Also on', why: 'Why it is listed here',
    abstract: 'abstract', text: 'full text', source: 'Position', recalc: ', start recalculated from hg19',
    topics: { brain: 'Brain', cognition: 'Cognition', mental: 'Mental health', body: 'Weight and growth', genes: 'Genes and cells', health: 'Epilepsy' },
    sub: { '16p11.2': 'Between breakpoints BP4 and BP5', '16p11.2-distal': 'Between breakpoints BP2 and BP3', '1q21.1': 'Distal part, between breakpoints BP3 and BP4', '22q11.2': 'Between repeats LCR22-A and LCR22-D', '15q11.2': 'Between breakpoints BP1 and BP2' }
  },
  fr: {
    ring: 'Le génome humain dessiné comme un anneau de 24 chromosomes, avec quatre régions à choisir', papersN: n => `${n} articles`, chr: 'Chromosome',
    prox: 'Proximale', dist: 'Distale', letters: n => `environ ${n} lettres d’ADN`, million: 'millions de', genesN: n => `${n} gènes`,
    failed: 'Les données n’ont pas pu être chargées. Rechargez la page.', tap: 'Choisissez un gène pour voir son nom complet.', ncbi: 'Voir sur NCBI Gene', genes: 'Gènes', papers: 'Nos articles',
    about: 'Sur cette région', compare: 'Sur plusieurs régions', all: 'Tous', more: n => `Afficher les ${n} autres`, also: 'Aussi sur', why: 'Pourquoi cet article est ici',
    abstract: 'résumé', text: 'texte intégral', source: 'Position', recalc: ', début recalculé depuis hg19',
    topics: { brain: 'Cerveau', cognition: 'Cognition', mental: 'Santé mentale', body: 'Poids et croissance', genes: 'Gènes et cellules', health: 'Épilepsie' },
    sub: { '16p11.2': 'Entre les points de cassure BP4 et BP5', '16p11.2-distal': 'Entre les points de cassure BP2 et BP3', '1q21.1': 'Partie distale, entre les points de cassure BP3 et BP4', '22q11.2': 'Entre les répétitions LCR22-A et LCR22-D', '15q11.2': 'Entre les points de cassure BP1 et BP2' }
  }
};
const lang = document.documentElement.lang, t = () => T[lang];

/* ---------- repères du génome ---------- */
const HG38 = [248.956, 242.194, 198.296, 190.215, 181.538, 170.806, 159.346, 145.139, 138.395, 133.797, 135.087, 133.275, 114.364, 107.044, 101.991, 90.338, 83.257, 80.373, 58.618, 64.444, 46.710, 50.818, 156.041, 57.227];
const base = id => id.replace('-distal', ''), slug = id => id.replace('.', '-');
let data, id = null, topic = null, open = false, gene = null, pinned = false;   // pinned : gène choisi au clic, que le survol ne remplace pas
const region = k => data.regions.find(r => r.id === k);
const papersOf = k => data.papers.filter(p => p.links[k]);
const label = k => k === '16p11.2' ? `16p11.2 ${t().prox.toLowerCase()}` : k === '16p11.2-distal' ? `16p11.2 ${t().dist.toLowerCase()}` : k;

function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

/* ---------- l'anneau : des éclats de verre, comme la sculpture du site ---------- */
const TAU = Math.PI * 2, gap = .028, total = HG38.reduce((a, b) => a + b, 0), span = TAU - gap * 24;
const arcs = []; { let a = 0; for (const l of HG38) { const w = l / total * span; arcs.push([a, w]); a += w + gap; } }
const angle = (chr, mb) => arcs[chr - 1][0] + mb / HG38[chr - 1] * arcs[chr - 1][1];
const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
const n1 = x => x.toFixed(1);
function arcPath(a, b, r0, r1) {
  const big = b - a > Math.PI ? 1 : 0, p = (x, r) => at(x, r).map(n1).join(' ');
  return `M${p(a, r1)}A${r1} ${r1} 0 ${big} 1 ${p(b, r1)}L${p(b, r0)}A${r0} ${r0} 0 ${big} 0 ${p(a, r0)}Z`;
}
// un éclat : un petit triangle irrégulier
function shard(r, [x, y], size, dir, stretch) {
  const c = Math.cos(dir), s = Math.sin(dir), o = r() * TAU;
  return 'M' + [0, 1, 2].map(i => { const a = o + i * 2.094 + (r() - .5), q = size * (.6 + r() * .6), u = Math.cos(a) * q * stretch, v = Math.sin(a) * q; return `${n1(x + u * c - v * s)} ${n1(y + u * s + v * c)}`; }).join('L') + 'Z';
}
const CHOICES = ['1q21.1', '15q11.2', '16p11.2', '22q11.2'];
const RIN = 196, ROUT = 236;
function drawRing() {
  const r = rng(91), svg = el('svg', { viewBox: '-360 -330 720 580', role: 'group', 'aria-label': t().ring });
  HG38.forEach((l, k) => {
    const [a, w] = arcs[k], g = el('g'), color = k % 2 ? 'var(--violet)' : 'var(--plum)';
    g.append(el('path', { d: arcPath(a, a + w, RIN, ROUT), fill: color, opacity: k % 2 ? .13 : .16 }));
    for (const op of [.12, .2, .34]) {         // trois couches de transparence : un tracé chacune, plutôt qu'un millier d'éléments
      let d = ''; for (let i = 0; i < l * .24; i++) { const u = a + r() * w; d += shard(r, at(u, RIN + 4 + r() * (ROUT - RIN - 8)), 7.5, u, 1.4); }
      g.append(el('path', { d, fill: color, opacity: op }));
    }
    svg.append(g);
    if (![1, 15, 16, 19, 21, 22].includes(k + 1)) { const [x, y] = at(a + w / 2, RIN - 19); svg.append(el('text', { class: 'num', x: n1(x), y: n1(y + 5) }, k < 22 ? String(k + 1) : 'XY'[k - 22])); }
  });
  for (const k of CHOICES) {
    const g0 = region(k), a = angle(+g0.chr, (g0.start + g0.end) / 2e6), mark = el('g', { class: 'mark-region', 'data-id': k, tabindex: 0, role: 'button', on: { click: () => choose(k, true), keydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(k, true); } } } });
    const spike = (color, r0, dir) => { let d = ''; for (let i = 0; i < 46; i++) { const u = i / 46, q = a + (r() - .5) * .045 * (1 - u * .5); d += shard(r, at(q, r0 + dir * u * 48), 6, q + Math.PI / 2, 1.8); } return el('path', { class: 'spike', d, fill: color, 'fill-opacity': .62 }); };
    const tip = at(a, ROUT + 50), left = tip[0] < 0, tx = at(a, ROUT + 58), y = tx[1] + 8;
    mark.append(el('path', { class: 'under', d: arcPath(a - .016, a + .016, RIN - 2, ROUT + 2) }), spike('var(--orange)', RIN - 2, -1), spike('var(--violet)', ROUT + 2, 1),
      el('text', { x: n1(tx[0]), y: n1(y), 'text-anchor': left ? 'end' : 'start' }, k));
    const lx = left ? tx[0] - 112 : tx[0] - 8;
    mark.prepend(el('rect', { class: 'hit', x: n1(lx), y: n1(tx[1] - 24), width: 120, height: 48, fill: 'transparent' }), el('path', { d: arcPath(a - .085, a + .085, RIN - 52, ROUT + 54), fill: 'transparent' }));
    svg.append(mark);
  }
  svg.append(el('text', { class: 'mid', y: 8 }), el('text', { class: 'mid2', y: 42 }));
  $('.ring').replaceChildren(svg);
}

/* ---------- la région : le chromosome, puis ses gènes à l'échelle ---------- */
const STAIN = { gneg: '#fff', gpos25: '#c6bad8', gpos50: '#9583b0', gpos75: '#634f84', gpos100: '#35224f' };
function drawMap() {
  const box = $('.map'), W = box.clientWidth; if (!W || !id) return;
  const r = region(id), bands = data.bands['chr' + r.chr], L = bands[bands.length - 1][2], X = p => p / L * W, H = 24, y0 = 26;
  box.replaceChildren();
  const clip = el('clipPath', { id: 'chrom' });
  const cen = bands.filter(b => b[3] === 'acen'), mid = X(cen[0][2]);
  clip.append(el('rect', { x: 0, y: y0, width: mid, height: H, rx: 11 }), el('rect', { x: mid, y: y0, width: W - mid, height: H, rx: 11 }));
  const g = el('g', { 'clip-path': 'url(#chrom)' });
  for (const b of bands) g.append(el('rect', { x: X(b[1]), y: y0, width: X(b[2] - b[1]) + .4, height: H, fill: STAIN[b[3]] || '#dcd4e6' }));
  const arm = (x, width) => el('rect', { class: 'arm', x: x + 1, y: y0 + 1, width: width - 2, height: H - 2, rx: 10 }); // le contour, qui détache le chromosome du fond
  const x1 = X(r.start), x2 = Math.max(X(r.end), x1 + 4), Y = 128;
  box.append(clip, el('text', { x: 0, y: 14 }, `${t().chr} ${r.chr}`), g, arm(0, mid), arm(mid, W - mid),
    el('polygon', { points: `${x1},${y0 + H} ${x2},${y0 + H} ${W},${Y - 22} 0,${Y - 22}`, fill: 'var(--orange)', opacity: .13 }),
    el('rect', { x: x1, y: y0 - 5, width: x2 - x1, height: H + 10, fill: 'var(--orange)' }),
    el('line', { x1: 0, x2: W, y1: Y - 22, y2: Y - 22, stroke: 'var(--orange)', 'stroke-width': 2 }));
  // les gènes qui se chevauchent passent à la ligne suivante
  const G = p => (Math.min(Math.max(p, r.start), r.end) - r.start) / (r.end - r.start) * W, rows = [];
  for (const q of r.genes) {
    const w = Math.max(3, G(q.b) - G(q.a)), x = Math.min(G(q.a), W - w); let k = rows.findIndex(e => e < x - 1); if (k < 0) k = rows.length; rows[k] = x + w;
    const e = el('g', { class: 'gene', 'data-g': q.s, on: { click: () => pickGene(q.s), pointerenter: ev => { if (ev.pointerType === 'mouse' && !pinned) pickGene(q.s, true); } } },
      el('title', {}, q.s), el('rect', { x: x - 4, y: Y - 12 + k * 17, width: w + 8, height: 17, style: 'opacity:0' }), el('rect', { x, y: Y - 9 + k * 17, width: w, height: 11 }));
    box.append(e);
  }
  const h = Y + rows.length * 17 + 10;
  const mb = p => (p / 1e6).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' Mb';
  box.append(el('text', { x: 0, y: h }, mb(r.start)), el('text', { x: W, y: h, 'text-anchor': 'end' }, mb(r.end)));
  box.setAttribute('viewBox', `0 0 ${W} ${h + 4}`);
  markGene();
}
function pickGene(s, hover) { gene = pinned && gene === s ? null : s; pinned = !hover && !!gene; markGene(); }
function markGene() {
  $$('.map .gene').forEach(e => e.classList.toggle('on', e.dataset.g === gene));
  $$('.names button').forEach(e => e.setAttribute('aria-pressed', e.dataset.g === gene));
  const c = $('.card'), q = region(id).genes.find(x => x.s === gene); c.classList.toggle('on', !!q);
  if (!q) { c.replaceChildren(el('p', {}, t().tap)); return; }
  const p = el('p', {}, el('em', { translate: 'no' }, q.s), ', ', el('span', { lang: 'en', translate: 'no' }, q.n), '. ', el('a', { href: data.links.gene + q.id }, t().ncbi));
  c.replaceChildren(p);
}

/* ---------- les articles ---------- */
function row(p) {
  const l = p.links[id], others = Object.keys(p.links).filter(k => k !== id);
  const src = el('p', { class: 'src' }, `${p.journal}, ${p.year} · ${t().topics[p.topic]}`);
  if (others.length) { src.append(` · ${t().also} `); others.forEach((k, i) => src.append(el('span', { style: 'white-space:nowrap' }, el('button', { type: 'button', on: { click: () => { choose(k, true); $('.region h2').focus({ preventScroll: true }); } } }, label(k)), i < others.length - 1 ? ',' : ''), ' ')); }
  return el('li', {}, el('a', { class: 't', href: data.links.doi + p.doi, lang: 'en', translate: 'no' }, p.title), src,
    el('details', {}, el('summary', {}, t().why), el('blockquote', {}, el('span', { lang: 'en', translate: 'no' }, `“${l.quote}”`), ' ', el('a', { href: `${data.links.pubmed}${p.pmid}/` }, `PMID ${p.pmid}`), `, ${t()[l.where]}`)));
}
function drawPapers() {
  const all = papersOf(id), topics = [...new Set(all.map(p => p.topic))], shown = topic ? all.filter(p => p.topic === topic) : all, box = $('.papers-box');
  box.replaceChildren(el('h3', {}, t().papers));
  if (all.length > 9) box.append(el('div', { class: 'topics', role: 'group' }, ...[null, ...topics].map(k => el('button', { type: 'button', 'aria-pressed': k === topic, on: { click: () => { topic = k; drawPapers(); $('.topics [aria-pressed=true]').focus({ preventScroll: true }); } } }, k ? t().topics[k] : t().all))));
  for (const [f, title] of [[true, t().about], [false, t().compare]]) {
    const L = shown.filter(p => p.links[id].focus === f); if (!L.length) continue;
    const cut = open || topic || L.length < 7 ? L.length : 5;
    box.append(el('p', { class: 'sub' }, title), el('ul', { class: 'list' }, ...L.slice(0, cut).map(row)));
    if (cut < L.length) box.append(el('p', {}, el('button', { type: 'button', class: 'cta plain', on: { click: () => { open = true; const y = scrollY; drawPapers(); scrollTo(0, y); $$('.list li')[cut].querySelector('a').focus({ preventScroll: true }); } } }, t().more(L.length - cut))));
    else box.append(el('div', { style: 'height:22px' }));
  }
}

// sans région dans l'adresse : la liste des régions, rien de choisi
function drawStart() {
  $('.start').replaceChildren(...CHOICES.map(k => el('button', { type: 'button', on: { click: () => { choose(k, true); $('.region h2').focus({ preventScroll: true }); } } },
    el('b', { translate: 'no' }, k), `${t().genesN(region(k).genes.length)}, ${t().papersN(papersOf(k).length)}`)));
  $('.start').hidden = false;
}
function drawRegion() {
  $('.start').hidden = true; $('.region').hidden = false;
  $$('.lang a').forEach(a => { a.hash = slug(id); });      // l'autre langue s'ouvre sur la même région
  const r = region(id), size = r.end - r.start, k = base(id);
  $('.region h2').textContent = k;
  $('.region .sub').textContent = t().sub[id];
  const pair = $('.pair'); pair.hidden = k !== '16p11.2';
  pair.replaceChildren(...(pair.hidden ? [] : [['16p11.2', t().prox], ['16p11.2-distal', t().dist]].map(([q, n]) => el('button', { type: 'button', 'aria-pressed': q === id, on: { click: () => { choose(q); $('.pair [aria-pressed=true]').focus({ preventScroll: true }); } } }, n))));
  const num = size > 1e6 ? `${(+(size / 1e6).toPrecision(2)).toLocaleString(lang)} ${t().million}` : (+size.toPrecision(2)).toLocaleString(lang);
  $('.size').textContent = `${t().genesN(r.genes.length)}, ${t().letters(num)}`;
  const f = x => x.toLocaleString('en');
  $('.place-line').replaceChildren(`${t().source}${lang === 'fr' ? ' :' : ':'} chr${r.chr}:${f(r.start)}-${f(r.end)} (GRCh38/hg38), `, el('a', { href: `${data.links.dbvar}${r.dbvar}/` }, `ClinGen, dbVar ${r.dbvar}`), id === '22q11.2' ? t().recalc : '');
  $('.names').replaceChildren(...r.genes.map(q => el('button', { type: 'button', 'data-g': q.s, translate: 'no', on: { click: () => pickGene(q.s) } }, q.s)));
  $$('.mark-region').forEach(m => { const on = m.dataset.id === k; m.classList.toggle('on', on); m.setAttribute('aria-pressed', on); });
  $('.ring .mid').textContent = k; $('.ring .mid2').textContent = t().papersN(papersOf(id).length);
  drawMap(); drawPapers();
}
function choose(k, go) {
  if (k !== id) { id = k; topic = null; open = pinned = false; gene = null; history.replaceState(null, '', '#' + slug(k)); drawRegion(); }
  if (go) { const top = $('.region').getBoundingClientRect().top; if (innerWidth <= 900 || top < 0) $('.region').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
}
const fromHash = () => { const r = data.regions.find(x => '#' + slug(x.id) === location.hash); return r && r.id; };

fetch(new URL('../data/cnv.json', import.meta.url)).then(r => r.json()).then(d => {
  data = d; id = fromHash() || null;
  addEventListener('hashchange', () => { const k = fromHash(); if (k) choose(k); });
  drawRing(); if (id) drawRegion(); else drawStart();
  new ResizeObserver(drawMap).observe($('.region'));
}).catch(e => { console.error(e); $('.start').textContent = t().failed; $('.start').hidden = false; });
