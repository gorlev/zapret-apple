// Turkish visitors start on the Turkish page, unless they have chosen a language here before.
(() => {
  let saved;
  try { saved = localStorage.getItem('lang'); } catch {}
  const here = document.documentElement.lang;
  if (!saved && here === 'en' && /^tr\b/i.test(navigator.language)) location.replace('tr/' + location.hash);
  document.documentElement.classList.add('js');
})();
