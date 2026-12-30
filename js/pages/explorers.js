/* Annotations Explorer (#/annotations/<id>) and Data Types Explorer (#/types/<id>).
   Same shape: filterable list on one side, detail or start page on the other. */
(() => {
  const { $, $$, t, esc, icon } = AV;
  const S = { annotations: { q: '', f1: 'All', f2: 'All', top: 0 }, types: { q: '', f1: 'All', f2: 'All', top: 0 } };
  const raw = (id, text, lang, title) => { if (!AV.code[id]) AV.registerCode(id, { title, lang, hidden: true, frag: true, segs: [[text, '']] }); return AV.codeBlock(id); };
  const facts = rows => `<dl class="facts">${rows.filter(r => r[1]).map(r => `<div><dt>${r[0]}</dt><dd>${r[2] ? r[1] : t(r[1])}</dd></div>`).join('')}</dl>`;

  /* cfg: route, items, tag(item), text(item), filters [[label, options, test]], start(), detail(item), noun */
  const explorer = (r, cfg) => {
    const st = S[cfg.route], id = r.parts[1], cur = id && cfg.items.find(x => x.id === id);
    if (id && !cur) return AV.pages.notfound(r);
    const opt = (o, v) => o.map(x => { const [val, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
    return {
      title: cur ? cur.name : cfg.title, crumbs: cur ? [[cfg.title, cfg.route], [cur.name]] : [[cfg.title]],
      html: `<div class="explorer${cur ? ' has-cur' : ''}">
        <div class="xlist"><label class="field"><span>Search ${cfg.noun}</span><input class="input" type="search" data-x="q" value="${esc(st.q)}" placeholder="${esc(cfg.placeholder)}" autocomplete="off"></label>
          <div class="xf">${cfg.filters.map((f, i) => `<label class="field"><span>${f[0]}</span><select class="input" data-x="f${i + 1}">${opt([['All', 'All'], ...f[1]], st['f' + (i + 1)])}</select></label>`).join('')}</div>
          <p class="muted" data-x="n" aria-live="polite"></p><ul class="xitems" data-x="list"></ul></div>
        <article class="topic xdetail">${cur ? `<a class="btn sm xback" href="#/${cfg.route}">${icon('chevron')}All ${cfg.noun}</a>` + cfg.detail(cur) : cfg.start()}</article></div>`,
      mount(root) {
        const list = $('[data-x="list"]', root);
        const draw = () => {
          const w = st.q.toLowerCase().split(/\s+/).filter(Boolean);
          const hit = cfg.items.filter(x => w.every(y => cfg.text(x).toLowerCase().includes(y)) && cfg.filters.every((f, i) => st['f' + (i + 1)] === 'All' || f[2](x, st['f' + (i + 1)])));
          $('[data-x="n"]', root).textContent = `${hit.length} of ${cfg.items.length} ${cfg.noun}`;
          list.innerHTML = hit.map(x => `<li><a href="#/${cfg.route}/${x.id}"${x === cur ? ' aria-current="page"' : ''}><b>${esc(x.name).replace(/\./g, '.<wbr>')}</b><small>${esc(cfg.tag(x))}</small></a></li>`).join('')
            || `<li class="muted">Nothing matches. <button type="button" class="btn sm" data-x="clear">Clear search and filters</button></li>`;
        };
        draw(); list.scrollTop = st.top; list.addEventListener('scroll', () => { st.top = list.scrollTop; }, { passive: true });
        const c = $('[aria-current]', list); if (c && (c.offsetTop < list.scrollTop || c.offsetTop > list.scrollTop + list.clientHeight - 40)) list.scrollTop = c.offsetTop - 60;
        $('[data-x="q"]', root).addEventListener('input', e => { st.q = e.target.value; draw(); });
        cfg.filters.forEach((f, i) => $(`[data-x="f${i + 1}"]`, root).addEventListener('change', e => { st['f' + (i + 1)] = e.target.value; draw(); }));
        list.addEventListener('click', e => { if (!e.target.closest('[data-x="clear"]')) return; Object.assign(st, { q: '', f1: 'All', f2: 'All' }); $('[data-x="q"]', root).value = ''; cfg.filters.forEach((f, i) => { $(`[data-x="f${i + 1}"]`, root).value = 'All'; }); draw(); $('[data-x="q"]', root).focus(); });
        if (!cur && cfg.mount) cfg.mount(root);
      }
    };
  };

  const ctxTags = a => a.ctx.map(c => `<span class="tag ctx ${AV.annoCtx[c][1]}">${AV.annoCtx[c][0]}</span>`).join('');
  AV.pages.annotations = r => explorer(r, {
    route: 'annotations', title: 'Annotations Explorer', noun: 'annotations', placeholder: 'delivery, UI, currency', items: AV.annotations,
    tag: a => a.cat, text: a => [a.name, a.cat, a.purpose, a.used, (a.values || []).flat().join(' ')].join(' '),
    filters: [['Category', AV.annoCats.map(c => [c, c]), (a, v) => a.cat === v], ['Written in', Object.entries(AV.annoCtx).map(([k, v]) => [k, v[0]]), (a, v) => a.ctx.includes(v)]],
    start: () => `<header class="th"><h1>Annotations Explorer</h1><p class="lead">An annotation starts with @ and adds information to a table, a CDS view or a single field. It is not a comment: the system and other tools read it.</p></header>
      <h2>Three places for annotations</h2>
      <div class="ctxs">${[['table', 'tab', 'Table annotations', 'Written in front of `define table` or a table field. They control storage, transport and maintenance.', "@AbapCatalog.deliveryClass : #A\ndefine table zd3_cust_00 { ... }", 'ddl'],
      ['cds', 'cdsc', 'CDS annotations', 'Written in front of a CDS view or one of its elements. They control access and describe meaning, such as which currency an amount has.', "@AccessControl.authorizationCheck: #CHECK\ndefine view entity ZD3_I_CUSTOMER_00 ...", 'cds'],
      ['mde', 'dic', 'Annotations in a metadata extension', 'Written in a separate object, so the view stays readable. Mostly UI settings.', "@Metadata.layer: #CORE\nannotate entity ZD3_I_ORDER_00 with\n{\n  @UI.lineItem: [{ position: 10 }]\n  OrderId;\n}", 'mde']]
      .map(x => `<section class="panel ctxp ${x[1]}"><div><h3>${x[2]}</h3><p>${t(x[3])}</p><button type="button" class="btn sm" data-ctx="${x[0]}">Show only these</button></div><pre class="mini" tabindex="0">${AV.highlightLines(AV.suffix(x[4]), 'cds').join('\n')}</pre></section>`).join('')}</div>
      <h2>How to read one</h2>${AV.grid(['Part', 'Example', 'Meaning'], [['Sign', '`@`', 'Starts an annotation'], ['Name', '`AbapCatalog.deliveryClass`', 'Names are fixed by SAP. You cannot invent your own for these tools'], ['Enumeration value', '`#A`', 'A `#` in front means: one value out of a fixed list'], ['Text value', "`'Book Shop customers'`", 'Text stands in single quotes'], ['Boolean value', '`true`', 'Written without quotes or `#`'], ['List value', '`[ ... ]`', 'Square brackets when several entries are possible']])}
      <aside class="note info">${icon('info')}<div><p class="nt">A small difference in spelling</p><p>${t('Table definitions are usually written with blanks around the colon (`@X : #Y`), CDS views without the first blank (`@X: #Y`). Both work.')}</p></div></aside>
      <div class="sources"><h2>SAP documentation</h2><ul>${['abapanno', 'veanno', 'elanno', 'fwanno', 'tabprops'].map(AV.sourceLink).join('')}</ul></div>`,
    mount: root => $$('[data-ctx]', root).forEach(b => b.addEventListener('click', () => { const s = $('[data-x="f2"]', root); s.value = b.dataset.ctx; s.dispatchEvent(new Event('change')); $('.xitems a', root).focus(); AV.announce('List filtered'); })),
    detail: a => `<header class="th"><h1 class="mono">${esc(a.name)}</h1><div class="tags">${AV.levelTag(a.level)}<span class="tag">${a.cat}</span>${ctxTags(a)}</div><p class="lead">${t(a.purpose)}</p></header>
      <h2>Syntax</h2>${raw(`anno-${a.id}`, a.syntax, a.ctx[0] === 'table' ? 'ddl' : a.ctx[0] === 'mde' ? 'mde' : 'cds', a.name)}
      <h2>Values</h2>${AV.grid(['Value', 'Meaning'], a.values.map(v => ['`' + v[0] + '`', v[1]]))}
      <h2>Where it is used</h2><p>${t(a.used)}</p>${a.note ? `<aside class="note info">${icon('info')}<div><p>${t(a.note)}</p></div></aside>` : ''}
      <h2>Example</h2>${a.example.ddl ? raw(`anno-${a.id}-ddl`, a.example.ddl, 'ddl', a.name + ' in a table') : ''}${a.example.cds ? raw(`anno-${a.id}-cds`, a.example.cds, a.ctx[0] === 'mde' ? 'mde' : 'cds', a.name + ' in CDS') : ''}
      <h2>Common mistakes</h2>${AV.blocks([AV.B.list(a.mistakes)])}
      <div class="sources"><h2>SAP documentation</h2><ul>${a.sources.map(AV.sourceLink).join('')}</ul></div>`
  });

  const T = id => AV.types.find(x => x.id === id);
  AV.pages.types = r => explorer(r, {
    route: 'types', title: 'Data Types Explorer', noun: 'data types', placeholder: 'date, text, price', items: AV.types,
    tag: a => a.purpose, text: a => [a.name, a.cat, a.purpose, a.usage, a.when, a.abap].join(' '),
    filters: [['Category', AV.typeCats, (a, v) => a.cat === v]],
    start: () => `<header class="th"><h1>Data Types Explorer</h1><p class="lead">The type of a field decides what fits into it and what you can do with it. Pick a type from the list, or start with the two tools below.</p></header>
      <section class="viz"><header><h3>Which type would you choose?</h3><p>Pick a Book Shop field, then pick a type for it.</p></header><div class="viz-body" data-chooser></div></section>
      <section class="viz"><header><h3>Compare two types</h3><p>These pairs are mixed up most often.</p></header><div class="viz-body">${AV.segmented('Pair of types', AV.typeCompare.map((c, i) => [String(i), c[0]]), '0', 'cmp')}<div data-cmp></div></div></section>
      <h2>All types by category</h2>${AV.grid(['Category', 'Types'], AV.typeCats.map(c => [c, AV.types.filter(x => x.cat === c).map(x => `[${x.name.replace('abap.', '').toUpperCase()}](#/types/${x.id})`).join(', ')]))}
      <aside class="note info">${icon('info')}<div><p class="nt">Built-in type or data element?</p><p>${t('`abap.char(40)` is a built-in type. If the field has a business meaning that several tables share, put the type into a [data element](#/learn/ddic/data-element) and use that instead.')}</p></div></aside>
      <div class="sources"><h2>SAP documentation</h2><ul>${['types', 'datetime', 'curr', 'quan', 'charlike'].map(AV.sourceLink).join('')}</ul></div>`,
    mount(root) {
      const cmp = i => { const c = AV.typeCompare[i], [a, b] = [T(c[1]), T(c[2])]; $('[data-cmp]', root).innerHTML = AV.grid(['', `[${a.name}](#/types/${a.id})`, `[${b.name}](#/types/${b.id})`], c[3]) + `<p class="rule-line"><strong>Quick rule:</strong> ${t(c[4])}</p>`; };
      AV.onSegmented(root, 'cmp', cmp); cmp(0);
      const box = $('[data-chooser]', root); let f = 0, pick = null;
      const other = { numc: ['int4', 'char', 'dec'], char: ['numc', 'string', 'raw'], int4: ['numc', 'fltp', 'char'], curr: ['fltp', 'int4', 'char'], dats: ['char', 'tims', 'int4'], cuky: ['unit', 'curr', 'numc'], sstring: ['numc', 'rawstring', 'int4'] };
      const draw = foc => {
        const c = AV.typeChooser[f], opts = [c[1], ...other[c[1]]].sort();
        box.innerHTML = `<div class="cols"><div class="pick" role="group" aria-label="Field">${AV.typeChooser.map((x, i) => `<button type="button" class="prow" data-f="${i}" aria-pressed="${i === f}">${x[0]}</button>`).join('')}</div>
          <div class="panel"><h4>${c[0]}</h4><div class="row" role="group" aria-label="Type">${opts.map(o => `<button type="button" class="btn${pick === o ? (o === c[1] ? ' done' : ' danger') : ''}" data-p="${o}" aria-pressed="${pick === o}">${o.toUpperCase()}</button>`).join('')}</div>
          <div aria-live="polite">${!pick ? '<p class="muted">Choose one of the four types.</p>' : pick === c[1] ? `<p><strong>Good choice.</strong> ${t(c[3])}</p><p>Write it as ${t('`' + c[2] + '`')}.</p><p class="muted">${t(c[4])}</p>` : `<p><strong>${pick.toUpperCase()} is not the best fit.</strong> ${t(T(pick).purpose)} ${t('Do not use it when: ' + T(pick).not.charAt(0).toLowerCase() + T(pick).not.slice(1))}</p><p class="muted">Try another one.</p>`}</div></div></div>`;
        $$('[data-f]', box).forEach(b => b.addEventListener('click', () => { f = +b.dataset.f; pick = null; draw(`[data-f="${f}"]`); }));
        $$('[data-p]', box).forEach(b => b.addEventListener('click', () => { pick = b.dataset.p; draw(`[data-p="${pick}"]`); }));
        if (foc) $(foc, box).focus();
      };
      draw();
    },
    detail: a => `<header class="th"><h1 class="mono">${esc(a.name)}</h1><div class="tags"><span class="tag">${a.cat}</span><span class="tag">ABAP type ${esc(a.abap)}</span></div><p class="lead">${t(a.purpose)}</p></header>
      <h2>Syntax</h2>${raw(`type-${a.id}`, a.syntax, 'ddl', a.name)}
      ${facts([['Length and limits', a.limits], ['Sample value', '`' + a.sample + '`'], ['Typical use', a.usage], ['Matching ABAP type', '`' + a.abap + '`']])}
      <div class="cols"><section class="panel yes"><h3>Use it when</h3><p>${t(a.when)}</p></section><section class="panel no"><h3>Do not use it when</h3><p>${t(a.not)}</p></section></div>
      ${a.note ? `<aside class="note info">${icon('info')}<div><p>${t(a.note)}</p></div></aside>` : ''}
      ${AV.typeCompare.filter(c => c[1] === a.id || c[2] === a.id).map(c => `<h2>${c[0]}</h2>${AV.grid(['', T(c[1]).name, T(c[2]).name], c[3])}<p class="rule-line"><strong>Quick rule:</strong> ${t(c[4])}</p>`).join('')}
      <div class="sources"><h2>SAP documentation</h2><ul>${[{ 'Date and time': 'datetime', 'Currency and quantity': 'curr', Character: 'charlike' }[a.cat], 'types'].filter(Boolean).map(AV.sourceLink).join('')}</ul></div>`
  });
})();
