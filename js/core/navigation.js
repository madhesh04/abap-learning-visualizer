/* Sidebar, hash router, breadcrumb, quick navigation. */
(() => {
  const { $, $$, esc, icon } = AV;
  AV.nav = [
    { title: 'Start', items: [['Dashboard', 'dashboard', 'home'], ['Learning Roadmap', 'roadmap', 'map']] },
    { title: 'Dictionary and data', items: [['ABAP Dictionary', 'learn/ddic', 'dictionary'], ['Annotations Explorer', 'annotations', 'at'], ['Data Types Explorer', 'types', 'types'], ['Database Tables', 'learn/tables', 'table'], ['Internal Tables', 'learn/itabs', 'layers'], ['ABAP Classes', 'learn/classes', 'code']] },
    { title: 'Core Data Services', items: [['CDS Fundamentals', 'learn/cds', 'view'], ['Advanced CDS', 'learn/advanced', 'advanced'], ['CDS Associations', 'learn/associations', 'link'], ['CDS Extensions', 'learn/extensions', 'extend']] },
    { title: 'SAP HANA modeling', items: [['Calculation views', 'learn/calc', 'layers'], ['View types', 'learn/calc/intro', 'view'], ['Projection and join nodes', 'learn/calc/nodes', 'link'], ['Union, intersect, minus', 'learn/calc/sets', 'table'], ['Columns and filters', 'learn/calc/columns', 'advanced'], ['10 MCQs', 'learn/calc/check', 'quiz']] },
    { title: 'Day 4', items: [['SELECT and joins', 'learn/day4/joins', 'link'], ['Analytical CDS', 'learn/day4/analytical', 'chart'], ['Coding challenge', 'learn/day4/challenge', 'code'], ['Timed exam practice', 'learn/day4/exam', 'timer'], ['University theory', 'learn/day4/theory', 'book'], ['Knowledge check', 'learn/day4/check', 'quiz']] },
    { title: 'Day 5', items: [['SELECT, step by step', 'learn/day5/select', 'table'], ['SQLScript basics', 'learn/day5/sqlscript', 'code'], ['Functions and procedures', 'learn/day5/procedures', 'layers'], ['AMDP basics', 'learn/day5/amdp', 'advanced'], ['Table functions', 'learn/day5/tablefunction', 'view'], ['Code alone', 'learn/day5/challenge', 'lab'], ['Timed exam practice', 'learn/day5/exam', 'timer'], ['University theory', 'learn/day5/theory', 'book'], ['10 MCQs', 'learn/day5/check', 'quiz']] },
    { title: 'Day 6', items: [['Methods and exceptions', 'learn/day6/methods', 'code'], ['AMDP parameters', 'learn/day6/parameters', 'advanced'], ['AMDP error handling', 'learn/day6/errors', 'warn'], ['AMDP in ABAP and CDS', 'learn/day6/consume', 'view'], ['Hierarchy query', 'learn/day6/hierarchy', 'map'], ['Code alone', 'learn/day6/challenge', 'lab'], ['Timed exam practice', 'learn/day6/exam', 'timer'], ['University theory', 'learn/day6/theory', 'book'], ['10 MCQs', 'learn/day6/check', 'quiz']] },
    { title: 'Practice', items: [['Practical Lab', 'lab', 'lab'], ['Code Reference', 'reference', 'book'], ['Quiz & Assessment', 'quiz', 'quiz']] }
  ];
  AV.renderNav = () => {
    $('#nav').innerHTML = AV.nav.map(g => `<div class="navg"><p>${esc(g.title)}</p><ul>${g.items.map(([l, r, i]) =>
      `<li><a href="#/${r}" data-route="${r}">${icon(i)}<span>${esc(l)}</span><i class="pc" data-pc="${r}"></i></a></li>`).join('')}</ul></div>`).join('');
    AV.renderNavProgress();
  };
  AV.moduleProgress = id => {
    const m = AV.modules.find(x => x.id === id); if (!m) return null;
    const done = m.topics.filter(t => AV.store.get('done')[t.key]).length;
    return { done, total: m.topics.length };
  };
  AV.overall = () => {
    let done = 0, total = 0;
    AV.modules.forEach(m => { const p = AV.moduleProgress(m.id); done += p.done; total += p.total; });
    const steps = AV.labSteps ? AV.labSteps.length : 0;
    total += steps; done += (AV.labSteps || []).filter(s => AV.store.get('steps')[s.id]).length;
    return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
  };
  AV.renderNavProgress = () => {
    $$('[data-pc]').forEach(el => {
      const id = el.dataset.pc.replace('learn/', '');
      const p = el.dataset.pc === 'lab' && AV.labSteps ? { done: AV.labSteps.filter(s => AV.store.get('steps')[s.id]).length, total: AV.labSteps.length } : AV.topics[id] ? { done: AV.store.get('done')[id] ? 1 : 0, total: 1, one: true } : AV.moduleProgress(id);
      el.textContent = p && p.done ? (p.one ? 'done' : `${p.done}/${p.total}`) : ''; el.classList.toggle('full', !!p && p.done === p.total);
      if (p && p.done && !p.one) el.setAttribute('aria-label', `${p.done} of ${p.total} done`);
    });
    const o = AV.overall(), m = $('#progress');
    m.querySelector('b').textContent = o.pct + '%'; m.querySelector('i').style.width = o.pct + '%';
    m.setAttribute('aria-label', `Learning progress: ${o.done} of ${o.total} done. Open the roadmap.`);
  };

  /* ---------- router ---------- */
  AV.parse = hash => {
    const [path, q] = (hash.replace(/^#\/?/, '') || 'dashboard').split('?');
    return { parts: path.split('/').map(decodeURIComponent), q: new URLSearchParams(q || '') };
  };
  let cleanup = null, lastPath = null;
  AV.onLeave = fn => { cleanup = fn; };           // pages register timers etc. to stop
  AV.render = (opts = {}) => {
    const r = AV.parse(location.hash), page = AV.pages[r.parts[0]] || AV.pages.notfound;
    const path = r.parts.join('/');
    if (cleanup) { cleanup(); cleanup = null; }
    const main = $('#view'), out = page(r);
    if (out.redirect) { location.replace('#/' + out.redirect); return; }
    main.innerHTML = (out.crumbs ? crumbs(out.crumbs) : '') + out.html;
    document.title = (out.title ? AV.plain(out.title) + ' | ' : '') + 'ABAP Learning Visualizer';
    AV.mountViz(main);
    if (out.mount) out.mount(main);
    const base = r.parts[0] === 'learn' ? 'learn/' + r.parts[1] : r.parts[0];
    $$('#nav a').forEach(a => { const on = a.dataset.route === base || a.dataset.route === path; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    AV.renderNavProgress(); closeSide();
    if (opts.keep) return;
    const s = r.q.get('s') && document.getElementById('s-' + r.q.get('s'));
    if (s) { const f = s.closest('details'); if (f) f.open = true; s.scrollIntoView(); s.focus({ preventScroll: true }); }
    else if (path !== lastPath) { scrollTo(0, 0); if (lastPath !== null) { const h = $('h1', main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } }
    lastPath = path;
    if (r.parts[0] !== 'dashboard') AV.store.set('last', { hash: location.hash, title: AV.plain(out.title || '') });
  };
  const crumbs = c => `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="#/dashboard">Home</a></li>${c.map(([l, h], i) => `<li>${icon('chevron')}${h && i < c.length - 1 ? `<a href="#/${h}">${AV.t(l)}</a>` : `<span aria-current="page">${AV.t(l)}</span>`}</li>`).join('')}</ol></nav>`;

  /* ---------- side panel on small screens ---------- */
  const closeSide = () => { document.body.classList.remove('side-open'); $('#menu').setAttribute('aria-expanded', 'false'); };
  AV.initNav = () => {
    AV.renderNav();
    $('#menu').addEventListener('click', () => { const o = document.body.classList.toggle('side-open'); $('#menu').setAttribute('aria-expanded', o); if (o) $('#nav a').focus(); });
    $('#scrim').addEventListener('click', closeSide);
    addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.body.classList.contains('side-open')) { closeSide(); $('#menu').focus(); } } });
    addEventListener('hashchange', () => AV.render());
    /* quick navigation: every topic, grouped by module */
    const qn = $('#quick');
    qn.innerHTML = '<option value="">Jump to a topic</option>' + AV.modules.map(m => `<optgroup label="${esc(m.title)}">${m.topics.map(t => `<option value="learn/${t.key}">${esc(AV.plain(t.title))}</option>`).join('')}</optgroup>`).join('');
    qn.addEventListener('change', () => { if (qn.value) location.hash = '#/' + qn.value; qn.value = ''; });
  };
})();
