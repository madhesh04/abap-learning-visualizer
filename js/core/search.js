/* Global search. Builds one index from lessons, annotations, data types, code, errors and lab steps. */
(() => {
  const { $, $$, esc } = AV;
  const CATS = ['All', 'Concepts', 'Annotations', 'Data types', 'Keywords', 'Code', 'Errors', 'Practical'];
  const LEVELS = ['Any level', 'Beginner', 'Intermediate', 'Advanced'];
  const norm = l => l === 'Fundamental' ? 'Beginner' : l;
  let index = null, cat = 'All', level = 'Any level', sel = 0;
  const flat = blocks => (blocks || []).map(b => [b.text, b.title, (b.items || []).join(' '), (b.rows || []).flat().join(' '), b.blocks ? flat(b.blocks) : ''].filter(Boolean).join(' ')).join(' ');
  AV.buildIndex = () => {
    const out = [], add = (cat, title, sub, hash, level, text) => out.push({ cat, title: AV.plain(title), sub: AV.plain(sub), hash, level: norm(level || 'Fundamental'), text: AV.plain(text || '') });
    AV.modules.forEach(m => m.topics.forEach(t => {
      const cat = m.id === 'day4' ? 'Concepts' : 'Concepts';
      add(cat, t.title, m.title, `learn/${t.key}`, t.level, [t.lead, t.kw, (t.goals || []).join(' '), flat(t.blocks)].join(' '));
      t.blocks.filter(b => b.k === 'h').forEach(b => add(cat, b.text, `${m.title}: ${AV.plain(t.title)}`, `learn/${t.key}?s=${b.id}`, t.level, ''));
    }));
    AV.annotations.forEach(a => add('Annotations', a.name, a.purpose, `annotations/${a.id}`, a.level, a.values ? a.values.map(v => v[0]).join(' ') : ''));
    AV.types.forEach(a => add('Data types', a.name, a.purpose, `types/${a.id}`, 'Fundamental', [a.cat, a.usage, a.abap].join(' ')));
    (AV.keywords || []).forEach(k => add('Keywords', k[0], k[1], k[2], k[3], k[4] || ''));
    Object.values(AV.code).filter(c => !c.hidden).forEach(c => add('Code', c.title, c.object || '', `reference/${c.id}`, c.level, c.text));
    AV.errors.forEach(e => add('Errors', e.title, e.cause, `lab/errors?s=${e.id}`, e.level, e.fix));
    (AV.labSteps || []).forEach((s, i) => add('Practical', `Step ${i + 1}: ${s.title}`, 'Book Shop project', `lab/${s.id}`, s.level, flat(s.blocks)));
    return out;
  };
  AV.find = (q, c = cat, l = level) => {
    index = index || AV.buildIndex();
    const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
    return index.map(e => {
      if (c !== 'All' && e.cat !== c) return null; if (l !== 'Any level' && e.level !== l) return null;
      const T = e.title.toLowerCase(), S = e.sub.toLowerCase(), X = e.text.toLowerCase(); let score = 0;
      for (const w of words) {
        const ti = T.indexOf(w);
        if (ti === 0) score += 60; else if (ti > 0) score += /[\s.@_#:]/.test(T[ti - 1]) ? 45 : 25; else if (S.includes(w)) score += 12; else if (X.includes(w)) score += 5; else return null;
      }
      if (T === q.toLowerCase()) score += 60;
      return { e, score: score - T.length / 20 };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 40).map(x => x.e);
  };
  AV.resetIndex = () => { index = null; };
  const mark = (s, q) => { const w = q.split(/\s+/).filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return w.length ? s.split(new RegExp(`(${w.join('|')})`, 'gi')).map((p, i) => i % 2 ? `<mark>${esc(p)}</mark>` : esc(p)).join('') : esc(s); };
  AV.initSearch = () => {
    const d = $('#search');
    d.innerHTML = `<div class="sbox">${AV.icon('search')}<input id="sq" type="search" placeholder="Try: deliveryClass, NUMC, APPEND, association" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="sr" autocomplete="off"><button class="icb" id="sx" aria-label="Close search">${AV.icon('close')}</button></div>
      <div class="sfilters"><label class="field"><span>Category</span><select class="input" id="sc">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label><label class="field"><span>Difficulty</span><select class="input" id="sl">${LEVELS.map(c => `<option>${c}</option>`).join('')}</select></label></div>
      <ul class="sres" id="sr" role="listbox" aria-label="Results"></ul>`;
    const q = $('#sq'), list = $('#sr');
    const show = () => {
      const res = AV.find(q.value.trim()); sel = 0;
      list.innerHTML = res.length ? res.map((e, i) => `<li role="none"><a role="option" id="sr${i}" tabindex="-1" href="#/${e.hash}" aria-selected="${i === 0}"><span class="rt"><b>${mark(e.title, q.value)}</b><span class="tag">${e.cat}</span></span><small>${mark(e.sub.slice(0, 130), q.value)}</small></a></li>`).join('')
        : `<li class="snone">${q.value.trim() ? 'No match. Check the spelling, or set the filters back to All.' : 'Search annotations, data types, CDS keywords, code, concepts and error messages.'}</li>`;
      q.setAttribute('aria-activedescendant', res.length ? 'sr0' : ''); if (q.value.trim()) AV.announce(res.length + ' results');
    };
    const open = () => { if (d.open) return; index = null; d.showModal(); q.select(); show(); };
    q.addEventListener('input', show);
    $('#sc').addEventListener('change', e => { cat = e.target.value; show(); }); $('#sl').addEventListener('change', e => { level = e.target.value; show(); });
    q.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); d.close(); return; }   // a search field would only clear its text
      const items = $$('a', list);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!items.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((a, i) => a.setAttribute('aria-selected', i === sel)); items[sel].scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', 'sr' + sel); }
      if (e.key === 'Enter' && items[sel]) { e.preventDefault(); location.hash = items[sel].getAttribute('href'); d.close(); }
    });
    list.addEventListener('click', e => { if (e.target.closest('a')) d.close(); });
    $('#sx').addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); });
    $('#open-search').addEventListener('click', open);
    addEventListener('keydown', e => { const typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || '')); if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); open(); } });
  };
})();
