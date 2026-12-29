/* visits.js — compte les visites avec GoatCounter, sans cookie. Rien ne part hors du vrai domaine, ni si COUNTER est vide :
   l'aperçu et localhost ne comptent pas. goatcounter.js est le script officiel, version 5, sans modification. */
const COUNTER = 'https://visitlabweb.goatcounter.com/count';   // l'adresse du compte

if (COUNTER && location.hostname === 'www.jacquemont-lab.org') {
  window.goatcounter = { endpoint: COUNTER, path: location.pathname.replace(/index\.html$/, '') };   // « / » et « /index.html » : une seule page
  import('./goatcounter.js').catch(() => {});
}
