/* Visualizers for the Dictionary and database table modules */
(() => {
  const { $, $$, t, esc, icon, grid, shop } = AV;
  const arr = l => `<span class="arr">${icon('chevron')}${l ? `<span>${l}</span>` : ''}</span>`;
  const node = (cls, small, name, text, id, on) => `<button type="button" class="node ${cls}" data-n="${id}" aria-pressed="${!!on}"><small>${small}</small><b>${esc(AV.suffix(name)).replace(/([_-])/g, '$1<wbr>')}</b>${text ? `<span>${t(text)}</span>` : ''}</button>`;
  AV.vizArrow = arr; AV.vizNode = node;
  /* Clickable chain of nodes with one detail panel. */
  AV.nodeChain = (root, nodes, opts = {}) => {
    let cur = opts.start || nodes[0].id;
    const draw = () => {
      const n = nodes.find(x => x.id === cur);
      root.innerHTML = `<div class="flow">${nodes.map((x, i) => (i ? arr(x.via || '') : '') + node(x.cls, x.small, x.name, x.text, x.id, x.id === cur)).join('')}</div><div class="panel" aria-live="polite"><h4>${t(n.title)}</h4>${n.body}</div>`;
      $$('[data-n]', root).forEach(b => b.addEventListener('click', () => { cur = b.dataset.n; draw(); $(`[data-n="${cur}"]`, root).focus(); }));
    };
    draw();
  };

  AV.viz.ddicStack = root => AV.nodeChain(root, [
    { id: 'def', cls: 'dic', small: 'ABAP Dictionary', name: 'ZD3_CUST_00', text: 'Table definition', title: 'The description, written in Eclipse', body: `<p>${t('You write `define table zd3_cust_00 { ... }`. This is metadata: field names, types, keys and annotations. It contains no customer.')}</p>` },
    { id: 'act', cls: 'dic', small: 'Ctrl+F3', name: 'Activate', text: 'Check and create', via: '', title: 'Activation', body: '<p>The system checks the definition, makes it the active version, and creates or adjusts the table in the database. Programs can only use active objects.</p>' },
    { id: 'db', cls: 'tab', small: 'SAP HANA', name: 'ZD3_CUST_00', text: 'Real table with rows', title: 'The rows, stored in SAP HANA', body: grid(['CLIENT', 'CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'], shop.customers.map(c => ['100', c.id, c.name, c.city]), { data: true }) },
    { id: 'use', cls: 'abapc', small: 'Users of the table', name: 'ABAP and CDS', text: 'Read and write', title: 'Everything else uses the description', body: `<p>${t('ABAP programs can declare `TYPE zd3_cust_00`, and CDS views can select from it. Both get field names and types from the Dictionary.')}</p>` }
  ]);

  AV.viz.domainLab = root => {
    const T = { NUMC: { max: 255, dec: false, d: 4, s: '7' }, CHAR: { max: 60, dec: false, d: 10, s: 'Vadodara' }, DEC: { max: 31, dec: true, d: 9, s: '299.5' }, INT4: { fixed: true, s: '42' }, DATS: { fixed: true, s: '20261230' } };
    let s = { type: 'NUMC', len: 4, dec: 2, val: '7' };
    const check = () => {
      const v = s.val.trim(), L = s.len;
      if (s.type === 'NUMC') { const d = v.replace(/\D/g, ''); if (d !== v) return [false, `ABAP drops everything that is not a digit when text is assigned to NUMC, so only “${d || 'nothing'}” is left.`, d.slice(-L).padStart(L, '0')]; if (d.length > L) return [false, `Too long. NUMC keeps the last ${L} digits, so the front of the number is lost.`, d.slice(-L)]; return [true, 'Digits only. Zeros are added in front until the length is reached.', d.padStart(L, '0')]; }
      if (s.type === 'CHAR') return v.length > L ? [false, `Too long. Only the first ${L} characters fit. The rest is cut off.`, v.slice(0, L)] : [true, 'Any characters are allowed. Unused places are blank.', v];
      if (s.type === 'DEC') { const n = Number(v); if (v === '' || Number.isNaN(n)) return [false, 'Not a number, so a conversion error occurs.', '(error)']; const r = n.toFixed(s.dec); if (r.replace(/[-.]/g, '').replace(/^0+(?=\d)/, '').length > L) return [false, `More than ${L} digits in total, so the value overflows.`, '(overflow)']; return [true, `Stored with exactly ${s.dec} decimal places.`, r]; }
      if (s.type === 'INT4') { const n = Number(v); if (v === '' || Number.isNaN(n)) return [false, 'Not a number, so a conversion error occurs.', '(error)']; if (Math.abs(n) > 2147483647) return [false, 'Larger than a 4-byte integer can hold.', '(overflow)']; const r = Math.sign(n) * Math.round(Math.abs(n)); return [true, r === n ? 'A whole number.' : 'ABAP rounds to a whole number.', String(r)]; }
      const ok = /^\d{8}$/.test(v) && (() => { const y = +v.slice(0, 4), m = +v.slice(4, 6), d = +v.slice(6), x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d; })();
      return ok ? [true, `Eight digits: year ${v.slice(0, 4)}, month ${v.slice(4, 6)}, day ${v.slice(6)}.`, v] : [false, 'Not a real calendar date. DATS is stored as text, so the database itself does not stop a wrong date.', v.slice(0, 8)];
    };
    root.innerHTML = `<div class="cols"><div class="panel dic"><h4>${esc(AV.suffix('ZD3_D_CUSTID_00'))}</h4>
      <label class="field"><span>Data type</span><select class="input" data-f="type">${Object.keys(T).map(k => `<option>${k}</option>`).join('')}</select></label>
      <div class="row"><label class="field"><span>Length</span><input class="input" type="number" min="1" data-f="len" style="width:6rem"></label><label class="field"><span>Decimals</span><input class="input" type="number" min="0" max="14" data-f="dec" style="width:6rem"></label></div>
      <label class="field"><span>Test value</span><input class="input" data-f="val"></label></div>
      <div class="panel" aria-live="polite" data-o></div></div>`;
    const f = k => $(`[data-f="${k}"]`, root);
    const draw = () => {
      const c = T[s.type]; f('len').disabled = !!c.fixed; f('dec').disabled = !c.dec; f('len').max = c.max || 99;
      const r = check(); $('[data-o]', root).innerHTML = `<h4>${r[0] ? 'Fits this domain' : 'Does not fit'}</h4><p>${esc(r[1])}</p><p>Result in the field</p><p><code style="font-size:1.3rem">${esc(r[2]) || '&nbsp;'}</code></p>`;
    };
    const sync = () => { f('type').value = s.type; f('len').value = T[s.type].fixed ? '' : s.len; f('dec').value = T[s.type].dec ? s.dec : ''; f('val').value = s.val; };
    f('type').addEventListener('change', e => { s.type = e.target.value; s.len = T[s.type].d || 1; s.val = T[s.type].s; sync(); draw(); });
    f('len').addEventListener('input', e => { s.len = Math.max(1, Math.min(T[s.type].max || 1, +e.target.value || 1)); s.dec = Math.min(s.dec, s.len, 14); draw(); });
    f('dec').addEventListener('input', e => { s.dec = Math.max(0, Math.min(14, s.len, +e.target.value || 0)); draw(); });
    f('val').addEventListener('input', e => { s.val = e.target.value; draw(); });
    sync(); draw();
  };

  AV.viz.ddicChain = root => {
    let len = 4, cur = 'dom';
    const draw = () => {
      const N = [['dom', 'dic', 'Domain', 'ZD3_D_CUSTID_00', `NUMC, length ${len}`], ['de', 'dic', 'Data element', 'ZD3_E_CUSTID_00', `“Customer”, NUMC ${len}`], ['f', 'tab', 'Table field', 'ZD3_CUST_00-CUSTOMER_ID', `NUMC ${len}, key`]];
      const D = { dom: ['The domain sets the technical rule', `Type NUMC and length ${len}. A valid value looks like ${'1'.padStart(len, '0')}. It has no business meaning.`], de: ['The data element adds the meaning', `Label “Customer”, documentation and translations. It refers to the domain, so its technical type is NUMC ${len} too.`], f: ['The table field uses the data element', `The field takes over type, length and label. ${AV.suffix('ZD3_ORDER_00')} uses the same data element, so both tables always match.`] };
      root.innerHTML = `<div class="row mid"><label for="cl">Length in the domain: <b>${len}</b></label><input id="cl" type="range" min="2" max="10" value="${len}"></div>
        <div class="flow">${N.map((n, i) => (i ? arr(i === 1 ? 'type' : 'used by') : '') + node(n[1], n[2], n[3], n[4], n[0], cur === n[0])).join('')}</div>
        <div class="panel" aria-live="polite"><h4>${D[cur][0]}</h4><p>${t(D[cur][1])}</p></div>
        ${grid(['CUSTOMER_ID', 'CUSTOMER_NAME'], shop.customers.map((c, i) => [String(i + 1).padStart(len, '0'), c.name]), { data: true, caption: 'Values in the table field' })}`;
      $('#cl', root).addEventListener('input', e => { len = +e.target.value; draw(); $('#cl', root).focus(); });
      $$('[data-n]', root).forEach(b => b.addEventListener('click', () => { cur = b.dataset.n; draw(); $(`[data-n="${cur}"]`, root).focus(); }));
    };
    draw();
  };

  AV.viz.erd = root => {
    let cust = '0001', ord = null;
    const draw = () => {
      const o = ord && shop.orders.find(x => x.id === ord); if (o) cust = o.cust;
      const n = shop.orders.filter(x => x.cust === cust).length, c = shop.customer(cust);
      root.innerHTML = `<div class="cols"><div class="panel tab"><h4>${esc(AV.suffix('ZD3_CUST_00'))} <span class="tag">check table</span></h4><div class="pick">${shop.customers.map(x => `<button type="button" class="prow" data-c="${x.id}" aria-pressed="${x.id === cust}"><b>${x.id}</b> ${x.name}, ${x.city}</button>`).join('')}</div></div>
        <div class="panel tab"><h4>${esc(AV.suffix('ZD3_ORDER_00'))} <span class="tag">foreign key table</span></h4><div class="pick">${shop.orders.map(x => `<button type="button" class="prow" data-o="${x.id}" aria-pressed="${ord ? x.id === ord : x.cust === cust}"><b>${x.id}</b> customer <b>${x.cust}</b> ${x.title}</button>`).join('')}</div></div></div>
        <p aria-live="polite">${o ? `Order ${o.id} belongs to exactly one customer: <strong>${c.id} ${c.name}</strong>.` : `Customer ${c.id} ${c.name} has <strong>${n} orders</strong>. One customer, many orders: a one-to-many relationship.`}</p>`;
      $$('[data-c]', root).forEach(b => b.addEventListener('click', () => { cust = b.dataset.c; ord = null; draw(); $(`[data-c="${cust}"]`, root).focus(); }));
      $$('[data-o]', root).forEach(b => b.addEventListener('click', () => { ord = b.dataset.o; draw(); $(`[data-o="${ord}"]`, root).focus(); }));
    };
    draw();
  };

  AV.viz.cardinality = root => {
    const K = {
      '1:1': { l: ['Student', ['Asha', 'Ravi', 'Meena']], r: ['Library card', ['Card 11', 'Card 12', 'Card 13']], e: [[0, 0], [1, 1], [2, 2]], x: 'Each student has one card, and each card belongs to one student.', s: 'The second table uses the same key as the first.' },
      '1:n': { l: ['Customer', shop.customers.map(c => c.name)], r: ['Order', shop.orders.map(o => o.id)], e: shop.orders.map((o, i) => [shop.customers.findIndex(c => c.id === o.cust), i]), x: 'A customer can have many orders. An order has one customer.', s: 'The table on the “many” side holds the foreign key.' },
      'm:n': { l: ['Student', ['Asha', 'Ravi', 'Meena']], r: ['Course', ['ABAP', 'SAP HANA']], e: [[0, 0], [0, 1], [1, 0], [2, 0], [2, 1]], x: 'A student takes many courses, and a course has many students.', s: 'A third table is needed. Each line in the picture becomes one row in it, with two foreign keys.' }
    };
    const pic = k => {
      const d = K[k], n = Math.max(d.l[1].length, d.r[1].length), H = 34, h = n * H + 34, y = (i, len) => 34 + (n - len) * H / 2 + i * H + 13;
      return `<svg class="svgd" viewBox="0 0 560 ${h}" role="img" aria-label="${esc(d.x)}">
        ${d.e.map(([a, b]) => `<line x1="190" x2="370" y1="${y(a, d.l[1].length)}" y2="${y(b, d.r[1].length)}" stroke="var(--tab)" stroke-width="2"/>`).join('')}
        ${[[d.l, 20], [d.r, 370]].map(([s, x]) => `<text x="${x}" y="18" font-weight="700" fill="var(--ink)">${s[0]}</text>` + s[1].map((v, i) => `<rect x="${x}" y="${y(i, s[1].length) - 13}" width="170" height="26" rx="5" fill="var(--tab-s)" stroke="var(--tab)"/><text x="${x + 12}" y="${y(i, s[1].length) + 5}" fill="var(--ink)">${v}</text>`).join('')).join('')}</svg>`;
    };
    root.innerHTML = AV.segmented('Relationship', [['1:1', 'One to one'], ['1:n', 'One to many'], ['m:n', 'Many to many']], '1:n', 'card') + '<div data-o></div>';
    const draw = k => { $('[data-o]', root).innerHTML = pic(k) + `<p aria-live="polite"><strong>${K[k].x}</strong> ${K[k].s}</p>`; };
    AV.onSegmented(root, 'card', draw); draw('1:n');
  };

  AV.viz.clientViz = root => {
    const rows = [...shop.customers.map(c => ['100', c.id, c.name, c.city]), ['200', '0001', 'Test Customer', 'Delhi']];
    root.innerHTML = AV.segmented('Client you are logged on to', [['100', 'Client 100'], ['200', 'Client 200']], '100', 'cl') + '<div class="cols" data-o></div>';
    const draw = c => { $('[data-o]', root).innerHTML = `<div>${grid(['CLIENT', 'CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'], rows, { data: true, caption: 'Rows stored in SAP HANA', mark: r => r[0] === c ? 'hit' : '' })}</div><div>${grid(['CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'], rows.filter(r => r[0] === c).map(r => r.slice(1)), { data: true, caption: `What SELECT returns in client ${c}` })}</div>`; };
    AV.onSegmented(root, 'cl', draw); draw('100');
  };

  const FIELDS = {
    cust: [['client', 'abap.clnt', 'k', 'Keeps the data of each client apart. Filled by ABAP SQL.', 'First key field', ''], ['customer_id', 'zd3_e_custid_00', 'k', 'Identifies the customer. NUMC with 4 digits through the data element.', 'Key field', 'Orders point to this field.'], ['customer_name', 'abap.char(40)', '', 'Name shown to people. It can repeat.', 'Not a key field', ''], ['city', 'abap.char(30)', '', 'City of the customer, used in filters and reports.', 'Not a key field', '']],
    order: [['client', 'abap.clnt', 'k', 'Keeps the data of each client apart.', 'First key field', 'Part of the foreign key to the customer table.'], ['order_id', 'abap.numc(6)', 'k', 'Identifies the order, for example 001001.', 'Key field', ''], ['customer_id', 'zd3_e_custid_00', 'f', 'The customer who ordered.', 'Foreign key field', 'Refers to `ZD3_CUST_00-CUSTOMER_ID`. Many orders can refer to one customer.'], ['book_title', 'abap.char(40)', '', 'Title of the ordered book.', 'Not a key field', ''], ['quantity', 'abap.int4', '', 'Whole number of copies.', 'Not a key field', ''], ['price', 'abap.dec(9,2)', '', 'Price of one copy, exact to two decimals.', 'Not a key field', ''], ['order_date', 'abap.dats', '', 'Date in the form YYYYMMDD.', 'Not a key field', ''], ['order_status', 'abap.char(1)', '', 'N new, S shipped, C cancelled.', 'Not a key field', '']]
  };
  AV.viz.tableStructure = (root, a) => {
    let tb = a.table || 'cust', f = tb === 'order' ? 2 : 1;
    root.innerHTML = AV.segmented('Table', [['cust', 'ZD3_CUST_00'], ['order', 'ZD3_ORDER_00']], tb, 'tb') + '<div class="cols" data-o></div>';
    const draw = () => {
      const F = FIELDS[tb], x = F[f];
      $('[data-o]', root).innerHTML = `<div class="panel tab"><h4>${esc(AV.suffix(tb === 'cust' ? 'ZD3_CUST_00' : 'ZD3_ORDER_00'))}</h4><div class="pick">${F.map((r, i) => `<button type="button" class="prow" data-i="${i}" aria-pressed="${i === f}"><span class="kc">${r[2] ? icon(r[2] === 'k' ? 'key' : 'link') : ''}</span><b>${r[0]}</b><span class="ty">${esc(AV.suffix(r[1]))}</span></button>`).join('')}</div></div>
        <div class="panel" aria-live="polite"><h4>${x[0].toUpperCase()}</h4><dl class="kv"><dt>Type</dt><dd><code>${esc(AV.suffix(x[1]))}</code></dd><dt>Purpose</dt><dd>${t(x[3])}</dd><dt>Key status</dt><dd>${x[4]}</dd><dt>Relationship</dt><dd>${x[5] ? t(x[5]) : 'None'}</dd></dl></div>`;
      $$('[data-i]', root).forEach(b => b.addEventListener('click', () => { f = +b.dataset.i; draw(); $(`[data-i="${f}"]`, root).focus(); }));
    };
    AV.onSegmented(root, 'tb', v => { tb = v; f = v === 'order' ? 2 : 1; draw(); }); draw();
  };
})();
