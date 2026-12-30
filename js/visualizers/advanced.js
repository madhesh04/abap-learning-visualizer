/* Visualizers for advanced CDS, associations and extensions. Results are calculated from AV.shop. */
(() => {
  const { $, $$, t, esc, icon, grid, shop: S, vizSrc: src } = AV, m = S.money, all = S.orders, act = S.active(), nm = o => S.customer(o.cust).name;
  const seg = (root, label, opts, val, name, cb) => { AV.onSegmented(root, name, cb); };
  const sel = (label, opts, val, name) => `<label class="field"><span>${label}</span><select class="input" data-s="${name}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select></label>`;
  /* controls + output area; draw() fills [data-o] */
  const lab = (root, controls, draw, st) => {
    root.innerHTML = controls + '<div data-o class="stack"></div>'; const run = () => { $('[data-o]', root).innerHTML = draw(); };
    $$('[data-seg-name]', root).forEach(g => AV.onSegmented(root, g.dataset.segName, v => { st[g.dataset.segName] = v; run(); }));
    $$('[data-s]', root).forEach(e => e.addEventListener('change', () => { st[e.dataset.s] = e.value; run(); }));
    $$('[data-i]', root).forEach(e => e.addEventListener('input', () => { st[e.dataset.i] = e.value; run(); }));
    $$('[data-c]', root).forEach(e => e.addEventListener('change', () => { st[e.dataset.c] = e.checked; run(); })); run();
  };
  const plural = n => `${n} ${n === 1 ? 'row' : 'rows'}`;
  const live = h => `<p aria-live="polite">${h}</p>`, chk = (name, label, on) => `<label><input type="checkbox" data-c="${name}"${on ? ' checked' : ''}> ${label}</label>`;

  AV.viz.joinLab = root => {
    const st = { j: 'left' }, L = [...all.slice(0, 4).map(o => [o.id, o.cust, o.title]), ['001007', '0099', 'Lost Order']], R = [...S.customers.map(c => [c.id, c.name]), ['0004', 'Kiran']];
    const K = { inner: ['Inner join', 'inner join zd3_cust_00 as Cust\n    on Cust.customer_id = Ord.customer_id', 'Only pairs. The lost order and Kiran are missing.'], left: ['Left outer join', 'left outer join zd3_cust_00 as Cust\n    on Cust.customer_id = Ord.customer_id', 'Every order is there. The lost order has null instead of a name. Kiran is missing.'], right: ['Right outer join', 'right outer join zd3_cust_00 as Cust\n    on Cust.customer_id = Ord.customer_id', 'Every customer is there. Kiran has null in the order fields. The lost order is missing.'], cross: ['Cross join', 'cross join zd3_cust_00 as Cust', `Every order with every customer: ${L.length} times ${R.length} rows. There is no condition, so the pairs have no meaning.`] };
    lab(root, AV.segmented('Join type', Object.entries(K).map(([k, v]) => [k, v[0]]), st.j, 'j'), () => {
      const j = st.j, pair = o => R.find(c => c[0] === o[1]); let rows = [];
      if (j === 'cross') L.forEach(o => R.forEach(c => rows.push([o[0], o[2], c[0], c[1]])));
      else { L.forEach(o => { const c = pair(o); if (c) rows.push([o[0], o[2], ...c]); else if (j === 'left') rows.push([o[0], o[2], null, null]); }); if (j === 'right') R.forEach(c => { if (!L.some(o => o[1] === c[0])) rows.push([null, null, ...c]); }); }
      const lk = o => j === 'cross' || j === 'left' || pair(o), rk = c => j === 'cross' || j === 'right' || L.some(o => o[1] === c[0]);
      const venn = `<svg class="venn" viewBox="0 0 220 134" role="img" aria-label="${K[j][0]}"><defs><clipPath id="vl"><circle cx="82" cy="78" r="50"/></clipPath></defs><circle cx="82" cy="78" r="50" fill="${j === 'left' || j === 'cross' ? 'var(--ok)' : 'var(--surface)'}" fill-opacity=".35" stroke="var(--tab)" stroke-width="2"/><circle cx="138" cy="78" r="50" fill="${j === 'right' || j === 'cross' ? 'var(--ok)' : 'var(--surface)'}" fill-opacity=".35" stroke="var(--tab)" stroke-width="2"/><circle cx="138" cy="78" r="50" clip-path="url(#vl)" fill="var(--ok)" fill-opacity=".45"/><text x="68" y="14" text-anchor="middle" fill="var(--ink)" font-size="14">orders</text><text x="154" y="14" text-anchor="middle" fill="var(--ink)" font-size="14">customers</text></svg>`;
      return `<div class="cols"><div>${src(`as select from zd3_order_00 as Ord\n  ${K[j][1]}`)}</div><div>${j === 'cross' ? '<p>A cross join has no condition, so a picture with circles does not fit here.</p>' : venn}</div></div>
        <div class="cols">${grid(['order_id', 'customer_id', 'book_title'], L, { data: true, caption: 'Left: orders', mark: r => lk(r) ? 'hit' : 'off' })}${grid(['customer_id', 'customer_name'], R, { data: true, caption: 'Right: customers', mark: r => rk(r) ? 'hit' : 'off' })}</div>
        ${grid(['OrderId', 'BookTitle', 'CustomerId', 'CustomerName'], rows, { data: true, caption: `Result: ${rows.length} rows` })}${live(K[j][2])}`;
    }, st);
  };

  AV.viz.calcLab = root => {
    const st = { q: 3, p: 300, d: 10 }, n = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0)), inp = (k, l, max, step) => `<label class="field"><span>${l}</span><input class="input" type="number" data-i="${k}" min="0" max="${max}" step="${step}" value="${st[k]}" style="width:8rem"></label>`;
    lab(root, `<div class="row">${inp('q', 'quantity', 999, 1)}${inp('p', 'price', 99999, '0.01')}${inp('d', 'discount in %', 100, 1)}</div>`, () => {
      const q = Math.floor(n(st.q, 0, 999)), p = Math.round(n(st.p, 0, 99999) * 100) / 100, d = n(st.d, 0, 100), a = q * p, x = a * (100 - d) / 100, r = Math.round((x + Number.EPSILON) * 100) / 100;
      return grid(['Element', 'Calculation', 'Result'], [['`Amount`', `\`quantity * price\` = ${q} * ${m(p)}`, m(a)], ['`Discounted`', `\`quantity * price * ( 100 - ${d} ) / 100\`, a DECFLOAT34`, String(+x.toFixed(6))], ['`DiscountedRounded`', '`cast( ... as abap.dec( 15, 2 ) )`', m(r)]], { num: [2] }) + live(`${q} copies at ${m(p)} cost <strong>${m(a)}</strong>, with ${d} percent discount <strong>${m(r)}</strong>.`);
    }, st);
  };

  AV.viz.caseLab = root => {
    const st = { v: 'N', e: true }, W = [['N', 'New'], ['S', 'Shipped'], ['C', 'Cancelled']];
    lab(root, `<div class="row mid">${AV.segmented('order_status', [['N', 'N'], ['S', 'S'], ['C', 'C'], ['X', 'X (not defined)']], 'N', 'v')}<div class="checks">${chk('e', 'with else', true)}</div></div>`, () => {
      const i = W.findIndex(w => w[0] === st.v), hit = i < 0 ? 3 : i;
      const L = [`case Ord.order_status`, ...W.map(w => `  when '${w[0]}' then '${w[1]}'`), ...(st.e ? ["  else 'Unknown'"] : []), 'end as StatusText'];
      const on = i >= 0 ? i + 1 : st.e ? 4 : -1, res = i >= 0 ? W[i][1] : st.e ? 'Unknown' : null, hl = AV.highlightLines(L.join('\n'), 'cds');
      return `<ol class="stmts code-steps">${hl.map((l, k) => `<li class="${k === on ? 'hitl' : k > 0 && k < on || (on < 0 && k > 0 && k < 4) ? 'done' : ''}"><code>${l}</code><span>${k === on ? 'matches' : k > 0 && (k < on || on < 0) && k < 4 ? 'no match' : ''}</span></li>`).join('')}</ol>${live(`<code>${esc(st.v)}</code> becomes ${res === null ? '<strong>null</strong>. No line matched, and there is no else. ABAP shows an empty field' : `<strong>${res}</strong>`}.`)}`;
    }, st);
  };

  AV.viz.aggLab = root => {
    const st = { g: 'cust', f: 'sum', c: false, h: false }, A = o => S.amount(o);
    const FN = { sum: ['sum( quantity * price )', r => r.reduce((a, o) => a + A(o), 0)], count: ['count( * )', r => r.length], min: ['min( quantity * price )', r => Math.min(...r.map(A))], max: ['max( quantity * price )', r => Math.max(...r.map(A))], avg: ['avg( quantity * price as abap.dec( 15, 2 ) )', r => r.reduce((a, o) => a + A(o), 0) / r.length] };
    const GR = { cust: ['customer_id', 'CustomerId', o => o.cust], status: ['order_status', 'OrderStatus', o => o.status], none: [null, null, () => ''] };
    lab(root, `<div class="row">${sel('Function', [['sum', 'SUM'], ['count', 'COUNT'], ['min', 'MIN'], ['max', 'MAX'], ['avg', 'AVG']], 'sum', 'f')}${sel('Group by', [['cust', 'Customer'], ['status', 'Status'], ['none', 'No grouping, one total']], 'cust', 'g')}<div class="checks">${chk('c', "where order_status &lt;&gt; 'C'", false)}${chk('h', 'having sum( ... ) &gt; 1000', false)}</div></div>`, () => {
      const g = GR[st.g], fn = FN[st.f], base = st.c ? act : all, keys = [...new Set(base.map(g[2]))].sort(), sums = k => FN.sum[1](base.filter(o => g[2](o) === k)), keep = keys.filter(k => !st.h || sums(k) > 1000), f = v => st.f === 'count' ? String(v) : m(v);
      const col = o => { const k = keys.indexOf(g[2](o)); return st.c && o.status === 'C' ? 'off' : keep.includes(g[2](o)) ? 'g' + k % 3 : 'off'; };
      const code = `define view entity ZD3_I_TOTALTEST_00\n  as select from zd3_order_00\n{\n${g[0] ? `  key ${g[0]} as ${g[1]},\n      ` : '  '}${fn[0]} as Result\n}${st.c ? "\nwhere order_status <> 'C'" : ''}${g[0] ? `\ngroup by ${g[0]}` : ''}${st.h ? '\nhaving sum( quantity * price ) > 1000' : ''}`;
      const rows = keep.map(k => { const r = base.filter(o => g[2](o) === k); return g[0] ? [k, f(fn[1](r))] : [f(fn[1](r))]; });
      return `<div class="cols">${grid(['order_id', 'customer_id', 'order_status', 'amount'], all.map(o => [o.id, o.cust, o.status, m(A(o))]), { data: true, num: [3], caption: 'Rows, coloured by group', mark: (r, i) => col(all[i]) })}<div class="stack">${src(code)}${grid(g[0] ? [g[1], 'Result'] : ['Result'], rows, { data: true, num: [g[0] ? 1 : 0], caption: 'Result', mark: (r, i) => 'g' + keys.indexOf(keep[i]) % 3 })}</div></div>${live(`${base.length} rows become ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}.${st.h && keep.length < keys.length ? ` HAVING removed ${keys.length - keep.length} ${keys.length - keep.length === 1 ? 'group' : 'groups'}.` : ''}`)}`;
    }, st);
  };

  AV.viz.filterLab = root => {
    const st = { w: '0' }, W = [["order_status <> 'C'", o => o.status !== 'C', 'Everything except cancelled orders.'], ["order_status = 'N' and quantity > 2", o => o.status === 'N' && o.qty > 2, 'Both conditions must be true.'], ["order_status = 'N' or order_status = 'S'", o => 'NS'.includes(o.status), 'One of the two is enough. In ABAP SQL you could write IN here.'], ["order_status = 'N' or order_status = 'S' and quantity > 2", o => o.status === 'N' || (o.status === 'S' && o.qty > 2), 'AND is evaluated first. New orders are always in the result, shipped orders only with more than 2 copies.'], ["order_status = 'S' and ( quantity > 2 or price > 300 )", o => o.status === 'S' && (o.qty > 2 || o.price > 300), 'Brackets first. In a view entity, WHERE must not begin with a bracket, so the simple condition stands in front.'], ['price between 300 and 350', o => o.price >= 300 && o.price <= 350, 'Both limits are included: 300 and 350 stay.'], ["book_title like 'ABAP%'", o => o.title.startsWith('ABAP'), 'Titles that start with ABAP.'], ["not customer_id = '0001'", o => o.cust !== '0001', 'The opposite of the condition.'], ['quantity * price >= 900', o => S.amount(o) >= 900, 'A calculation in the condition. The alias Amount cannot be used here.'], ['price is initial', o => !o.price, 'No price is 0, so the result is empty.']];
    lab(root, sel('where', W.map((w, i) => [String(i), w[0]]), '0', 'w'), () => {
      const w = W[+st.w], n = all.filter(w[1]).length;
      return src('where ' + w[0]) + grid(['order_id', 'customer_id', 'book_title', 'quantity', 'price', 'order_status'], all.map(o => [o.id, o.cust, o.title, String(o.qty), m(o.price), o.status]), { data: true, num: [3, 4], mark: (r, i) => w[1](all[i]) ? 'hit' : 'off' }) + live(`<strong>${n} of ${all.length} rows.</strong> ${t(w[2])}`);
    }, st);
  };

  AV.viz.paramLab = root => {
    const st = { c: '0001' };
    lab(root, sel('p_customer', [...S.customers.map(c => [c.id, `${c.id} ${c.name}`]), ['0004', '0004 (does not exist)']], '0001', 'c'), () => {
      const r = all.filter(o => o.cust === st.c);
      return src(`SELECT * FROM ZD3_I_CUSTORDERS_00( p_customer = '${st.c}' )\n  INTO TABLE @DATA(orders).`, 'abap') + grid(['OrderId', 'BookTitle', 'Amount'], r.map(o => [o.id, o.title, m(S.amount(o))]), { data: true, num: [2] }) + live(r.length ? `${plural(r.length)}. The condition in the view became <code>customer_id = '${st.c}'</code>.` : 'No rows and no error: <code>sy-subrc</code> is 4.');
    }, st);
  };

  AV.viz.unionLab = root => {
    const st = { u: 'union' }, A = all.filter(o => o.status === 'N').map(o => o.cust), B = all.filter(o => o.status === 'S').map(o => o.cust);
    lab(root, AV.segmented('Operator', [['union', 'union'], ['union all', 'union all']], 'union', 'u'), () => {
      const every = [...A.map(x => [x, 0]), ...B.map(x => [x, 1])], res = st.u === 'union' ? [...new Set(every.map(x => x[0]))].map(x => [x]) : every.map(x => [x[0]]);
      return `<div class="cols">${src("select from zd3_order_00 {\n  key customer_id as CustomerId\n} where order_status = 'N'")}${src("select from zd3_order_00 {\n  key customer_id as CustomerId\n} where order_status = 'S'")}</div><div class="cols3">${grid(['CustomerId'], A.map(x => [x]), { data: true, caption: 'New orders', mark: () => 'g0' })}${grid(['CustomerId'], B.map(x => [x]), { data: true, caption: 'Shipped orders', mark: () => 'g1' })}${grid(['CustomerId'], res, { data: true, caption: st.u, mark: (r, i) => st.u === 'union' ? 'hit' : 'g' + every[i][1] })}</div>${live(st.u === 'union' ? `${every.length} rows go in, ${res.length} come out. Every customer appears once, even within one list.` : `${every.length} rows go in and ${res.length} come out. Nothing is removed.`)}`;
    }, st);
  };

  AV.viz.moneyLab = root => {
    const st = { c: 'INR' }, D = { INR: 2, USD: 2, JPY: 0, KWD: 3 };
    lab(root, AV.segmented('Currency', Object.keys(D), 'INR', 'c'), () => {
      const d = D[st.c], v = 1250 * 10 ** (2 - d);
      return grid(['Stored in the CURR field', 'Currency key', 'Decimals of this currency', 'Real amount'], [['1250.00', st.c, String(d), `**${v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })} ${st.c}**`]]) + live(d === 2 ? 'Two decimals: the stored number and the real amount look the same.' : `A CURR field with two decimals always stores two digits after the point. ${st.c} has ${d} decimals, so the same digits mean a different amount. Without the currency key, a program would show a wrong value.`);
    }, st);
  };

  AV.viz.dclLab = root => {
    const st = { u: 'mumbai', r: true, a: '#CHECK' }, U = { trainer: ['Trainer', S.customers.map(c => c.city)], mumbai: ['Clerk in Mumbai', ['Mumbai']], new: ['New user without roles', []] };
    lab(root, `<div class="row">${sel('User', Object.entries(U).map(([k, v]) => [k, v[0]]), 'mumbai', 'u')}${sel('@AccessControl.authorizationCheck', ['#CHECK', '#NOT_REQUIRED', '#MANDATORY', '#NOT_ALLOWED'], '#CHECK', 'a')}<div class="checks">${chk('r', 'CDS role exists', true)}</div></div>`, () => {
      const u = U[st.u], err = !st.r && st.a === '#MANDATORY', filt = st.r && st.a !== '#NOT_ALLOWED', ok = c => !filt || u[1].includes(c.city);
      const msg = err ? 'Runtime error: the view demands a role, but none exists.' : filt ? `The role adds a condition for each user. Cities of this user: ${u[1].join(', ') || 'none'}.` : st.a === '#NOT_ALLOWED' ? 'Access control is switched off for this view. Everybody sees everything.' : `There is no role, so nothing is filtered.${st.a === '#CHECK' ? ' Eclipse shows a warning, but the program runs.' : ''}`;
      return (err ? '<p class="tag bad" style="justify-self:start">No result</p>' : grid(['CustomerId', 'CustomerName', 'City'], S.customers.map(c => [c.id, c.name, c.city]), { data: true, caption: `${u[0]} reads \`ZD3_I_CUSTOMER_00\``, mark: (r, i) => ok(S.customers[i]) ? 'hit' : 'off' })) + live(`<strong>${plural(err ? 0 : S.customers.filter(ok).length)}.</strong> ${msg}`);
    }, st);
  };

  AV.viz.layerLab = root => AV.nodeChain(root, [
    { id: 't', cls: 'tab', small: 'Database table', name: 'ZD3_ORDER_00', text: 'Stores the rows', title: 'Table', body: `<p>${t('Technical names, short codes, no logic. Applications should not read tables directly.')}</p>` },
    { id: 'i', cls: 'cdsc', small: 'Interface view', name: 'ZD3_I_ORDER_00', text: 'Meaning and logic', title: 'Interface view (I_)', body: `<p>${t('Readable names, `Amount`, `StatusText` and the association to the customer. Stable, because many views use it. In S/4HANA, SAP views such as `I_SalesOrder` are on this layer.')}</p>` },
    { id: 'c', cls: 'cdsc', small: 'Consumption or projection view', name: 'ZD3_C_ORDERAPP_00', text: 'Fields for one app', title: 'Consumption view (C_)', body: src('define view entity ZD3_C_ORDERAPP_00\n  as projection on ZD3_I_ORDER_00\n{\n  key OrderId,\n      CustomerName,\n      BookTitle,\n      Amount,\n      StatusText\n}') + '<p>Only what this app needs. It can change with the app and nobody else notices.</p>' },
    { id: 's', cls: 'dic', small: 'Service', name: 'OData service', text: 'Definition and binding', title: 'Service definition and binding', body: `<p>${t('The service definition lists the views to publish. The service binding makes them available as OData. See [Day 4](#/learn/day4/analytical).')}</p>` },
    { id: 'u', cls: 'abapc', small: 'User', name: 'Fiori app', text: 'List and detail page', title: 'Fiori elements app', body: '<p>Builds its pages from the UI annotations of the view and its metadata extension.</p>' }]);

  AV.viz.assocLab = root => {
    const st = { a: 'c', k: 0 };
    const A = { c: { from: ['ZD3_I_ORDER_00', 'Order view'], to: ['ZD3_I_CUSTOMER_00', 'Customer view'], n: '_Customer', card: '[0..1]', on: '$projection.CustomerId = _Customer.CustomerId', txt: 'One order has at most one customer.', src: act.slice(0, 3).map(o => [`Order ${o.id}`, o.cust]), h: ['CustomerId', 'CustomerName', 'City'], rows: k => S.customers.filter(c => c.id === k).map(c => [c.id, c.name, c.city]) },
      o: { from: ['ZD3_I_CUSTWITHORDERS_00', 'Customer view'], to: ['ZD3_I_ORDER_00', 'Order view'], n: '_Orders', card: '[0..*]', on: '$projection.CustomerId = _Orders.CustomerId', txt: 'One customer has any number of orders.', src: S.customers.map(c => [`Customer ${c.id} ${c.name}`, c.id]), h: ['OrderId', 'BookTitle', 'StatusText'], rows: k => act.filter(o => o.cust === k).map(o => [o.id, o.title, S.statusText[o.status]]) } };
    const draw = f => {
      const a = A[st.a], s = a.src[st.k];
      root.innerHTML = `${AV.segmented('Association', [['c', '_Customer: order to customer'], ['o', '_Orders: customer to orders']], st.a, 'as')}<div class="flow assoc"><div class="node cdsc"><small>Source entity</small><b>${esc(AV.suffix(a.from[0]))}</b><span>${a.from[1]}</span></div><span class="arr"><b>${a.n}</b>${icon('chevron')}<span>${a.card}</span></span><div class="node cdsc"><small>Target entity</small><b>${esc(AV.suffix(a.to[0]))}</b><span>${a.to[1]}</span></div></div>
        <dl class="kv"><dt>Join condition</dt><dd><code>${a.on}</code></dd><dt>Cardinality</dt><dd><code>${a.card}</code> ${a.txt}</dd></dl>
        <div class="cols"><div><p class="lbl">Example: start from</p><div class="pick">${a.src.map((x, i) => `<button type="button" class="prow" data-k="${i}" aria-pressed="${i === st.k}">${esc(x[0])}</button>`).join('')}</div></div><div aria-live="polite">${grid(a.h, a.rows(s[1]), { data: true, caption: `Rows reached with \`${a.n}\``, mark: () => 'hit' })}</div></div>`;
      AV.onSegmented(root, 'as', v => { st.a = v; st.k = 0; draw('[data-seg-name="as"] [aria-checked="true"]'); }); $$('[data-k]', root).forEach(b => b.addEventListener('click', () => { st.k = +b.dataset.k; draw(`[data-k="${st.k}"]`); })); if (f) $(f, root).focus();
    };
    draw();
  };

  AV.viz.cardLab = root => {
    const K = { '[0..1]': ['None or one', 'Order to customer', [['Order 001001', ['Asha']], ['Order 001007', []]], 'The customer might be missing, because the database does not check the foreign key. This is the safe choice for most to-one associations.'], '[1..1]': ['Exactly one', 'Order item to its order', [['Item 001 of 001001', ['Order 001001']], ['Item 002 of 001001', ['Order 001001']]], 'Use it only if a target row is guaranteed, for example between item and header.'], '[0..*]': ['Any number, also none', 'Customer to orders', [['Asha', ['001001', '001003']], ['Kiran', []]], 'Following it can give several rows. The usual choice for “has many”.'], '[1..*]': ['At least one', 'Invoice to its lines', [['Invoice 77', ['Line 1', 'Line 2']], ['Invoice 78', ['Line 1']]], 'For cases where an empty target makes no sense: an invoice without a line does not exist.'] }, st = { c: '[0..1]' };
    lab(root, AV.segmented('Cardinality', Object.keys(K), '[0..1]', 'c'), () => { const k = K[st.c]; return `<h4>${st.c} ${k[0]}. Example: ${k[1]}</h4><div class="links">${k[2].map(r => `<div><span class="node cdsc"><b>${r[0]}</b></span><span class="arr">${icon('chevron')}</span><span class="tg">${r[1].length ? r[1].map(x => `<span class="node tab"><b>${x}</b></span>`).join('') : '<span class="muted">no target row</span>'}</span></div>`).join('')}</div>${live(k[3])}`; }, st);
  };

  AV.viz.pathLab = root => {
    const cu = S.customers, O = c => act.filter(o => o.cust === c.id), st = { p: '0' };
    const P = [['Order to customer', '_Customer.City', ['OrderId', 'City'], act.map(o => [o.id, S.customer(o.cust).city]), act.length, 'orders', 'A to-one path. The number of rows stays the same.'],
      ['Customer to all orders', '_Orders.BookTitle', ['CustomerName', 'BookTitle'], cu.flatMap(c => O(c).map(o => [c.name, o.title])), cu.length, 'customers', 'A to-many path. A customer is repeated for each order.'],
      ['Customer to new orders', "_Orders[ StatusText = 'New' ].BookTitle", ['CustomerName', 'BookTitle'], cu.flatMap(c => { const r = O(c).filter(o => o.status === 'N'); return r.length ? r.map(o => [c.name, o.title]) : [[c.name, null]]; }), cu.length, 'customers', 'Only new orders are followed. Ravi has none and still appears, with null, because a path is a left outer join.'],
      ['The same with inner', "_Orders[ inner where StatusText = 'New' ].BookTitle", ['CustomerName', 'BookTitle'], cu.flatMap(c => O(c).filter(o => o.status === 'N').map(o => [c.name, o.title])), cu.length, 'customers', 'With `inner`, customers without a matching order are left out.']];
    lab(root, sel('Path', P.map((p, i) => [String(i), `${p[0]}: ${p[1]}`]), '0', 'p'), () => { const p = P[+st.p]; return src(p[1]) + grid(p[2], p[3], { data: true, caption: `${p[4]} ${p[5]} in, ${p[3].length} rows out` }) + live(t(p[6])); }, st);
  };

  AV.viz.demandLab = root => {
    const st = { f: 'own' };
    lab(root, AV.segmented('Fields read by the program', [['own', 'OrderId, BookTitle'], ['name', 'OrderId, CustomerName']], 'own', 'f'), () => {
      const n = st.f === 'name', b = (ti, tables, tx) => `<div class="panel"><h4>${ti}</h4><p>Tables that are read:</p><p>${tables.map(x => `<span class="tag ctx tab">${x}</span>`).join(' ')}</p><p class="muted">${tx}</p></div>`, O = AV.suffix('zd3_order_00'), C = AV.suffix('zd3_cust_00');
      return `<div class="cols">${b('View with a join', [O, C], n ? 'The join is needed and runs.' : 'The view says “join”, so the customer table belongs to every read. SAP HANA can sometimes leave it out, but you cannot rely on that.')}${b('View with an exposed association', n ? [O, C] : [O], n ? 'The program follows the association, so the join is added now.' : 'Nobody asked for a customer field. There is no join.')}</div>${live(n ? 'Both views do the same work.' : 'The association saves the work for the customer table.')}`;
    }, st);
  };

  AV.viz.compLab = root => {
    let gone = false; const items = [['001', 'ABAP Basics, 3 copies'], ['002', 'Gift wrap']];
    const draw = f => {
      const box = (cls, small, name, dead) => `<div class="node ${cls}${dead ? ' dead' : ''}"><small>${small}</small><b>${name}</b>${dead ? '<span>deleted</span>' : ''}</div>`;
      root.innerHTML = `<div class="cols"><div class="panel"><h4>Composition: order and items</h4>${box('cdsc', 'Parent', 'Order 001001', gone)}<div class="kids">${items.map(i => box('tab', 'Item ' + i[0], i[1], gone)).join('')}</div><p>${gone ? 'In a RAP application the items are deleted together with their order.' : 'The items are part of the order.'}</p></div>
        <div class="panel"><h4>Association: order and customer</h4>${box('cdsc', 'Source', 'Order 001001', gone)}<div class="kids">${box('tab', 'Target', 'Customer 0001 Asha', false)}</div><p>${gone ? 'The customer stays. Asha has other orders.' : 'The order only refers to the customer.'}</p></div></div>
        <div class="row"><button type="button" class="btn ${gone ? '' : 'danger'}" data-x>${gone ? icon('reset') + 'Bring the order back' : 'Delete order 001001'}</button></div>`;
      $('[data-x]', root).addEventListener('click', () => { gone = !gone; draw(1); AV.announce(gone ? 'Order and items deleted, customer stays' : 'Restored'); }); if (f) $('[data-x]', root).focus();
    };
    draw();
  };

  AV.viz.extendLab = root => {
    const st = { d: true, b: false };
    lab(root, `<div class="checks">${chk('d', 'Ord.order_date as OrderDate', true)}${chk('b', 'case ... end as IsBulkOrder', false)}</div>`, () => {
      const x = [st.d && 'OrderDate', st.b && 'IsBulkOrder'].filter(Boolean), items = [st.d && '  Ord.order_date as OrderDate', st.b && "  case when Ord.quantity >= 3 then 'X' else ' ' end as IsBulkOrder"].filter(Boolean);
      return `<div class="flow"><div class="node cdsc"><small>Original, unchanged</small><b>${esc(AV.suffix('ZD3_I_ORDER_00'))}</b></div><span class="arr">+</span><div class="node dic${x.length ? '' : ' dim'}"><small>Extension</small><b>${esc(AV.suffix('ZD3_X_ORDER_00'))}</b><span>${x.length} new ${x.length === 1 ? 'element' : 'elements'}</span></div></div>
        ${x.length ? src(`extend view entity ZD3_I_ORDER_00 with\n{\n${items.join(',\n')}\n}`) : '<p class="muted">No extension. The view has its original elements only.</p>'}
        ${grid(['OrderId', 'CustomerName', 'BookTitle', ...x], act.map(o => [o.id, nm(o), o.title, ...(st.d ? ['2026-12-30'] : []), ...(st.b ? [o.qty >= 3 ? 'X' : ''] : [])]), { data: true, caption: 'What users of `ZD3_I_ORDER_00` see' })}${live(x.length ? 'The new columns appear in the original view. Programs that read other fields notice nothing.' : 'Remove the extension, and the view is as before.')}`;
    }, st);
  };

  AV.viz.mdeLab = root => {
    const E = ['OrderId', 'CustomerName', 'BookTitle', 'Amount', 'StatusText'], V = { OrderId: o => o.id, CustomerName: nm, BookTitle: o => o.title, Amount: o => m(S.amount(o)), StatusText: o => S.statusText[o.status] };
    const L = { OrderId: 'Order', CustomerName: 'Customer', BookTitle: 'Book', Amount: 'Amount', StatusText: 'Status' }, st = {}; let cur = 0;
    const on = { OrderId: 'li', CustomerName: 'lsi', BookTitle: 'li', Amount: 'l', StatusText: 's' };
    root.innerHTML = `<div class="tablewrap"><table><thead><tr><th scope="col">Element</th><th scope="col">@UI.lineItem</th><th scope="col">@UI.selectionField</th><th scope="col">@UI.identification</th></tr></thead><tbody>${E.map(e => `<tr><td><code>${e}</code></td>${['l', 's', 'i'].map(k => `<td><input type="checkbox" class="cb" data-e="${e}" data-k="${k}" aria-label="${e}, ${{ l: 'lineItem', s: 'selectionField', i: 'identification' }[k]}"${on[e].includes(k) ? ' checked' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table></div><div data-o></div>`;
    const get = k => E.filter(e => $(`[data-e="${e}"][data-k="${k}"]`, root).checked);
    const draw = f => {
      const l = get('l'), s = get('s'), i = get('i'), o = act[cur];
      $('[data-o]', root).innerHTML = `<div class="fiori"><p class="fh">Orders <span class="tag">picture of a list report</span></p><div class="ff">${s.length ? s.map(e => `<span class="fld"><small>${L[e]}</small><i></i></span>`).join('') : '<p class="muted">No filter fields</p>'}</div>
        ${l.length ? `<div class="tablewrap"><table><thead><tr>${l.map(e => `<th scope="col"${e === 'Amount' ? ' class="num"' : ''}>${L[e]}</th>`).join('')}<th scope="col"><span class="sr">Open</span></th></tr></thead><tbody>${act.map((x, n) => `<tr class="${n === cur ? 'new' : ''}">${l.map(e => `<td${e === 'Amount' ? ' class="num"' : ''}>${esc(V[e](x))}</td>`).join('')}<td><button type="button" class="btn sm" data-r="${n}" aria-label="Show order ${x.id}">Details</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted pad">No element has @UI.lineItem, so the list has no columns.</p>'}
        <div class="fd"><p class="fh">Order ${o.id} <span class="tag">detail page</span></p>${i.length ? `<dl class="kv">${i.map(e => `<dt>${L[e]}</dt><dd>${esc(V[e](o))}</dd>`).join('')}</dl>` : '<p class="muted">No element has @UI.identification.</p>'}</div></div>`;
      $$('[data-r]', root).forEach(b => b.addEventListener('click', () => { cur = +b.dataset.r; draw(`[data-r="${cur}"]`); })); if (f) $(f, root).focus();
    };
    $$('.cb', root).forEach(c => c.addEventListener('change', () => draw())); draw();
  };
})();
