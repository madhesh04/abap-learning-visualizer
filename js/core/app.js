/* Start-up: theme, text size, student number, then the first page. */
(() => {
  const { $ } = AV;
  const root = document.documentElement;
  const applyTheme = () => {
    const th = AV.store.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.theme = th;
    const b = $('#theme'); b.innerHTML = AV.icon(th === 'dark' ? 'sun' : 'moon');
    b.setAttribute('aria-label', th === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label');
  };
  const SIZES = [100, 112, 125, 140];
  const applySize = () => { const s = AV.store.get('textSize'); root.style.fontSize = s + '%'; $('#size').title = `Text size ${s}%. Click for larger text (projector)`; $('#size').setAttribute('aria-label', $('#size').title); };
  $('#theme').addEventListener('click', () => { AV.store.set('theme', root.dataset.theme === 'dark' ? 'light' : 'dark'); applyTheme(); AV.announce(root.dataset.theme + ' mode'); });
  $('#size').addEventListener('click', () => { AV.store.set('textSize', SIZES[(SIZES.indexOf(AV.store.get('textSize')) + 1) % SIZES.length]); applySize(); AV.announce('Text size ' + AV.store.get('textSize') + ' percent'); });
  const num = $('#num'); num.value = AV.store.get('suffix');
  num.addEventListener('change', () => {
    const v = num.value.trim();
    if (!/^[0-9A-Za-z]{1,3}$/.test(v)) { num.value = AV.store.get('suffix'); AV.announce('Use 1 to 3 letters or digits'); return; }
    AV.store.set('suffix', v.toUpperCase()); num.value = v.toUpperCase(); AV.render({ keep: true }); AV.announce('All object names now end in ' + v.toUpperCase());
  });
  applyTheme(); applySize();
  AV.initNav(); AV.initSearch();
  AV.render();
})();
