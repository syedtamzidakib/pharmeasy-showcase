// Runs before the page is drawn, so the theme does not flash: the last choice, or the system setting.
(() => {
  let theme = null;
  try { theme = localStorage.getItem('pharmeasy-demo-theme'); } catch { /* private browsing */ }
  if (theme !== 'light' && theme !== 'dark') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
})();
