// Visitors start in their own language, unless they have chosen one here before.
(() => {
  document.documentElement.classList.add('js');
  let saved;
  try { saved = localStorage.getItem('lang'); } catch {}
  if (saved || document.documentElement.lang !== 'en') return;
  const langs = document.currentScript.dataset.langs.split(' ');
  for (const wanted of navigator.languages) {
    const lang = langs.find(l => l.split('-')[0] === wanted.toLowerCase().split('-')[0]);
    if (lang === 'en') return;
    if (lang) return location.replace(lang + '/' + location.hash);
  }
})();
