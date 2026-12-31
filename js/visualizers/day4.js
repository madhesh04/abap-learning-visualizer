/* Day 4 visualizers: joins, analytical model, challenge, exam, theory and knowledge check. */
(() => {
  const { $, $$, t, esc, icon, grid } = AV, S = AV.shop, D4 = AV.d4, m = S.money, V = AV.viz;
  const seg = AV.segmented, on = AV.onSegmented;
  /* Read-only code that changes with the settings of a visualizer. */
  const live = (host, name, text, lang = 'abap', mark = () => '') => {
    const src = AV.suffix(text);
    host.innerHTML = `<figure class="code"><figcaption><span class="langtag l-${lang}">${{ cds: 'CDS', sql: 'SQLScript', abap: 'ABAP' }[lang]}</span><span class="fname">${esc(AV.suffix(name))}</span><span class="grow"></span><button class="btn ghost sm" data-d4copy>${icon('copy')}<span>Copy</span></button></figcaption>
      <pre class="src" tabindex="0" aria-label="${esc(name)}">${AV.highlightLines(src, lang).map((l, i) => `<span class="ln ${mark(i)}"><span class="no" aria-hidden="true">${mark(i) === 'd5-new' ? '+' : i + 1}</span><span class="tx">${l || ' '}</span></span>`).join('')}</pre></figure>`;
    $('[data-d4copy]', host).addEventListener('click', e => AV.copyText(src, e.currentTarget));
  };
  const field = (label, html) => `<div class="field"><span>${esc(label)}</span>${html}</div>`;
  const select = (label, name, opts, val) => `<label class="field"><span>${esc(label)}</span><select class="input" data-f="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const check = (name, label, checked) => `<label class="d4-check"><input type="checkbox" data-c="${name}"${checked ? ' checked' : ''}><span>${t(label)}</span></label>`;
  const nd = (cls, small, name, text) => `<small>${esc(small)}</small><b>${esc(AV.suffix(name)).replace(/_/g, '_<wbr>')}</b>${text ? `<span>${esc(text)}</span>` : ''}`;
  const legend = items => `<p class="d4-legend">${items.map(([c, l]) => `<span><i class="${c}"></i>${esc(l)}</span>`).join('')}</p>`;
  /* A set of buttons where one is chosen; info is filled from the chosen entry. */
  const pickList = (root, sel, cb, first) => { const b = $$(sel, root); const go = x => { b.forEach(y => y.setAttribute('aria-pressed', y === x)); cb(x.dataset.k); }; b.forEach(x => x.addEventListener('click', () => go(x))); const f = b.find(x => x.dataset.k === first); if (f) go(f); };

  AV.d4ui = { live, field, select, check, nd, legend, pickList };   // also used by day5.js

  /* ---------- 1. SELECT and joins ---------- */
  V.day4Select = root => {
    const C = S.customers, Q = {
      all: ['All rows', 'SELECT FROM zd3_cust_00\n  FIELDS customer_id, customer_name, city\n  ORDER BY customer_id\n  INTO TABLE @DATA(rows).', () => true],
      where: ['WHERE', "SELECT FROM zd3_cust_00\n  FIELDS customer_id, customer_name, city\n  WHERE city = 'Mumbai'\n  ORDER BY customer_id\n  INTO TABLE @DATA(rows).", c => c.city === 'Mumbai'],
      single: ['SELECT SINGLE', "SELECT SINGLE FROM zd3_cust_00\n  FIELDS customer_id, customer_name, city\n  WHERE customer_id = '0002'\n  INTO @DATA(row).", c => c.id === '0002'],
      none: ['SINGLE, wrong key', "SELECT SINGLE FROM zd3_cust_00\n  FIELDS customer_id, customer_name, city\n  WHERE customer_id = '0777'\n  INTO @DATA(row).", c => c.id === '0777']
    };
    root.innerHTML = `<div>${seg('Statement', Object.entries(Q).map(([k, v]) => [k, v[0]]), 'all', 'sel')}</div><div class="d4-code"></div><div class="d4-res"></div><p class="d4-say" role="status"></p>`;
    const draw = k => {
      const [, code, f] = Q[k], hits = C.filter(f), single = k === 'single' || k === 'none';
      live($('.d4-code', root), 'ABAP SQL', code);
      $('.d4-res', root).innerHTML = grid(['customer_id', 'customer_name', 'city', 'Read?'], C.map(c => [c.id, c.name, c.city, f(c) ? 'yes' : 'no']), { data: true, caption: 'Table `ZD3_CUST_00`', mark: (r, i) => f(C[i]) ? 'hit' : '' });
      $('.d4-say', root).innerHTML = t(`\`sy-subrc\` = **${hits.length ? 0 : 4}**, \`sy-dbcnt\` = **${hits.length}**. ` + (single ? (hits.length ? 'One row arrives in the structure `row`.' : 'No row has this key. The structure `row` stays initial, so check `sy-subrc` before you use it.') : `${hits.length} ${hits.length === 1 ? 'row arrives' : 'rows arrive'} in the internal table \`rows\`.`));
    };
    on(root, 'sel', draw); draw('all');
  };

  V.day4Join = root => {
    const st = { type: 'inner', left: 'ord', demo: true, view: 'db' };
    root.innerHTML = `<div class="row">${field('Join type', seg('Join type', [['inner', 'INNER JOIN'], ['left', 'LEFT OUTER JOIN']], st.type, 'type'))}${field('Left table', seg('Left table', [['ord', 'Orders'], ['cust', 'Customers']], st.left, 'left'))}${field('Missing values', seg('Missing values', [['db', 'In the database'], ['abap', 'In ABAP']], st.view, 'view'))}</div>
      ${check('demo', 'Add two demo rows that have no partner (they are not part of the Book Shop data)', true)}
      <div class="d4-two d4-src"></div>${legend([['hit', 'Has a match'], ['miss', 'No match']])}<div class="d4-code"></div><div class="d4-res"></div><div class="note info d4-why">${icon('info')}<div><p class="nt">Why this number of rows?</p><p class="d4-txt" role="status"></p></div></div>`;
    const draw = say => {
      const cust = [...S.customers, ...(st.demo ? [D4.demoCustomer] : [])], ord = [...S.orders, ...(st.demo ? [D4.demoOrder] : [])];
      const cOf = o => cust.find(c => c.id === o.cust), oOf = c => ord.filter(o => o.cust === c.id);
      const ordLeft = st.left === 'ord', outer = st.type === 'left', yn = x => x ? 'yes' : 'no';
      const ct = grid(['customer_id', 'customer_name', 'Match'], cust.map(c => [c.id, c.name + (c.demo ? ' (demo)' : ''), yn(oOf(c).length)]), { data: true, caption: `${ordLeft ? 'Right' : 'Left'} table: \`ZD3_CUST_00\``, mark: (r, i) => oOf(cust[i]).length ? 'hit' : 'miss' });
      const ot = grid(['order_id', 'customer_id', 'book_title', 'Match'], ord.map(o => [o.id, o.cust, o.title + (o.demo ? ' (demo)' : ''), yn(cOf(o))]), { data: true, caption: `${ordLeft ? 'Left' : 'Right'} table: \`ZD3_ORDER_00\``, mark: (r, i) => cOf(ord[i]) ? 'hit' : 'miss' });
      $('.d4-src', root).innerHTML = ordLeft ? ot + ct : ct + ot;
      const L = ordLeft ? ['zd3_order_00 AS ord', 'zd3_cust_00 AS cust'] : ['zd3_cust_00 AS cust', 'zd3_order_00 AS ord'];
      live($('.d4-code', root), 'Generated ABAP SQL', `SELECT FROM ${L[0]}\n  ${outer ? 'LEFT OUTER JOIN' : 'INNER JOIN'} ${L[1]}\n    ON cust~customer_id = ord~customer_id\n  FIELDS cust~customer_id, cust~customer_name, ord~order_id, ord~book_title\n  ORDER BY ${ordLeft ? 'ord~order_id' : 'cust~customer_id, ord~order_id'}\n  INTO TABLE @DATA(rows).`);
      const N = st.view === 'db' ? null : '(initial)';
      const rows = (ordLeft ? ord.map(o => { const c = cOf(o); return { ok: !!c, r: c ? [c.id, c.name, o.id, o.title] : [N, N, o.id, o.title] }; })
        : cust.flatMap(c => oOf(c).length ? oOf(c).map(o => ({ ok: true, r: [c.id, c.name, o.id, o.title] })) : [{ ok: false, r: [c.id, c.name, N, N] }])).filter(x => x.ok || outer);
      $('.d4-res', root).innerHTML = grid(['customer_id', 'customer_name', 'order_id', 'book_title', 'Row is'], rows.map(x => [...x.r, x.ok ? 'matched' : 'unmatched']), { data: true, caption: `Result: ${rows.length} rows`, mark: (r, i) => rows[i].ok ? 'hit' : 'miss' });
      const left = ordLeft ? ord : cust, hit = rows.filter(x => x.ok).length, lost = left.length - (ordLeft ? left.filter(cOf) : left.filter(c => oOf(c).length)).length;
      const name = ordLeft ? 'orders' : 'customers', multi = !ordLeft && cust.some(c => oOf(c).length > 1), right = ordLeft ? cust.filter(c => !oOf(c).length) : ord.filter(o => !cOf(o));
      $('.d4-txt', root).innerHTML = t(`The left table has **${left.length}** ${name}. The join finds **${hit}** matching pairs.${multi ? ' That is more than the number of matched customers, because a customer with two orders appears twice.' : ''} ` +
        (lost ? (outer ? `**${lost}** left row without a match stays in the result, and its missing values are ${st.view === 'db' ? 'null' : 'initial values in the internal table'}. Total: ${hit} + ${lost} = **${rows.length}** rows.` : `**${lost}** left row has no match, so the inner join drops it. Total: **${rows.length}** rows.`)
          : `Every left row has a match, so both join types return the same **${rows.length}** rows.`) + (right.length ? ` The unmatched row of the right table (${ordLeft ? right[0].name : 'order ' + right[0].id}) is missing in both kinds of join.` : ''));
      if (say) AV.announce(`${rows.length} rows`);
    };
    ['type', 'left', 'view'].forEach(k => on(root, k, v => { st[k] = v; draw(true); }));
    $('[data-c="demo"]', root).addEventListener('change', e => { st.demo = e.target.checked; draw(true); });
    draw();
  };

  /* ---------- 2. analytical CDS ---------- */
  const ARCH = {
    tab: ['tab', 'Database tables', 'ZD3_CUST_00, ZD3_ORDER_00', 'They store the data. Nothing here knows about reports.', ['`@AbapCatalog...` (technical settings of the table)']],
    dim: ['cdsc', 'Dimension view', 'ZD4_I_CUSTDIM_00', 'Describes the customer: ID, name, city. One row for each customer. Many cubes can use it.', ['`@Analytics.dataCategory: #DIMENSION`', '`@ObjectModel.representativeKey`', '`@ObjectModel.text.element`']],
    cube: ['cdsc', 'Cube view', 'ZD4_I_ORDERCUBE_00', 'Holds the measures, one row for each order, and points to the dimensions with associations.', ['`@Analytics.dataCategory: #CUBE`', '`@Aggregation.default`', '`@ObjectModel.foreignKey.association`']],
    cons: ['cdsc', 'Consumption view', 'ZD4_C_CUSTSALES_00', 'Made for one app: sales per customer. It aggregates and carries labels and UI annotations.', ['`@UI.lineItem`', '`@UI.selectionField`', '`@Consumption.valueHelpDefinition`']],
    srv: ['abapc', 'Service definition', 'ZD4_UI_CUSTSALES_00', 'Lists the entities that may be used from outside. It does not choose a protocol.', ['No annotation can replace this object.']],
    bind: ['abapc', 'Service binding', 'OData V4 - UI', 'Adds the protocol and the address. Only now an OData service exists.', ['No annotation can replace this object.']],
    app: ['mem', 'OData consumer', 'Fiori elements app', 'Reads the rows and the UI annotations over OData and draws the screen.', ['Reads `@UI`, `@Consumption` and the labels']],
    query: ['cdsc', 'Analytical query', 'ZD4_Q_ORDERS_00', 'A transient projection on the cube. The analytical engine runs it. ABAP SQL cannot read it.', ['`provider contract analytical_query` (syntax, not an annotation)', '`@AnalyticsDetails.query.axis`']],
    ina: ['abapc', 'Service definition and binding', 'InA binding', 'Opens the query for analytical clients with the protocol InA. This is not OData.', ['No annotation can replace this object.']],
    cli: ['mem', 'Analytical client', 'For example SAP Analytics Cloud', 'The user drags fields to rows and columns. The engine aggregates again after each step.', ['Reads `@Aggregation.default` and `@AnalyticsDetails` through the engine']]
  };
  V.day4Arch = root => {
    const b = k => { const [c, s, n] = ARCH[k]; return `<button class="node ${c}" data-k="${k}" aria-pressed="false">${nd(c, s, n)}</button>`; }, a = `<span class="arr">${icon('chevron')}</span>`;
    root.innerHTML = `<div class="d4-arch"><p>Data model</p><div class="flow">${b('tab')}${a}${b('dim')}${a}${b('cube')}</div><p>Way 1: app with OData</p><div class="flow">${b('cons')}${a}${b('srv')}${a}${b('bind')}${a}${b('app')}</div><p>Way 2: analytical client</p><div class="flow">${b('query')}${a}${b('ina')}${a}${b('cli')}</div></div><div class="panel d4-info" aria-live="polite"></div>`;
    pickList(root, '[data-k]', k => { const [, s, n, x, an] = ARCH[k]; $('.d4-info', root).innerHTML = `<h4>${esc(s)}: <code>${esc(AV.suffix(n))}</code></h4><p>${t(x)}</p><ul class="dots">${an.map(i => `<li>${t(i)}</li>`).join('')}</ul>`; }, 'cube');
  };

  const ANNO = [
    ['ui', '@UI.lineItem', 'Shows the element as a table column at this position', 'Fiori elements'], ['ui', '@UI.selectionField', 'Shows the element as a filter field above the table', 'Fiori elements'], ['ui', '@UI.headerInfo', 'Names of one and of many objects, and the title', 'Fiori elements'], ['ui', '@EndUserText.label', 'Translatable text, used as column title and field name', 'ADT, Fiori, analytical clients'], ['ui', '@Consumption.valueHelpDefinition', 'Connects an element to a value help view', 'Fiori elements, analytical clients'],
    ['sem', '@Analytics.dataCategory', 'Declares the view as `#CUBE`, `#DIMENSION` or another category', 'Analytical engine'], ['sem', '@Aggregation.default', 'How a measure is aggregated: `#SUM`, `#MIN`, `#MAX`', 'Analytical engine'], ['sem', '@ObjectModel.representativeKey', 'The key element that stands for the object', 'Analytical engine'], ['sem', '@ObjectModel.foreignKey.association', 'Links an ID in the cube to its dimension', 'Analytical engine'], ['sem', '@ObjectModel.text.element', 'Links an ID to its text', 'Analytical engine, Fiori elements'], ['sem', '@AnalyticsDetails.query.axis', 'Start position in a query: rows, columns or free', 'Analytical engine'],
    ['auth', '@AccessControl.authorizationCheck', 'Says how access controls are treated for this view', 'ABAP SQL, ADT'], ['auth', '@MappingRole', 'Required with the value `true` in front of `define role`', 'Access control'],
    ['srv', 'define service (no annotation)', 'Lists the exposed entities', 'Service binding'], ['srv', 'Service binding (no annotation)', 'Chooses the protocol, for example OData V4 or InA', 'Gateway, analytical clients'], ['srv', '@OData.publish', 'Older way for DDIC-based views. Not for view entities.', 'SAP Gateway']
  ], ANNO_T = { ui: 'UI metadata', sem: 'Analytical semantics', auth: 'Authorization', srv: 'Service exposure' };
  V.day4Anno = root => {
    root.innerHTML = `<div>${seg('Purpose', [['all', 'All'], ...Object.entries(ANNO_T)], 'all', 'an')}</div><div class="d4-res d4-anno"></div>`;
    const draw = k => { const r = ANNO.filter(a => k === 'all' || a[0] === k); $('.d4-res', root).innerHTML = grid(['Purpose', 'Annotation or object', 'What it says', 'Who reads it'], r.map(a => [ANNO_T[a[0]], a[1][0] === '@' ? '`' + a[1] + '`' : a[1], a[2], a[3]]), { caption: k === 'srv' ? 'Exposure needs repository objects, not annotations' : `${r.length} entries` }); };
    on(root, 'an', draw); draw('all');
  };

  const DIMS = { cust: ['CustomerId', r => r.cust], city: ['City', r => r.city], title: ['BookTitle', r => r.title], status: ['OrderStatus', r => r.status] };
  V.day4Cube = root => {
    const st = { cust: true, city: false, title: false, status: false };
    root.innerHTML = `<fieldset class="d4-set"><legend>Group by</legend>${Object.keys(DIMS).map(k => check(k, `\`${DIMS[k][0]}\``, st[k])).join('')}</fieldset><div class="d4-res"></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = () => {
      const dims = Object.keys(DIMS).filter(k => st[k]), rows = D4.cube();
      const g = D4.group(rows, r => dims.map(k => DIMS[k][1](r)).join('|')).sort((a, b) => a[0] < b[0] ? -1 : 1);
      const meas = r => [String(r.length), String(D4.sum(r, x => x.qty)), m(Math.max(...r.map(x => x.price))), m(D4.sum(r, x => x.amount))], n = dims.length;
      const out = g.map(([, r]) => [...dims.map(k => DIMS[k][1](r[0])), ...meas(r)]);
      if (n) out.push(['Total', ...Array(n - 1).fill(''), ...meas(rows)]);
      $('.d4-res', root).innerHTML = grid([...dims.map(k => DIMS[k][0]), 'OrderCount (sum)', 'Quantity (sum)', 'Price (max)', 'Amount (sum)'], out, { data: true, num: [n, n + 1, n + 2, n + 3], caption: 'Result of the query', mark: (r, i) => n && i === out.length - 1 ? 'new' : '' });
      $('.d4-say', root).textContent = `${rows.length} order rows become ${g.length} result ${g.length === 1 ? 'row' : 'rows'}. The total of Amount is the same for every grouping.`;
      const d = dims.map(k => DIMS[k][0]).join(', ');
      live($('.d4-code', root), 'The same result with ABAP SQL', `SELECT FROM zd4_i_ordercube_00\n  FIELDS ${d ? d + ',\n         ' : ''}SUM( OrderCount ) AS orders,\n         SUM( Quantity ) AS quantity,\n         MAX( Price ) AS highest_price,\n         SUM( Amount ) AS amount\n${d ? `  GROUP BY ${d}\n  ORDER BY ${d}\n` : ''}  INTO TABLE @DATA(result).`);
    };
    $$('[data-c]', root).forEach(c => c.addEventListener('change', () => { st[c.dataset.c] = c.checked; draw(); })); draw();
  };

  V.day4Fiori = root => {
    const st = { sel: true, line: true, label: true, vh: true, open: false, cust: '' };
    root.innerHTML = `<fieldset class="d4-set"><legend>Annotations in the view</legend>${check('sel', '`@UI.selectionField`', true)}${check('line', '`@UI.lineItem`', true)}${check('label', '`@EndUserText.label`', true)}${check('vh', '`@Consumption.valueHelpDefinition`', true)}</fieldset><div class="d4-screen" role="group" aria-label="Simulated app screen"></div><p class="d4-say" role="status"></p>`;
    const draw = focus => {
      const L = (a, b) => st.label ? a : b, all = D4.sales(), rows = all.filter(r => !st.cust || r.id === st.cust), n = L('Customer', 'CustomerId');
      const cols = [L('Customer', 'CustomerId'), L('Name', 'CustomerName'), 'City', L('Orders', 'OrderCount'), L('Books sold', 'TotalQuantity'), L('Total amount', 'TotalAmount')];
      $('.d4-screen', root).innerHTML = `<p class="d4-bar">Customers <small>simulation, not a real app</small></p><div class="d4-page">
        ${st.sel ? `<div class="row"><label class="field"><span>${n}</span><span class="d4-vhf"><input class="input" data-cust value="${esc(st.cust)}" maxlength="4" placeholder="All" autocomplete="off">${st.vh ? `<button class="btn" data-vh aria-expanded="${st.open}">${icon('search')}<span>Value help</span></button>` : ''}</span></label><button class="btn primary" data-go>Go</button></div>` : '<p class="muted">No filter fields. The user has to add them in the settings of the app.</p>'}
        ${st.sel && st.vh && st.open ? `<div class="panel" data-list><h4>Choose a customer</h4><div class="d4-pick">${S.customers.map(c => `<button class="btn sm" data-id="${c.id}">${esc(`${c.id} ${c.name}, ${c.city}`)}</button>`).join('')}<button class="btn sm" data-id="">All customers</button></div></div>` : ''}
        ${st.line ? grid(cols, rows.map(r => [r.id, r.name, r.city, String(r.orders), String(r.qty), m(r.amount)]), { num: [3, 4, 5], caption: `Customers (${rows.length})` }) : '<p class="d4-empty">The table has no columns. The rows are read, but the app does not know which elements to show.</p>'}</div>`;
      const go = () => { st.cust = $('[data-cust]', root).value.trim(); st.open = false; draw('[data-go]'); AV.announce('Table filtered'); };
      if (st.sel) { $('[data-go]', root).addEventListener('click', go); $('[data-cust]', root).addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); }
      const vh = $('[data-vh]', root); if (vh) vh.addEventListener('click', () => { st.open = !st.open; draw('[data-vh]'); });
      $$('[data-id]', root).forEach(b => b.addEventListener('click', () => { st.cust = b.dataset.id; st.open = false; draw('[data-go]'); AV.announce(`${b.textContent} chosen`); }));
      $('.d4-say', root).innerHTML = t(!st.sel ? 'Without `@UI.selectionField` there is no filter field, so the value help has no place to appear.' : !st.vh ? 'Without the value help the user must know the customer ID by heart.' : !st.label ? 'Without a label the user reads technical names.' : !st.line ? 'Without `@UI.lineItem` the table has no columns.' : 'All annotations are active. Try the value help, then choose Go.');
      if (focus && $(focus, root)) $(focus, root).focus();
    };
    $$('[data-c]', root).forEach(c => c.addEventListener('change', () => { st[c.dataset.c] = c.checked; draw(); })); draw();
  };

  V.day4Service = root => {
    const step = [['CDS view', 'ZD4_C_CUSTSALES_00', 'cdsc'], ['Service definition', 'ZD4_UI_CUSTSALES_00', 'abapc'], ['Service binding', 'OData V4 - UI', 'abapc'], ['Published', 'Local service endpoint', 'abapc']];
    const say = ['Nothing exists yet.', 'The view is active. ABAP programs can read it. There is no address, so an OData request ends with "not found".', 'The service definition lists the view. It has no protocol and no address yet.', 'The binding adds OData V4 to the definition. The service still has to be published before it answers.', 'The service answers. The app can read the metadata, the rows and the UI annotations.'];
    let n = 1;
    root.innerHTML = '<div class="flow d4-svc"></div><div class="row"><button class="btn primary" data-next></button><button class="btn" data-reset>Start again</button></div><div class="d4-url" role="status"></div>';
    const draw = () => {
      $('.d4-svc', root).innerHTML = step.map(([s, o, c], i) => `<div class="node ${c}${i < n ? '' : ' d4-off'}">${nd(c, s, o, i < n ? 'done' : 'missing')}</div>`).join(`<span class="arr">${icon('chevron')}</span>`);
      const b = $('[data-next]', root); b.disabled = n === step.length; b.textContent = n < step.length ? ['', 'Create the service definition', 'Create the service binding', 'Publish the service'][n] : 'All steps done';
      const ok = n === step.length;
      $('.d4-url', root).innerHTML = `<p><span class="tag ${ok ? 'lv-fundamental' : 'flag'}">${ok ? '200 OK' : '404 Not found'}</span> <code>GET .../CustomerSales</code></p><p>${esc(say[n])}</p>`;
    };
    $('[data-next]', root).addEventListener('click', () => { n++; draw(); if (n === step.length) $('[data-reset]', root).focus(); });
    $('[data-reset]', root).addEventListener('click', () => { n = 1; draw(); $('[data-next]', root).focus(); });
    draw();
  };

  V.day4Access = root => {
    const st = { cube: 'chennai', cons: 'none' };
    root.innerHTML = `<div class="row">${field('Access control of the cube', seg('Access control of the cube', [['full', 'Full access'], ['chennai', "City = 'Chennai'"]], st.cube, 'cube'))}${field('Access control of the consumption view', seg('Access control of the consumption view', [['none', 'None'], ['inherit', 'Inherits from the cube']], st.cons, 'cons'))}</div><div class="d4-two d4-res"></div><p class="d4-say" role="status"></p>`;
    const draw = () => {
      const lim = st.cube === 'chennai', f = r => !lim || r.city === 'Chennai', inh = st.cons === 'inherit';
      const cu = D4.cube().filter(f), co = D4.sales().filter(r => !inh || f(r));
      $('.d4-res', root).innerHTML = grid(['OrderId', 'City', 'Amount'], cu.map(r => [r.id, r.city, m(r.amount)]), { data: true, num: [2], caption: '`SELECT` from the cube' }) + grid(['CustomerId', 'City', 'TotalAmount'], co.map(r => [r.id, r.city, m(r.amount)]), { data: true, num: [2], caption: '`SELECT` from the consumption view', mark: r => !f({ city: r[1] }) ? 'miss' : '' });
      $('.d4-say', root).innerHTML = t(!lim ? 'The cube gives full access, so both reads return all rows.' : inh ? 'The consumption view has its own role with the inherited condition. Both reads are limited to Chennai.' : '**Watch out:** the rows from other cities (red) are visible, although the cube is limited to Chennai. ABAP SQL applies only the access control of the view it reads directly.');
    };
    on(root, 'cube', v => { st.cube = v; draw(); }); on(root, 'cons', v => { st.cons = v; draw(); }); draw();
  };

  /* ---------- 3. and 4. student work: editor, checklist, hints, reveal ---------- */
  const lines = s => (s || '').split('\n').filter(l => l.trim()).length;
  V.day4Editor = (root, a) => {
    const id = 'd4-ed-' + a.id, val = D4.saved().text[a.id] || '';
    root.innerHTML = `<div class="field d4-ed"><label for="${id}">${esc(a.label)}</label><textarea id="${id}" class="input" rows="${a.rows || 12}" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-describedby="${id}-n" placeholder="${esc(AV.suffix(a.name || ''))} ..."></textarea></div>
      <div class="row mid"><button class="btn sm" data-copy>${icon('copy')}<span>Copy</span></button><button class="btn sm" data-clear>${icon('reset')}<span>Clear</span></button><span class="muted" data-state role="status"></span></div><p class="muted" id="${id}-n">Saved only in this browser. The page does not run or check this code. Copy it to ADT and run it there.</p>`;
    const ta = $('textarea', root), state = $('[data-state]', root), clear = $('[data-clear]', root); ta.value = val;
    const show = x => { const n = lines(ta.value); state.textContent = n ? `${n} ${n === 1 ? 'line' : 'lines'}${x || ''}` : 'Empty'; };
    const save = () => { const d = D4.saved().text; if (ta.value) d[a.id] = ta.value; else delete d[a.id]; D4.save('text', d); document.dispatchEvent(new CustomEvent('d4:edit')); };
    ta.addEventListener('input', () => { save(); state.removeAttribute('role'); show(', saved'); });
    $('[data-copy]', root).addEventListener('click', e => AV.copyText(ta.value, e.currentTarget));
    let armed = null; const disarm = () => { clearTimeout(armed); armed = null; $('span', clear).textContent = 'Clear'; clear.classList.remove('danger'); };
    clear.addEventListener('click', () => { if (!ta.value) return; if (!armed) { $('span', clear).textContent = 'Really delete the text?'; clear.classList.add('danger'); armed = setTimeout(disarm, 5000); return; } disarm(); ta.value = ''; save(); show(); ta.focus(); AV.announce('Text deleted'); });
    show();
  };

  V.day4Checklist = (root, a) => {
    const all = D4.saved().ticks[a.id] || {};
    root.innerHTML = `<div class="d4-list">${a.items.map(([k, l]) => check(k, l, !!all[k])).join('')}</div><p class="d4-say" role="status"></p>`;
    const say = () => { const n = $$('input:checked', root).length; $('.d4-say', root).textContent = `${n} of ${a.items.length} done`; };
    $$('input', root).forEach(c => c.addEventListener('change', () => { const x = D4.saved().ticks; x[a.id] = x[a.id] || {}; if (c.checked) x[a.id][c.dataset.c] = 1; else delete x[a.id][c.dataset.c]; D4.save('ticks', x); say(); })); say();
  };

  V.day4Hints = (root, a) => {
    const key = 'hints' + (a.id || '');
    root.innerHTML = '<ol class="steps d4-hints"></ol><div class="row mid"><button class="btn" data-more></button><button class="btn ghost" data-hide>Hide all hints</button></div>';
    const draw = focus => {
      const n = Math.min(D4.saved()[key] || 0, a.hints.length), b = $('[data-more]', root), h = $('[data-hide]', root);
      $('.d4-hints', root).innerHTML = a.hints.slice(0, n).map(x => `<li tabindex="-1">${t(x)}</li>`).join(''); $('.d4-hints', root).hidden = !n;
      b.hidden = n === a.hints.length; b.textContent = `Show hint ${n + 1} of ${a.hints.length}`; h.hidden = !n;
      if (focus) { const l = $$('li', root).pop(); (l || b).focus(); }
    };
    $('[data-more]', root).addEventListener('click', () => { D4.save(key, (D4.saved()[key] || 0) + 1); draw(true); });
    $('[data-hide]', root).addEventListener('click', () => { D4.save(key, 0); draw(true); }); draw();
  };

  /* The solution is added to the page only after a deliberate choice. */
  const open = {};
  V.day4Reveal = (root, a) => {
    const exam = a.mode === 'exam'; let ask = false, adt = false;
    const have = () => (a.needs || []).every(k => lines(D4.saved().text[k]) >= 5);
    const draw = focus => {
      if (open[a.id]) root.innerHTML = `<div class="row mid"><h4 class="grow" tabindex="-1">${esc(a.title)}</h4><button class="btn" data-close>Hide the solution</button></div><p class="muted">Other solutions can be right too. Compare the result, not the exact text.</p>${a.codes.map(c => `<h4>${esc(AV.code[c].title)}</h4>${AV.codeBlock(c)}`).join('')}`;
      else if (ask) root.innerHTML = `<div class="note warn">${icon('warn')}<div><p class="nt" tabindex="-1">${exam ? 'Is your own version finished?' : 'Show the complete solution?'}</p><p>${exam ? 'You learn more when you compare a finished try. The timer keeps running.' : 'Everybody who sees this screen can read it. Continue when the class has finished the challenge.'}</p><div class="row d4-gap"><button class="btn primary" data-yes>${exam ? 'Yes, show the reference solution' : 'Yes, show the solution'}</button><button class="btn" data-no>Not yet</button></div></div></div>`;
      else root.innerHTML = `${exam ? `<p>${t('Write at least five lines in **both** editors first, or confirm that your code is in ADT.')}</p><ul class="dots">${a.needs.map((k, i) => `<li>${esc(['CDS view', 'ABAP class'][i])}: ${lines(D4.saved().text[k])} lines</li>`).join('')}</ul>${check('adt', 'I wrote both parts in ADT', adt)}` : '<p>For the instructor: open this part for the discussion.</p>'}<div><button class="btn" data-ask${exam && !have() && !adt ? ' disabled' : ''}>${icon('view')}<span>${exam ? 'Show the reference solution' : 'Open the instructor solution'}</span></button></div>`;
      const w = (s, f) => { const e = $(s, root); if (e) e.addEventListener(s === '[data-c="adt"]' ? 'change' : 'click', f); };
      w('[data-ask]', () => { ask = true; draw('.nt'); }); w('[data-no]', () => { ask = false; draw('[data-ask]'); }); w('[data-yes]', () => { ask = false; open[a.id] = true; draw('h4'); AV.announce('Solution is shown'); });
      w('[data-close]', () => { open[a.id] = false; draw('[data-ask]'); }); w('[data-c="adt"]', e => { adt = e.target.checked; draw('[data-c="adt"]'); });
      if (focus && $(focus, root)) $(focus, root).focus();
    };
    if (exam) { const f = () => { if (!root.isConnected) document.removeEventListener('d4:edit', f); else if (!open[a.id] && !ask) draw(); }; document.addEventListener('d4:edit', f); }
    draw();
  };

  /* ---------- 4. exam timer: the end time is stored, so leaving the page does not stop the clock ---------- */
  const TK = id => `abap-visualizer-${id}-timer`, LEN = { code: 40 * 60e3, review: 20 * 60e3 }, NAME = { code: 'Coding', review: 'Review', done: 'Finished' };
  const mem = {};
  const fresh = () => ({ phase: 'code', run: 'idle', end: 0, left: LEN.code, warned: '' });
  const load = id => { let s = mem[id]; try { s = JSON.parse(sessionStorage.getItem(TK(id))) || s; } catch (e) { /* storage blocked: memory only */ } return s && NAME[s.phase] ? s : fresh(); };
  const save = (id, s) => { mem[id] = s; try { sessionStorage.setItem(TK(id), JSON.stringify(s)); } catch (e) { /* ignore */ } };
  /* moves a running timer to the phase that belongs to the current time */
  const settle = (s, now) => {
    const from = s.phase;
    if (s.run === 'running' && s.phase === 'code' && now >= s.end) { s.phase = 'review'; s.end += LEN.review; }
    if (s.run === 'running' && s.phase === 'review' && now >= s.end) { s.phase = 'done'; s.run = 'idle'; s.left = 0; }
    if (s.run === 'running') s.left = Math.max(0, s.end - now);
    return from !== s.phase;
  };
  V.day4Timer = (root, a = {}) => {
    const id = a.id || 'day4', store = x => save(id, x); let s = load(id), tick = null;
    root.innerHTML = `<ol class="d4-phases">${Object.entries(NAME).map(([k, n]) => `<li data-p="${k}"><b>${n}</b><span>${k === 'done' ? 'compare and discuss' : LEN[k] / 60e3 + ' minutes'}</span></li>`).join('')}</ol>
      <div class="d4-clock"><span class="d4-time" role="timer" aria-live="off"></span><div class="d4-prog" aria-hidden="true"><i></i></div><p class="d4-now"></p></div>
      <div class="row d4-btns"><button class="btn primary" data-go></button><button class="btn" data-skip>Go to the review now</button><button class="btn" data-reset>${icon('reset')}<span>Reset</span></button></div>`;
    const say = { code: a.code || 'Coding time. Write the view and the class.', review: 'Review time. Stop writing new code, check your solution.', done: a.done || 'Time is over. Now compare with the reference solution.' };
    const paint = () => {
      const sec = Math.ceil(s.left / 1000), el = $('.d4-time', root), txt = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      el.textContent = txt; el.setAttribute('aria-label', `${Math.floor(sec / 60)} minutes ${sec % 60} seconds left, ${NAME[s.phase]}`); el.classList.toggle('low', s.phase !== 'done' && s.left <= 5 * 60e3);
      $('.d4-prog i', root).style.width = (s.phase === 'done' ? 100 : 100 - s.left / LEN[s.phase] * 100) + '%';
      $('.d4-now', root).textContent = s.phase === 'code' && s.run === 'idle' ? a.ready || 'Ready. Press Start when the tables are filled.' : (s.run === 'paused' ? 'Paused. ' : '') + say[s.phase];
      $$('[data-p]', root).forEach(li => { const order = ['code', 'review', 'done'], i = order.indexOf(li.dataset.p), at = order.indexOf(s.phase); li.className = i === at ? 'on' : i < at ? 'past' : ''; i === at ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
      const go = $('[data-go]', root), label = s.run === 'running' ? 'Pause' : s.run === 'paused' ? 'Continue' : 'Start'; if (go.textContent !== label) go.textContent = label;
      go.hidden = s.phase === 'done'; $('[data-skip]', root).hidden = !(s.phase === 'code' && s.run !== 'idle');
    };
    const step = () => {
      const moved = settle(s, Date.now());
      if (moved) AV.announce(say[s.phase]);
      else if (s.run === 'running' && s.left <= 5 * 60e3 && s.warned !== s.phase) { s.warned = s.phase; AV.announce(`5 minutes left, ${NAME[s.phase]}`); store(s); }
      if (moved) store(s); paint(); if (s.run !== 'running') stop();
    };
    const stop = () => { clearInterval(tick); tick = null; }, start = () => { stop(); tick = setInterval(step, 250); };
    $('[data-go]', root).addEventListener('click', () => {
      settle(s, Date.now());
      if (s.run === 'running') { s.run = 'paused'; stop(); AV.announce('Timer paused'); } else if (s.phase !== 'done') { AV.announce(s.run === 'paused' ? 'Timer continues' : 'Timer started. ' + say[s.phase]); s.run = 'running'; s.end = Date.now() + s.left; start(); }
      store(s); paint();
    });
    $('[data-skip]', root).addEventListener('click', () => { s.phase = 'review'; s.left = LEN.review; s.end = Date.now() + s.left; store(s); paint(); AV.announce(say.review); $('[data-go]', root).focus(); });
    $('[data-reset]', root).addEventListener('click', () => { stop(); s = fresh(); store(s); paint(); AV.announce('Timer reset to 40 minutes'); $('[data-go]', root).focus(); });
    AV.onLeave(stop); step(); if (s.run === 'running') start();
  };

  V.day4Assoc = root => {
    const st = { dir: 'book', sel: 'B001' }, B = D4.books, P = D4.publishers;
    root.innerHTML = `<div>${seg('Direction', [['book', 'From book to publisher'], ['pub', 'From publisher to books']], 'book', 'dir')}</div><div class="d4-assoc"></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = focus => {
      const book = st.dir === 'book', src = book ? B : P, trg = book ? P : B, cur = src.find(x => x.id === st.sel) || src[0];
      const hit = x => book ? cur.pub === x.id : x.pub === cur.id, n = trg.filter(hit).length;
      const txt = x => x.title ? `${x.id} ${x.title}` : `${x.id} ${x.name}`, fk = x => x.title ? `PublisherId = ${x.pub}` : `PublisherId = ${x.id}`;
      $('.d4-assoc', root).innerHTML = `<div><h4>Source: ${book ? 'books' : 'publishers'}</h4>${src.map(x => `<button class="node cdsc" data-k="${x.id}" aria-pressed="${x === cur}"><b>${esc(txt(x))}</b><span>${fk(x)}</span></button>`).join('')}</div><div class="arr">${icon('chevron')}<span>ON</span></div><div><h4>Target: ${book ? 'publishers' : 'books'}</h4>${trg.map(x => `<div class="node tab${hit(x) ? ' on' : ' dim'}"><b>${esc(txt(x))}</b><span>${fk(x)}${hit(x) ? ', found' : ''}</span></div>`).join('')}</div>`;
      $$('[data-k]', root).forEach(b => b.addEventListener('click', () => { st.sel = b.dataset.k; draw(true); }));
      $('.d4-say', root).innerHTML = t(book ? (n ? `The book **${cur.title}** finds **one** publisher. A book never finds more than one, so the target is \`one\`.` : `The book **${cur.title}** has the publisher ID ${cur.pub}. No publisher has this ID. The book stays in the result, and the publisher name is null. This is why the target is \`one\` and not \`exact one\`.`) : `The publisher **${cur.name}** finds **${n}** ${n === 1 ? 'book' : 'books'}. The number can be any, so the target is \`many\`.`);
      live($('.d4-code', root), book ? 'In the book view' : 'In the publisher view', book ? 'association of many to one ZD4_I_PUBLISHER_00 as _Publisher\n  on $projection.PublisherId = _Publisher.PublisherId' : 'association of one to many ZD4_I_BOOK_00 as _Books\n  on $projection.PublisherId = _Books.PublisherId', 'cds');
      if (focus) $('[aria-pressed="true"]', root).focus();
    };
    on(root, 'dir', v => { st.dir = v; st.sel = v === 'book' ? 'B001' : 'P01'; draw(); }); draw();
  };

  V.day4Preview = root => {
    root.innerHTML = `<div>${seg('Elements of the view', [['plain', 'Only book fields'], ['expose', 'Association exposed'], ['path', 'Publisher name in the list']], 'path', 'pv')}</div><div class="d4-res"></div><p class="d4-say" role="status"></p>`;
    const draw = k => {
      const p = k === 'path';
      $('.d4-res', root).innerHTML = grid(['BookId', 'Title', 'Price', 'PublisherId', ...(p ? ['PublisherName'] : [])], D4.books.map(b => [b.id, b.title, m(b.price), b.pub, ...(p ? [D4.publisher(b.pub) ? D4.publisher(b.pub).name : null] : [])]), { data: true, num: [2], caption: `Data preview of the book view: ${D4.books.length} rows`, mark: r => p && r[4] === null ? 'chg' : '' });
      $('.d4-say', root).innerHTML = t({ plain: 'The view defines the association, but nothing uses it. The database reads only the book table. No join happens.', expose: 'With `_Publisher` in the list the preview looks the same, and still no join happens. But others can now follow the association. In ADT, right-click a row and choose Follow Association.', path: 'With `_Publisher.PublisherName` in the list the database performs a left outer join. The last book has an unknown publisher, so its name is null.' }[k]);
    };
    on(root, 'pv', draw); draw('path');
  };

  /* ---------- 5. theory ---------- */
  V.day4Agg = root => {
    const G = { cust: ['CustomerId', r => r.cust], city: ['City', r => r.city], status: ['OrderStatus', r => r.status], all: ['(all rows)', () => 'all'] };
    const F = { sum: ['sum( Amount )', a => a.reduce((x, y) => x + y, 0)], avg: ['avg( Amount as abap.dec( 15, 2 ) )', a => a.reduce((x, y) => x + y, 0) / a.length], min: ['min( Amount )', a => Math.min(...a)], max: ['max( Amount )', a => Math.max(...a)], count: ['count( * )', a => a.length] };
    const st = { g: 'cust', f: 'sum' };
    root.innerHTML = `<div class="row">${field('Group by', seg('Group by', [['cust', 'Customer'], ['city', 'City'], ['status', 'Status'], ['all', 'No group']], st.g, 'g'))}${field('Function', seg('Function', Object.keys(F), st.f, 'f'))}</div><div class="d4-two d4-res"></div><div class="d4-code"></div>`;
    const draw = () => {
      const rows = D4.cube().sort((a, b) => G[st.g][1](a) < G[st.g][1](b) ? -1 : 1), g = D4.group(rows, G[st.g][1]), ix = r => g.findIndex(x => x[0] === G[st.g][1](r)), al = { sum: 'TotalAmount', avg: 'AverageAmount', min: 'SmallestAmount', max: 'LargestAmount', count: 'OrderCount' }[st.f], fmt = v => st.f === 'count' ? String(v) : m(v);
      const c = i => 'd4-g' + (i % 4), one = st.g === 'all', key = G[st.g][0];
      $('.d4-res', root).innerHTML = grid(['OrderId', ...(one ? [] : [key]), 'Amount'], rows.map(r => [r.id, ...(one ? [] : [G[st.g][1](r)]), m(r.amount)]), { data: true, num: [one ? 1 : 2], caption: `Before: ${rows.length} rows`, mark: (r, i) => c(ix(rows[i])) }) +
        grid([...(one ? [] : [key]), al], g.map(([k, r]) => [...(one ? [] : [k]), fmt(F[st.f][1](r.map(x => x.amount)))]), { data: true, num: [one ? 0 : 1], caption: `After: ${g.length} ${g.length === 1 ? 'row' : 'rows'}`, mark: (r, i) => c(i) });
      live($('.d4-code', root), 'The aggregation in CDS', `define view entity ZD4_I_AGGDEMO_00\n  as select from ZD4_I_ORDERCUBE_00\n{\n${one ? '' : `  key ${key},\n      `}${one ? '  ' : ''}${F[st.f][0]} as ${al}\n}${one ? '' : `\ngroup by\n  ${key}`}`, 'cds');
    };
    on(root, 'g', v => { st.g = v; draw(); }); on(root, 'f', v => { st.f = v; draw(); }); draw();
  };

  const uniq = (a, f) => [...new Set(a.map(f))];
  V.day4Star = root => {
    const cu = D4.cube(), P = {
      fact: ['tab', 'Fact, centre of the star', 'Orders', 'Holds the keys of the dimensions and the measures. It is long and grows with every order.', 'A cube view: `ZD4_I_ORDERCUBE_00`', () => grid(['CustomerId', 'BookTitle', 'OrderDate', 'Status', 'Quantity', 'Amount'], cu.map(r => [r.cust, r.title, D4.date(r.date), r.status, String(r.qty), m(r.amount)]), { data: true, num: [4, 5], caption: 'Rows of the fact' })],
      cust: ['cdsc', 'Dimension: who?', 'Customer', 'Explains the customer key: name and city. Reports can group by city, although the fact stores only the ID.', 'A dimension view: `ZD4_I_CUSTDIM_00`, reached by the association `_Customer`', () => grid(['City', 'Amount'], D4.group(cu, r => r.city).map(([k, r]) => [k, m(D4.sum(r, x => x.amount))]), { data: true, num: [1], caption: 'Amount by city' })],
      book: ['cdsc', 'Dimension: what?', 'Book (product)', 'Explains what was sold: title, and in a larger model also category and publisher.', 'A dimension view on a book table. In the Book Shop the title stands directly in the order, so it is only a dimension field.', () => grid(['BookTitle', 'Quantity'], cu.map(r => [r.title, String(r.qty)]), { data: true, num: [1], caption: 'Quantity by book' })],
      time: ['cdsc', 'Dimension: when?', 'Time', 'Explains a day: month, quarter, year. It makes comparisons between periods possible.', 'A calendar view, for example `I_CalendarDate`, or fields with `@Semantics.calendar`', () => grid(['Year', 'Month', 'Amount'], D4.group(cu, r => r.date.slice(0, 6)).map(([k, r]) => [k.slice(0, 4), k.slice(4), m(D4.sum(r, x => x.amount))]), { data: true, num: [2], caption: 'Amount by month. All sample orders are from one day.' })],
      status: ['cdsc', 'Dimension: in which state?', 'Order status', 'Explains the codes N and S. A very small dimension, often only a code with a text.', 'A view with the codes and their texts', () => grid(['Status', 'Text', 'Orders'], uniq(cu, r => r.status).map(k => [k, S.statusText[k], String(cu.filter(r => r.status === k).length)]), { data: true, num: [2], caption: 'Orders by status. Cancelled orders are not in the cube.' })],
      pub: ['cdsc', 'Dimension of a dimension', 'Publisher', 'Explains the book, not the order. When a dimension has its own dimension, the star becomes a **snowflake**.', 'A view that the book view reaches with an association, as in the timed exam practice', () => grid(['Publisher', 'Books'], D4.publishers.map(p => [p.name, String(D4.books.filter(b => b.pub === p.id).length)]), { data: true, num: [1], caption: 'Books by publisher (exam data)' })]
    };
    const btn = k => `<button class="node ${P[k][0]} s-${k}" data-k="${k}" aria-pressed="false">${nd('', P[k][1], P[k][2])}</button>`;
    root.innerHTML = `<div class="d4-star"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 50L16 14M50 50L84 14M50 50L16 86M50 50L84 86"/><path class="dash" d="M84 14L84 50"/></svg>${['cust', 'book', 'fact', 'pub', 'time', 'status'].map(btn).join('')}</div><div class="panel d4-info" aria-live="polite"></div>`;
    pickList(root, '[data-k]', k => { const p = P[k]; $('.d4-info', root).innerHTML = `<h4>${esc(p[2])}</h4><p>${t(p[3])}</p><p><strong>In CDS:</strong> ${t(p[4])}</p>${p[5]()}`; }, 'fact');
  };

  V.day4Rank = root => {
    const st = { by: 'Amount', dir: 'DESCENDING', part: 'no', fn: 'RANK', n: '3' };
    root.innerHTML = `<div class="row">${select('Sort by', 'by', [['Amount', 'Amount'], ['Quantity', 'Quantity']], st.by)}${select('Direction', 'dir', [['DESCENDING', 'Largest first'], ['ASCENDING', 'Smallest first']], st.dir)}${select('Partition', 'part', [['no', 'None, one list'], ['yes', 'Each customer']], st.part)}${select('Function', 'fn', [['RANK', 'RANK'], ['DENSE_RANK', 'DENSE_RANK']], st.fn)}${select('Keep ranks up to', 'n', ['1', '2', '3', '4', '5'].map(x => [x, x]), st.n)}</div><div class="d4-res"></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = () => {
      const f = r => st.by === 'Amount' ? r.amount : r.qty, sg = st.dir === 'DESCENDING' ? -1 : 1, part = st.part === 'yes', out = [];
      const groups = part ? D4.group(D4.cube(), r => r.cust).sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1]) : [D4.cube()];
      groups.forEach(g => { const s = [...g].sort((a, b) => sg * (f(a) - f(b)) || (a.id < b.id ? -1 : 1)); s.forEach(r => out.push({ r, k: st.fn === 'RANK' ? 1 + s.filter(x => sg * (f(x) - f(r)) < 0).length : 1 + new Set(s.filter(x => sg * (f(x) - f(r)) < 0).map(f)).size })); });
      const n = +st.n, kept = out.filter(x => x.k <= n).length, tie = out.length !== new Set(out.map(x => (part ? x.r.cust : '') + '|' + x.k)).size;
      $('.d4-res', root).innerHTML = grid(['CustomerId', 'BookTitle', st.by, 'Rank', 'Kept?'], out.map(x => [x.r.cust, x.r.title, st.by === 'Amount' ? m(x.r.amount) : String(x.r.qty), String(x.k), x.k <= n ? 'yes' : 'no']), { data: true, num: [2, 3], caption: 'Ranked orders', mark: (r, i) => out[i].k <= n ? 'hit' : '' });
      $('.d4-say', root).textContent = `${kept} of ${out.length} rows are kept.` + (tie ? (st.fn === 'RANK' ? ' Equal values share a rank, and the next rank leaves a gap. This is why the number of rows can be larger than the limit.' : ' Equal values share a rank, and the next rank follows without a gap.') : ' No two values in a list are equal, so RANK and DENSE_RANK give the same result.');
      live($('.d4-code', root), 'The rank node in ABAP SQL', `WITH +ranked AS (\n  SELECT FROM zd4_i_ordercube_00\n    FIELDS CustomerId, BookTitle, ${st.by},\n           ${st.fn}( ) OVER( ${part ? 'PARTITION BY CustomerId\n                 ' + ' '.repeat(st.fn.length) : ''}ORDER BY ${st.by} ${st.dir} ) AS position )\n  SELECT FROM +ranked\n    FIELDS CustomerId, BookTitle, ${st.by}, position\n    WHERE position <= ${n}\n    ORDER BY ${part ? 'CustomerId, ' : ''}position\n    INTO TABLE @DATA(result).`);
    };
    $$('select', root).forEach(x => x.addEventListener('change', () => { st[x.dataset.f] = x.value; draw(); })); draw();
  };

  V.day4Param = root => {
    const st = { p: '10', v: '' };
    root.innerHTML = `<div class="row">${field('Input parameter p_discount', seg('Input parameter p_discount', [['0', '0 %'], ['5', '5 %'], ['10', '10 %'], ['20', '20 %']], st.p, 'p'))}${select('Variable for City', 'v', [['', 'No value (all cities)'], ...S.customers.map(c => [c.city, c.city])], '')}</div><div class="d4-res"></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = () => {
      const all = D4.cube(), r = all.filter(x => !st.v || x.city === st.v), val = x => m(Math.round(x.amount * (100 - st.p)) / 100);
      $('.d4-res', root).innerHTML = grid(['OrderId', 'City', 'Amount', 'NetAmount'], r.map(x => [x.id, x.city, m(x.amount), val(x)]), { data: true, num: [2, 3], caption: `Result: ${r.length} of ${all.length} rows` });
      $('.d4-say', root).innerHTML = t(`The input parameter calculated \`NetAmount\` with ${st.p} percent discount for every row. ` + (st.v ? `The variable then kept only the rows with the city ${st.v}.` : 'The variable has no value, so no row is removed.'));
      live($('.d4-code', root), 'The same choice in ABAP SQL', `SELECT FROM zd4_i_orderdisc_00( p_discount = ${st.p} )\n  FIELDS OrderId, City, Amount, NetAmount\n${st.v ? `  WHERE City = '${st.v}'\n` : ''}  ORDER BY OrderId\n  INTO TABLE @DATA(orders).`);
    };
    on(root, 'p', v => { st.p = v; draw(); }); $('select', root).addEventListener('change', e => { st.v = e.target.value; draw(); }); draw();
  };

  V.day4Hier = root => {
    let kind = 'pc'; const shut = new Set(), cu = D4.cube();
    const leaf = r => ({ id: r.id, label: r.title, amount: r.amount, kids: [] });
    const pc = p => D4.tree.filter(n => n.parent === p).sort((a, b) => a.id < b.id ? -1 : 1).map(n => { const kids = [...pc(n.id), ...cu.filter(r => n.titles.includes(r.title)).map(leaf)]; return { id: n.id, label: n.name, kids, amount: D4.sum(kids, k => k.amount) }; });
    const lv = () => [{ id: 'IN', label: 'India', lvl: 'Country', kids: D4.group(cu, r => r.city).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([c, r]) => ({ id: c, label: c, lvl: 'City', kids: D4.group(r, x => x.name).map(([n, x]) => ({ id: n, label: n, lvl: 'Customer', kids: [], amount: D4.sum(x, y => y.amount) })), amount: D4.sum(r, y => y.amount) })), amount: D4.sum(cu, y => y.amount) }];
    root.innerHTML = `<div>${seg('Kind of hierarchy', [['pc', 'Parent-child'], ['lv', 'Level-based']], kind, 'hk')}</div><div class="d4-two"><div class="panel d4-tree"></div><div class="d4-res"></div></div><p class="d4-say" role="status"></p>`;
    const item = n => { const has = n.kids.length, op = has && !shut.has(n.id), body = `<span>${esc(n.label)}${n.lvl ? ` <small>${n.lvl}</small>` : ''}</span><b>${m(n.amount)}</b>`; return `<li>${has ? `<button aria-expanded="${op}" data-k="${esc(n.id)}">${icon('chevron')}${body}</button>` : `<div>${body}</div>`}${op ? `<ul>${n.kids.map(item).join('')}</ul>` : ''}</li>`; };
    const draw = focus => {
      const p = kind === 'pc';
      $('.d4-tree', root).innerHTML = `<h4>Amount by ${p ? 'subject' : 'place'}</h4><ul>${(p ? pc('') : lv()).map(item).join('')}</ul>`;
      $$('[data-k]', root).forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; shut.has(k) ? shut.delete(k) : shut.add(k); draw(k); }));
      $('.d4-res', root).innerHTML = p ? grid(['node_id', 'parent_id', 'node_name'], D4.tree.map(n => [n.id, n.parent || '(empty)', n.name]), { data: true, caption: 'Stored as pairs of node and parent' }) : grid(['Country', 'City', 'Customer'], D4.sales().map(r => ['India', r.city, r.name]), { data: true, caption: 'Stored with one column for each level' });
      $('.d4-say', root).textContent = p ? 'Each row knows only its parent. The branch Development has three levels below the top, User experience has two. The amounts of the books are added up on the way to the top.' : 'Each level is a column. Every branch has exactly three levels: country, city, customer. The country is an example value, it is not a field of the Book Shop table.';
      if (focus) $(`[data-k="${focus}"]`, root).focus();
    };
    on(root, 'hk', v => { kind = v; shut.clear(); draw(); }); draw();
  };

  V.day4Curr = root => {
    const RATE = { EUR: [['20260101', 0.0110], ['20260701', 0.0105], ['20261201', 0.0100]], USD: [['20260101', 0.0120], ['20260701', 0.0118], ['20261201', 0.0115]] }, st = { c: 'EUR', d: '20261230' };
    root.innerHTML = `<div class="row">${field('Target currency', seg('Target currency', ['EUR', 'USD', 'GBP'], st.c, 'cc'))}${select('Exchange rate date', 'd', [['20260315', '2026-03-15'], ['20260715', '2026-07-15'], ['20261230', '2026-12-30']], st.d)}</div><div class="d4-two"><div class="d4-rates"></div><div class="d4-res"></div></div><p class="d4-say" role="status"></p>`;
    const draw = () => {
      const list = RATE[st.c] || [], hit = list.filter(r => r[0] <= st.d).pop(), rows = D4.sales();
      $('.d4-rates', root).innerHTML = grid(['Valid from', 'Rate for 1 INR'], list.map(([d, r]) => [D4.date(d), r.toFixed(4) + ' ' + st.c]), { data: true, num: [1], caption: 'Invented rates', mark: (r, i) => list[i] === hit ? 'hit' : '' });
      $('.d4-res', root).innerHTML = grid(['Customer', 'Amount INR', 'Amount ' + st.c], [...rows.map(r => [r.name, m(r.amount), hit ? m(r.amount * hit[1]) : null])], { data: true, num: [1, 2], caption: 'Converted totals' });
      $('.d4-say', root).textContent = hit ? `The conversion takes the newest rate that is not after ${D4.date(st.d)}: ${hit[1].toFixed(4)}. Another date gives another amount, although the order is the same.` : 'There is no rate for GBP. With the setting SET_TO_NULL the result is null. Without it, the read ends with an error.';
    };
    on(root, 'cc', v => { st.c = v; draw(); }); $('select', root).addEventListener('change', e => { st.d = e.target.value; draw(); }); draw();
  };

  V.day4Time = root => {
    let d = '20260115'; const H = D4.history;
    root.innerHTML = `<div>${field('Key date', seg('Key date', [['20260115', '2026-01-15'], ['20260331', '2026-03-31'], ['20260401', '2026-04-01'], ['20261230', '2026-12-30']], d, 'kd'))}</div><div class="d4-hist"></div><div class="d4-res"></div><p class="d4-say" role="status"></p>`;
    const draw = () => {
      const f = h => h.from <= d && h.to >= d, hit = id => H.find(h => h.id === id && f(h));
      $('.d4-hist', root).innerHTML = grid(['customer_id', 'valid_from', 'valid_to', 'city'], H.map(h => [h.id, D4.date(h.from), D4.date(h.to), h.city]), { data: true, caption: 'All periods', mark: (r, i) => f(H[i]) ? 'hit' : '' });
      $('.d4-res', root).innerHTML = grid(['Customer', 'City', 'Amount'], D4.sales().map(r => [r.name, hit(r.id).city, m(r.amount)]), { data: true, num: [2], caption: `Report for ${D4.date(d)}`, mark: r => r[0] === 'Ravi' ? 'chg' : '' });
      $('.d4-say', root).textContent = `On ${D4.date(d)} the valid row for Ravi says ${hit('0002').city}. The amounts stay the same, only the city in the report changes.`;
    };
    on(root, 'kd', v => { d = v; draw(); }); draw();
  };

  /* ---------- 6. knowledge check ---------- */
  const state = {};
  V.day4Quiz = (root, a = {}) => {
    /* ids: the questions of this round. Round 0 has all of them, later rounds only the ones that were wrong. */
    const set = a.set || 'd4Quiz', all = AV[set], topic = a.done || 'day4/check', bestKey = a.set ? 'best-' + set : 'best';
    const new_ = (ids = all.map((q, i) => i), round = 0) => ({ i: 0, pick: [], end: false, ids, round }); let quiz = state[set] = state[set] || new_();
    let Q = quiz.ids.map(i => all[i]); const begin = x => { quiz = state[set] = x; Q = quiz.ids.map(i => all[i]); draw(true); };
    const score = () => quiz.pick.filter((p, i) => p === Q[i].a).length;
    const again = () => begin(new_()), wrong = () => quiz.ids.filter((id, i) => quiz.pick[i] !== Q[i].a);
    const finish = () => {
      quiz.end = true; if (!quiz.round) D4.save(bestKey, Math.max(D4.saved()[bestKey] || 0, score()));
      AV.store.toggle('done', topic, true); AV.announce(`Finished. You have ${score()} of ${Q.length} right.`);
      AV.render({ keep: true }); const h = $('.d4-quiz h4'); if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'center' }); }
    };
    const draw = focus => {
      if (quiz.end) return result(focus);
      const q = Q[quiz.i], p = quiz.pick[quiz.i], done = p !== undefined, last = quiz.i === Q.length - 1;
      root.innerHTML = `<div class="d4-quiz"><p class="d4-qtop"><span>${quiz.round ? 'Correction: question' : 'Question'} ${quiz.i + 1} of ${Q.length}</span><span class="tag">${esc(q.area)}</span></p><div class="d4-prog" aria-hidden="true"><i style="width:${(quiz.i + (done ? 1 : 0)) / Q.length * 100}%"></i></div>
        <h4 tabindex="-1">${t(q.q)}</h4><div class="d4-opts" role="group" aria-label="Answers">${q.o.map((o, i) => { const c = done ? (i === q.a ? ' right' : i === p ? ' wrong' : ' rest') : ''; return `<button class="d4-opt${c}" data-i="${i}"${done ? ' disabled' : ''}><i>${'ABCD'[i]}</i><span>${t(o)}</span>${done && i === q.a ? `<em>${icon('check')}Right answer</em>` : done && i === p ? `<em>${icon('close')}Your answer</em>` : ''}</button>`; }).join('')}</div>
        ${done ? `<div class="note ${p === q.a ? 'rule' : 'warn'} d4-fb" tabindex="-1">${icon(p === q.a ? 'check' : 'warn')}<div><p class="nt">${p === q.a ? 'Correct' : 'Not correct'}</p>${p === q.a ? '' : `<p><strong>Your answer ${'ABCD'[p]}:</strong> ${t(q.why[p])}</p>`}<p><strong>Why ${'ABCD'[q.a]} is right:</strong> ${t(q.why[q.a])}</p></div></div><div><button class="btn primary" data-next>${last ? 'Show my result' : 'Next question'}</button></div>` : ''}</div>`;
      $$('[data-i]', root).forEach(b => b.addEventListener('click', () => { quiz.pick[quiz.i] = +b.dataset.i; draw(); $('.d4-fb', root).focus(); }));
      const n = $('[data-next]', root); if (n) n.addEventListener('click', () => { if (last) finish(); else { quiz.i++; draw(true); } });
      if (focus) $('h4', root).focus({ preventScroll: true });
    };
    const result = focus => {
      const s = score(), weak = D4.group(Q.map((q, i) => ({ q, i })).filter(x => quiz.pick[x.i] !== x.q.a), x => x.q.area);
      root.innerHTML = `<div class="d4-quiz"><h4 tabindex="-1">${quiz.round ? 'Correction' : 'Your result'}: ${s} of ${Q.length}</h4><p>${s === Q.length ? (quiz.round ? 'All mistakes are corrected. Well done.' : 'All answers are right. Well done.') : s >= Q.length * .7 ? 'A good result. Read the topics below once more.' : 'Read the topics below again, then retry.'} The topic is marked as done. Your best first try in this browser: ${D4.saved()[bestKey] || 0} of ${all.length}.</p>
        ${weak.length ? `<div class="panel"><h4>Weak topics</h4><ul class="dots">${weak.map(([a, x]) => `<li><strong>${esc(a)}</strong>: ${x.length} wrong. Read again: ${[...new Set(x.map(y => y.q.link))].map(l => `<a href="#/learn/${l}">${esc(anchor(l))}</a>`).join(', ')}</li>`).join('')}</ul></div>` : ''}
        ${grid(['Question', 'Topic', 'Your answer', 'Right answer', 'Result'], Q.map((q, i) => [String(quiz.ids[i] + 1), q.area, 'ABCD'[quiz.pick[i]], 'ABCD'[q.a], quiz.pick[i] === q.a ? 'right' : 'wrong']), { caption: 'All answers', mark: (r, i) => quiz.pick[i] === Q[i].a ? 'hit' : 'miss' })}<div class="row mid">${weak.length ? `<button class="btn primary" data-fix>${icon('check')}<span>Correct the wrong ${weak.length === 1 && wrong().length === 1 ? 'answer' : 'answers'} (${wrong().length})</span></button>` : ''}<button class="btn${weak.length ? '' : ' primary'}" data-again>${icon('reset')}<span>Try all again</span></button></div></div>`;
      $('[data-again]', root).addEventListener('click', again); const fix = $('[data-fix]', root); if (fix) fix.addEventListener('click', () => begin(new_(wrong(), quiz.round + 1))); if (focus) $('h4', root).focus();
    };
    const anchor = l => { const [k, s] = l.split('?s='), h = AV.topics[k].blocks.find(b => b.k === 'h' && b.id === s); return h ? h.text : AV.topics[k].title; };
    draw();
  };
})();
