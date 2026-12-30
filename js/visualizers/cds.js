/* Visualizers for CDS fundamentals */
(() => {
  const { $, $$, t, esc, icon, grid, shop } = AV, m = shop.money;
  const src = (s, lang) => `<pre class="mini big" tabindex="0">${AV.highlightLines(AV.suffix(s), lang || 'cds').join('\n')}</pre>`;
  AV.vizSrc = src;

  AV.viz.cdsPipeline = root => {
    const F = [['client', '', '', 'The client is not listed in the view. CDS uses the client you are logged on to.'], ['customer_id', 'CustomerId', 'customer-CustomerId', 'The key field stays the key and gets a readable name.'], ['customer_name', 'CustomerName', 'customer-CustomerName', 'Only the name changes. The text is the same.'], ['city', 'City', 'customer-City', 'The program sees `City`. It does not need to know the table field.']]; let cur = 2;
    const vals = shop.customers.map(c => ['100', c.id, c.name, c.city]);
    const draw = f => {
      const x = F[cur];
      root.innerHTML = `<div class="pipe"><div class="pcol tab"><h4>Database table</h4><p class="mono">${esc(AV.suffix('zd3_cust_00'))}</p>${F.map((r, i) => `<button type="button" class="prow" data-i="${i}" aria-pressed="${i === cur}">${r[0]}</button>`).join('')}</div>
        <div class="pcol cdsc"><h4>CDS view entity</h4><p class="mono">${esc(AV.suffix('ZD3_I_CUSTOMER_00'))}</p>${F.map((r, i) => r[1] ? `<button type="button" class="prow" data-i="${i}" aria-pressed="${i === cur}">${r[1]}</button>` : '<span class="prow gone">not in the view</span>').join('')}</div>
        <div class="pcol abapc"><h4>Consumer</h4><p class="mono">ABAP, Fiori, reports</p>${F.map((r, i) => r[2] ? `<button type="button" class="prow" data-i="${i}" aria-pressed="${i === cur}">${r[2]}</button>` : '<span class="prow gone">not visible</span>').join('')}</div></div>
        <div class="panel" aria-live="polite"><h4>${x[1] ? `${x[0]} becomes ${x[1]}` : 'client'}</h4>${x[1] ? src(`${cur === 1 ? 'key ' : ''}${x[0]} as ${x[1]}`) : ''}<p>${t(x[3])}</p><p>Values: ${vals.map(v => `<code>${v[cur]}</code>`).join(' ')}</p></div>`;
      $$('[data-i]', root).forEach(b => b.addEventListener('click', () => { const col = $$('.pcol', root).indexOf(b.closest('.pcol')); cur = +b.dataset.i; draw(col); }));
      if (f !== undefined) { const b = $(`[data-i="${cur}"]`, $$('.pcol', root)[f]); if (b) b.focus(); }
    };
    draw();
  };

  AV.viz.pushdown = root => {
    const N = [6, 1000, 100000, 10000000]; let i = 2;
    root.innerHTML = `<div class="row mid"><label for="pd">Orders in the table: <b data-n></b></label><input id="pd" type="range" min="0" max="3" value="${i}"></div><div data-o></div>`;
    const draw = () => {
      const n = N[i], c = i ? Math.min(n / 10, 50000) : 3, f = x => x.toLocaleString('en-US'), w = Math.max(.6, c / n * 100);
      $('[data-n]', root).textContent = f(n);
      $('[data-o]', root).innerHTML = `<div class="cols">${[['Without pushdown', '`SELECT *`, then a loop in ABAP adds the amounts.', n, 100, 'ABAP adds up ' + f(n) + ' rows.'], ['With pushdown', 'A CDS view with `sum( )` and `group by`.', c, w, 'SAP HANA adds up. ABAP only shows the result.']].map(x => `<div class="panel"><h4>${x[0]}</h4><p>${t(x[1])}</p><p>Rows sent to the program: <strong>${f(x[2])}</strong></p><div class="barm"><i style="width:${x[3]}%"></i></div><p class="muted">${x[4]}</p></div>`).join('')}</div><p class="muted" aria-live="polite">${i ? `Assumed for this picture: ${f(c)} different customers.` : 'The real Book Shop: 6 orders and 3 customers.'} The bar shows the number of rows, not a measured time.</p>`;
    };
    $('#pd', root).addEventListener('input', e => { i = +e.target.value; draw(); }); draw();
  };

  AV.viz.viewBuilder = root => {
    const F = { order_id: ['OrderId', o => o.id, 'key '], customer_id: ['CustomerId', o => o.cust, ''], book_title: ['BookTitle', o => o.title, ''], quantity: ['Quantity', o => String(o.qty), '', 1], price: ['Price', o => m(o.price), '', 1], amount: ['Amount', o => m(shop.amount(o)), '', 1], order_status: ['OrderStatus', o => o.status, ''] };
    const W = { none: ['No filter', '', () => true], act: ['Without cancelled', "where order_status <> 'C'", o => o.status !== 'C'], c1: ['Customer 0001', "where customer_id = '0001'", o => o.cust === '0001'], big: ['Price above 300', 'where price > 300', o => o.price > 300] };
    const s = { on: { order_id: 1, customer_id: 1, book_title: 1 }, alias: true, distinct: false, where: 'none' };
    root.innerHTML = `<div class="cols"><div class="stack"><fieldset class="checks"><legend>Elements</legend>${Object.keys(F).map(k => `<label><input type="checkbox" data-f="${k}"${s.on[k] ? ' checked' : ''}> ${k === 'amount' ? 'quantity * price' : k}</label>`).join('')}</fieldset>
      <fieldset class="checks"><legend>Options</legend><label><input type="checkbox" data-o="alias" checked> Aliases</label><label><input type="checkbox" data-o="distinct"> distinct</label></fieldset>
      <label class="field"><span>Condition</span><select class="input" data-w>${Object.entries(W).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label></div><div data-code></div></div><div data-out class="stack"></div>`;
    const draw = () => {
      const ks = Object.keys(F).filter(k => s.on[k]), al = k => s.alias || k === 'amount' ? F[k][0] : k;
      const exp = k => k === 'amount' ? 'quantity * price' : k, pad = Math.max(0, ...ks.map(k => exp(k).length));
      const keyOn = s.on.order_id;
      const code = `define view entity ZD3_I_ORDERTEST_00\n  as select ${s.distinct ? 'distinct ' : ''}from zd3_order_00\n{\n${ks.map((k, i) => `  ${k === 'order_id' ? 'key ' : keyOn ? '    ' : ''}${al(k) === k ? exp(k) : exp(k).padEnd(pad) + ' as ' + al(k)}${i < ks.length - 1 ? ',' : ''}`).join('\n')}\n}${W[s.where][1] ? '\n' + W[s.where][1] : ''}`;
      let rows = shop.orders.filter(W[s.where][2]).map(o => ks.map(k => F[k][1](o))); const before = rows.length;
      if (s.distinct) rows = [...new Map(rows.map(r => [r.join('|'), r])).values()];
      $('[data-code]', root).innerHTML = ks.length ? src(code) : '<p class="note warn">A view needs at least one element.</p>';
      $('[data-out]', root).innerHTML = ks.length ? grid(ks.map(al), rows, { data: true, num: ks.map((k, i) => F[k][3] ? i : -1).filter(i => i >= 0), caption: 'Data preview' }) + `<p aria-live="polite">${rows.length} rows.${s.distinct ? before > rows.length ? ` DISTINCT removed ${before - rows.length} equal ${before - rows.length === 1 ? 'row' : 'rows'}.` : ' DISTINCT removed nothing, because every row is different.' : ''}${s.alias ? '' : ' Without aliases the columns have the names of the table fields. The calculated element always needs a name.'}${keyOn ? '' : ' Without a key element, tools cannot identify a row.'}</p>` : '';
    };
    $$('[data-f]', root).forEach(c => c.addEventListener('change', () => { if (c.checked) s.on[c.dataset.f] = 1; else delete s.on[c.dataset.f]; draw(); }));
    $$('[data-o]', root).forEach(c => c.addEventListener('change', () => { s[c.dataset.o] = c.checked; draw(); })); $('[data-w]', root).addEventListener('change', e => { s.where = e.target.value; draw(); }); draw();
  };
})();
