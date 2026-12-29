/* menu.js — sur téléphone, les six entrées du menu s'ouvrent sous un bouton. Sans JavaScript, le menu reste une ligne à faire glisser.
   Le lien de langue mène à la même page, à la même section, et l'accueil retient le choix. */
const button = document.querySelector('.menu'), nav = document.querySelector('#nav');
const set = open => { button.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); };
const isOpen = () => nav.classList.contains('open');
button.hidden = false;
button.addEventListener('click', () => set(!isOpen()));
document.addEventListener('click', e => { if (isOpen() && !button.contains(e.target)) set(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { set(false); button.focus(); } });

const lang = document.querySelector('.lang a');
lang.addEventListener('click', () => {
  try { localStorage.lang = lang.hreflang; } catch { /* navigation privée : le choix n'est pas retenu */ }
  const seen = [...document.querySelectorAll('section[id]')].filter(s => s.getBoundingClientRect().top < innerHeight / 2).pop();
  lang.hash = !seen ? location.hash : seen.id !== 'top' ? seen.id : '';   // page sans section : l'ancre ouverte est gardée
});

import('./visits.js').catch(() => {});   // mesure des visites, à part : si un bloqueur de publicité la refuse, le menu marche quand même
