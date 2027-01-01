/* Calculation views: node pipeline, view type trainer, set operations, filter versus restricted column. */
(() => {
  const { $, $$, t, esc, grid } = AV, S = AV.shop, D4 = AV.d4, CV = AV.cv, V = AV.viz, m = S.money;
  const seg = AV.segmented, on = AV.onSegmented, { live, field, select, check, legend, pickList } = AV.d4ui;

  /* ---------- node pipeline ---------- */
  V.dayCvNodes = (root, a = {}) => {
    const st = { filter: true, join: 'left', by: 'cust', top: '0', node: 'join' };
    root.innerHTML = `${a.simple ? '' : `<div class="row">${field('Join type', seg('Join type', [['inner', 'Inner'], ['left', 'Left outer']], st.join, 'join'))}${field('Total for each', seg('Total for each', [['cust', 'Customer'], ['city', 'City']], st.by, 'by'))}${field('Rank node', seg('Rank node', [['0', 'Off'], ['1', 'Top 1'], ['2', 'Top 2']], st.top, 'top'))}</div>${check('filter', 'Filter in the projection: no cancelled orders (`order_status <> \'C\'`)', true)}`}
      <div class="cv-canvas" role="group" aria-label="Nodes of the calculation view"></div><p class="d4-say" role="status"></p><div class="d4-res"></div><div class="d4-code"></div>`;
    const canvas = $('.cv-canvas', root);
    const data = () => {
      const src = [...S.orders, ...(a.simple ? [] : [D4.demoOrder])], ord = src.filter(o => !st.filter || o.status !== 'C').map(o => ({ ...o, amount: o.qty * o.price }));
      const join = ord.map(o => ({ o, c: S.customers.find(c => c.id === o.cust) || null })).filter(x => x.c || st.join === 'left');
      const key = x => st.by === 'cust' ? (x.c ? x.c.name : null) : (x.c ? x.c.city : null);
      const agg = D4.group(join, key).map(([k, r]) => ({ k, n: r.length, sum: D4.sum(r, x => x.o.amount) })).sort((p, q) => q.sum - p.sum);
      return { src, ord, join, agg, rank: agg.slice(0, +st.top || agg.length) };
    };
    const draw = say => {
      const d = data(), K = st.by === 'cust' ? 'CUSTOMER_NAME' : 'CITY', el = st.by === 'cust' ? 'Cust.customer_name as CustomerName' : 'Cust.city as City', fld = st.by === 'cust' ? 'Cust.customer_name' : 'Cust.city';
      const nodes = {
        sem: ['Semantics', 'labels and measures', d.rank.length], rank: ['Rank', `top ${st.top}`, d.rank.length], agg: ['Aggregation', `sum for each ${st.by === 'cust' ? 'customer' : 'city'}`, d.agg.length], join: ['Join', st.join === 'left' ? 'left outer' : 'inner', d.join.length],
        po: ['Projection', 'orders', d.ord.length], pc: ['Projection', 'customers', S.customers.length], to: ['Table', 'ZD3_ORDER_00', d.src.length], tc: ['Table', 'ZD3_CUST_00', S.customers.length]
      };
      if (st.top === '0') { delete nodes.rank; if (st.node === 'rank') st.node = 'agg'; }
      const had = document.activeElement && canvas.contains(document.activeElement) ? document.activeElement.dataset.k : null;
      const btn = k => `<button class="cv-node cv-${k}" data-k="${k}" aria-pressed="${st.node === k}"><b>${nodes[k][0]}</b><span>${esc(AV.suffix(nodes[k][1]))}</span><small>${nodes[k][2]} ${nodes[k][2] === 1 ? 'row' : 'rows'}</small></button>`;
      canvas.innerHTML = [['sem'], ...(nodes.rank ? [['rank']] : []), ['agg'], ['join'], ['po', 'pc'], ['to', 'tc']].map(r => `<div class="cv-row">${r.map(btn).join('')}</div>`).join('<div class="cv-up" aria-hidden="true"></div>');
      $$('button', canvas).forEach(b => b.addEventListener('click', () => { st.node = b.dataset.k; draw(true); }));
      if (had) { const b = $(`[data-k="${had}"]`, canvas); if (b) b.focus(); }
      const ordRow = o => [o.id, o.cust, String(o.qty), m(o.price), m(o.amount)], oh = ['ORDER_ID', 'CUSTOMER_ID', 'QUANTITY', 'PRICE', 'AMOUNT'];
      const lost = d.ord.length - d.join.length, nul = d.join.filter(x => !x.c).length, total = rows => grid([K, 'AMOUNT'], rows.map(x => [x.k, m(x.sum)]), { data: true, num: [1], caption: 'Output of the node' });
      const view = `define view entity ZCV_SALES\n  as select from   zd3_order_00 as Ord\n    ${st.join === 'left' ? 'left outer join' : 'inner join'} zd3_cust_00 as Cust`;
      const X = {
        to: ['The source table with all columns and all rows. The view reads it and never changes it.', grid(['ORDER_ID', 'CUSTOMER_ID', 'BOOK_TITLE', 'STATUS'], d.src.map(o => [o.id, o.cust, o.title, o.status]), { data: true, caption: 'Table `ZD3_ORDER_00`', mark: (r, i) => st.filter && d.src[i].status === 'C' ? 'miss' : '' }), 'as select from zd3_order_00'],
        tc: ['The customer table. It is the second source.', grid(['CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'], S.customers.map(c => [c.id, c.name, c.city]), { data: true, caption: 'Table `ZD3_CUST_00`' }), 'as select from zd3_cust_00'],
        po: [`The projection passes on only the columns that the view needs, and adds the **calculated column** AMOUNT. ${st.filter ? `The filter removes **${d.src.length - d.ord.length}** cancelled order.` : 'There is no filter, so the cancelled order is still inside.'}`, grid(oh, d.ord.map(ordRow), { data: true, num: [2, 3, 4], caption: 'Output of the node' }), `{\n  key order_id         as OrderId,\n      customer_id      as CustomerId,\n      quantity * price as Amount\n}${st.filter ? "\nwhere order_status <> 'C'" : ''}`],
        pc: ['This projection takes three columns of the customer table. No filter is needed.', grid(['CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'], S.customers.map(c => [c.id, c.name, c.city]), { data: true, caption: 'Output of the node' }), '{\n  key customer_id   as CustomerId,\n      customer_name as CustomerName,\n      city          as City\n}'],
        join: [a.simple ? 'The join puts the name and the city of the customer next to each order.' : st.join === 'left' ? `Every order stays. **${nul}** order has no customer, so its name and city are null.` : `**${lost}** order has no customer, so the inner join drops it. The totals above do not contain it.`, grid(['ORDER_ID', 'CUSTOMER_NAME', 'CITY', 'AMOUNT'], d.join.map(x => [x.o.id, x.c ? x.c.name : null, x.c ? x.c.city : null, m(x.o.amount)]), { data: true, num: [3], caption: 'Output of the node', mark: (r, i) => d.join[i].c ? '' : 'miss' }), `  as select from   zd3_order_00 as Ord\n    ${st.join === 'left' ? 'left outer join' : 'inner join'} zd3_cust_00 as Cust\n      on Cust.customer_id = Ord.customer_id`],
        agg: [`The aggregation makes one row for each ${st.by === 'cust' ? 'customer' : 'city'} and adds up AMOUNT.`, total(d.agg), `{\n  key ${el},\n      sum( Ord.quantity * Ord.price ) as Amount\n}\ngroup by ${fld}`],
        rank: [`The rank node sorts by AMOUNT and keeps the first **${d.rank.length}**. A CDS view cannot do this. You sort and limit when you read the view.`, total(d.rank), `SELECT FROM zcv_sales\n  FIELDS *\n  ORDER BY Amount DESCENDING\n  INTO TABLE @DATA(top_rows)\n  UP TO ${st.top} ROWS.`, 'abap'],
        sem: [`The top node changes no rows. Here you say: ${K} is an attribute, AMOUNT is a measure with the aggregation sum. Labels and currency belong here too.`, total(d.rank), `@EndUserText.label: 'Sales'\n${view}\n      on Cust.customer_id = Ord.customer_id\n{\n  key ${el},\n      @Aggregation.default: #SUM\n      sum( Ord.quantity * Ord.price ) as Amount\n}${st.filter ? "\nwhere Ord.order_status <> 'C'" : ''}\ngroup by ${fld}`]
      }[st.node];
      $('.d4-say', root).innerHTML = t(`**${nodes[st.node][0]}:** ${X[0]}`); $('.d4-res', root).innerHTML = X[1];
      live($('.d4-code', root), X[3] ? 'Read the view in ABAP SQL' : 'The same step in CDS', X[2], X[3] || 'cds');
      if (say) AV.announce(`${nodes[st.node][0]}, ${nodes[st.node][2]} rows`);
    };
    ['join', 'by', 'top'].forEach(k => on(root, k, v => { st[k] = v; if (k === 'join') st.node = 'join'; else if (k === 'by') st.node = 'agg'; else if (v !== '0') st.node = 'rank'; draw(true); }));
    const c = $('[data-c="filter"]', root); if (c) c.addEventListener('change', () => { st.filter = c.checked; st.node = 'po'; draw(true); });
    draw();
  };

  /* ---------- which view type? ---------- */
  const CASES = [
    ['A manager wants the sales for each city as a bar chart.', 'cube', 'Totals for a reporting tool need measures. That is a cube.'],
    ['Three cubes need the same customer list with name and city.', 'dim', 'Only attributes, used in several star joins: a dimension.'],
    ['A small view prepares data for another view. Nobody should find it in the reporting tool.', 'sql', 'A helper view that is hidden from reporting tools is SQL Access Only.'],
    ['You connect one table of orders with the customer, product and time views.', 'cube', 'A fact in the middle and dimensions around it: a cube with a star join.'],
    ['A search help shows all products with their group.', 'dim', 'A list of master data without totals: a dimension.']];
  V.dayCvType = root => {
    let i = 0; const N = { cube: 'Cube', dim: 'Dimension', sql: 'SQL Access Only' };
    const draw = focus => {
      root.innerHTML = `<div class="panel"><p class="muted">Situation ${i + 1} of ${CASES.length}</p><h4 tabindex="-1">${esc(CASES[i][0])}</h4></div><div class="row mid">${Object.entries(N).map(([k, l]) => `<button class="btn" data-t="${k}">${l}</button>`).join('')}</div><p class="d4-say" role="status">Choose one of the three types.</p><div class="row mid"><button class="btn primary" data-next hidden>${i + 1 < CASES.length ? 'Next situation' : 'Start again'}</button></div>`;
      $$('[data-t]', root).forEach(b => b.addEventListener('click', () => { const right = b.dataset.t === CASES[i][1]; $('.d4-say', root).innerHTML = t(right ? `**Right.** ${CASES[i][2]}` : `**Not ${N[b.dataset.t]}.** Ask yourself: are there numbers to add up, and who uses the view? Try again.`); if (right) { $$('[data-t]', root).forEach(x => { x.disabled = x !== b; }); b.setAttribute('aria-pressed', 'true'); $('[data-next]', root).hidden = false; } }));
      $('[data-next]', root).addEventListener('click', () => { i = (i + 1) % CASES.length; draw(true); });
      if (focus) $('h4', root).focus();
    };
    draw();
  };

  /* ---------- union, intersect, minus ---------- */
  V.dayCvSets = root => {
    const st = { op: 'union', first: 'a', con: true };
    root.innerHTML = `<div class="row">${field('Node', seg('Node', [['union', 'Union'], ['inter', 'Intersect'], ['minus', 'Minus']], st.op, 'op'))}${field('First source', seg('First source', [['a', '2025'], ['b', '2026']], st.first, 'first'))}</div>${check('con', 'Add the constant column YEAR (only in a union)', true)}<div class="d4-two d4-src"></div>${legend([['hit', 'Is in the result']])}<div class="d4-res"></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = say => {
      const A = st.first === 'a' ? CV.y2025 : CV.y2026, Z = st.first === 'a' ? CV.y2026 : CV.y2025, yA = st.first === 'a' ? '2025' : '2026', yZ = st.first === 'a' ? '2026' : '2025', has = (l, r) => l.some(x => x[0] === r[0]);
      const out = { union: [...A.map(r => [...r, yA]), ...Z.map(r => [...r, yZ])], inter: A.filter(r => has(Z, r)), minus: A.filter(r => !has(Z, r)) }[st.op], u = st.op === 'union';
      const inOut = (r, first) => u || (st.op === 'inter' ? has(A, r) && has(Z, r) : first && !has(Z, r));
      const c = $('[data-c="con"]', root); c.disabled = !u; const con = u && st.con;
      $('.d4-src', root).innerHTML = [[A, yA, true], [Z, yZ, false]].map(([l, y, f]) => grid(['PRODUCT_ID', 'PRODUCT_NAME'], l, { data: true, caption: `${f ? 'First' : 'Second'} source: sold in ${y}`, mark: r => inOut(r, f) ? 'hit' : '' })).join('');
      $('.d4-res', root).innerHTML = grid(['PRODUCT_ID', 'PRODUCT_NAME', ...(con ? ['YEAR'] : [])], out.map(r => con ? r : r.slice(0, 2)), { data: true, caption: `Result: ${out.length} ${out.length === 1 ? 'row' : 'rows'}` });
      $('.d4-say', root).innerHTML = t({ union: `All rows of both lists, ${A.length} + ${Z.length} = **${out.length}**. Notebook and Pen set appear twice. ${con ? 'The column YEAR tells you why.' : 'Without the column YEAR you cannot see why.'}`, inter: `**${out.length}** products are in both lists. The order of the sources does not matter.`, minus: `**${out[0][1]}** was sold in ${yA} but not in ${yZ}. Change the first source and you get another product.` }[st.op]);
      const sel = (y, k) => `select from zsold_${y}\n{\n  key product_id   as ProductId,\n  key product_name as ProductName${con ? `,\n  key '${y}'       as SoldIn` : ''}\n}`;
      live($('.d4-code', root), 'The same in CDS', `@Metadata.ignorePropagatedAnnotations: true\ndefine view entity ZCV_PRODUCTS\n  as ${sel(yA)}\n${{ union: 'union all', inter: 'intersect', minus: 'except' }[st.op]}\n  ${sel(yZ)}`, 'cds');
      if (say) AV.announce(`${out.length} rows`);
    };
    on(root, 'op', v => { st.op = v; draw(true); }); on(root, 'first', v => { st.first = v; draw(true); }); $('[data-c="con"]', root).addEventListener('change', e => { st.con = e.target.checked; draw(true); }); draw();
  };

  /* ---------- filter or restricted column ---------- */
  V.dayCvColumns = root => {
    const st = { way: 'rc', year: '2026', by: 'region', calc: false };
    root.innerHTML = `<div class="row">${field('Limit the year with', seg('Limit the year with', [['rc', 'Restricted column'], ['f', 'Filter in the projection']], st.way, 'way'))}${field('Year', seg('Year', ['2025', '2026'], st.year, 'year'))}${field('Group by', seg('Group by', [['region', 'Region'], ['product', 'Product']], st.by, 'by'))}</div>${check('calc', 'Add the calculated column PRICE_PER_PIECE = REVENUE / QTY', false)}<div class="d4-two"><div class="d4-src"></div><div class="d4-res"></div></div>${legend([['hit', 'Row of the chosen year'], ['miss', 'Removed by the filter']])}<p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = say => {
      const rc = st.way === 'rc', yr = r => String(r.year) === st.year, rows = CV.sales.filter(r => rc || yr(r)), col = `REV_${st.year}`, K = st.by.toUpperCase();
      const g = D4.group(rows, r => r[st.by]).map(([k, l]) => { const q = l.filter(yr); return [k, m(D4.sum(l, r => r.revenue)), ...(rc ? [q.length ? m(D4.sum(q, r => r.revenue)) : null] : []), ...(st.calc ? [m(D4.sum(l, r => r.revenue) / D4.sum(l, r => r.qty))] : [])]; });
      $('.d4-src', root).innerHTML = grid(['REGION', 'YEAR', 'PRODUCT', 'QTY', 'REVENUE'], CV.sales.map(r => [r.region, String(r.year), r.product, String(r.qty), m(r.revenue)]), { data: true, num: [3, 4], caption: 'Source rows', mark: (r, i) => yr(CV.sales[i]) ? 'hit' : rc ? '' : 'miss' });
      $('.d4-res', root).innerHTML = grid([K, 'REVENUE', ...(rc ? [col] : []), ...(st.calc ? ['PRICE_PER_PIECE'] : [])], g, { data: true, num: [1, 2, 3], caption: `Result: one row for each ${st.by}` });
      const sum = D4.sum(rows, r => r.revenue), part = D4.sum(rows.filter(yr), r => r.revenue);
      $('.d4-say', root).innerHTML = t(rc ? `All rows are still there. REVENUE is the total of both years, **${m(sum)}** together. Only ${col} looks at ${st.year}: **${m(part)}**.` : `The filter removed every row that is not from ${st.year}. REVENUE is now **${m(sum)}**. The total of both years is lost, and nothing above this node can bring it back.`);
      live($('.d4-code', root), 'The same in CDS', `define view entity ZCV_REVENUE\n  as select from zsales\n{\n  key ${st.by} as ${K[0] + K.slice(1).toLowerCase()},\n      sum( revenue ) as Revenue${rc ? `,\n      sum( case when sales_year = '${st.year}'\n                then revenue\n           end ) as Revenue${st.year}` : ''}${st.calc ? ',\n      sum( qty ) as Qty' : ''}\n}${rc ? '' : `\nwhere sales_year = '${st.year}'`}\ngroup by ${st.by}${st.calc ? '\n\n// In a second view on top, after the totals:\n//   division( Revenue, Qty, 2 ) as PricePerPiece' : ''}`, 'cds');
      if (say) AV.announce(`Revenue ${m(sum)}`);
    };
    ['way', 'year', 'by'].forEach(k => on(root, k, v => { st[k] = v; draw(true); })); $('[data-c="calc"]', root).addEventListener('change', e => { st.calc = e.target.checked; draw(true); }); draw();
  };

  /* ---------- CDS entity or SQL view ---------- */
  const ENT = {
    sql: ['SQL view', 'CREATE VIEW customer_list AS SELECT ...', [['db', 'SQL view', 'customer_list']], ['SQL console of SAP HANA', 'Calculation views and SQLScript'], 'Only the database knows it. ABAP sees no labels, no associations and no client.'],
    old: ['Old CDS view', "@AbapCatalog.sqlViewName: 'ZVCUSTLIST'\ndefine view ZI_CUSTLIST ...", [['abap', 'CDS entity', 'ZI_CUSTLIST'], ['db', 'Dictionary view', 'ZVCUSTLIST']], ['ABAP SQL', 'Other CDS views', 'OData services'], 'Two objects with two names. In ABAP always use the name of the CDS entity.'],
    ve: ['CDS view entity', 'define view entity ZD3_I_CUSTOMER_00 ...', [['abap', 'CDS entity', 'ZD3_I_CUSTOMER_00'], ['db', 'View in the database', 'same name']], ['ABAP SQL', 'Other CDS views', 'OData services', 'SQLScript in AMDP'], 'One name. ABAP knows everything about it, and the database still does the work.'],
    tf: ['CDS table function', 'define table function ZD5_TF_CUSTBOOKS_00 ...', [['abap', 'CDS entity', 'ZD5_TF_CUSTBOOKS_00'], ['db', 'Function from the AMDP method', 'SQLScript']], ['ABAP SQL', 'Other CDS views'], 'A CDS entity too. Its rows come from SQLScript instead of a `SELECT`.']
  };
  V.dayEntity = root => {
    root.innerHTML = `<div>${seg('Kind of view', Object.entries(ENT).map(([k, v]) => [k, v[0]]), 've', 'ent')}</div><div class="cv-ent"></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = k => {
      const [, code, obj, use, say] = ENT[k], box = (w, h) => { const o = obj.filter(x => x[0] === w); return `<div class="panel cv-sys"><h4>${h}</h4>${o.length ? o.map(x => `<div class="node ${w === 'db' ? 'tab' : 'cdsc'}"><small>${x[1]}</small><b>${esc(AV.suffix(x[2])).replace(/_/g, '_<wbr>')}</b></div>`).join('') : '<p class="muted">Nothing. This system does not know the view.</p>'}</div>`; };
      $('.cv-ent', root).innerHTML = box('abap', 'ABAP system') + box('db', 'SAP HANA database') + `<div class="panel cv-sys"><h4>Who can use it?</h4><ul>${use.map(u => `<li>${u}</li>`).join('')}</ul></div>`;
      $('.d4-say', root).innerHTML = t(say); live($('.d4-code', root), ENT[k][0], code, k === 'sql' ? 'sql' : 'cds');
    };
    on(root, 'ent', draw); draw('ve');
  };

  /* ---------- UI annotations on a screen ---------- */
  const UI = {
    label: ['Label', '@EndUserText.label', "@EndUserText.label: 'Customer'\nCustomerName;", 'The text in front of a field or above a column. Without it, the label of the data element is used.'],
    sel: ['Filter field', '@UI.selectionField', '@UI.selectionField: [{ position: 10 }]\nCustomerName;', 'Puts a filter field above the list.'],
    vh: ['Value help', '@Consumption.valueHelpDefinition', "@Consumption.valueHelpDefinition: [{\n  entity: { name: 'ZD3_I_CUSTOMER_00', element: 'CustomerId' } }]\nCustomerId;", 'Adds the small button that opens a list of possible values.'],
    hdr: ['Name of the object', '@UI.headerInfo', "@UI.headerInfo: {\n  typeName: 'Order', typeNamePlural: 'Orders',\n  title: { type: #STANDARD, value: 'OrderId' } }\nannotate entity ZD3_I_ORDER_00 with { ... }", 'The name for one object and for many, and the title of the detail page. It stands before `annotate entity`.'],
    line: ['Column', '@UI.lineItem', "@UI.lineItem: [{ position: 20, label: 'Book' }]\nBookTitle;", 'Makes the element a column. The position decides the order.'],
    crit: ['Colour of a value', 'criticality in @UI.lineItem', "@UI.lineItem: [{ position: 40, criticality: 'StatusColour' }]\nStatusText;", 'Another element holds a number: 1 is red, 2 is yellow, 3 is green.'],
    facet: ['Section', '@UI.facet', "@UI.facet: [{ id: 'Main', type: #IDENTIFICATION_REFERENCE,\n             label: 'Order', position: 10 }]\nOrderId;", 'A section of the detail page. This type shows all fields with `@UI.identification`.'],
    ident: ['Field on the detail page', '@UI.identification', '@UI.identification: [{ position: 20 }]\nBookTitle;', 'Shows the element inside the section.'],
    hide: ['Not on the screen at all', '@UI.hidden', '@UI.hidden: true\nStatusColour;', 'The app knows the element, but the user never sees it.']
  };
  V.dayUiScreen = root => {
    const o = S.orders.slice(0, 3), name = id => S.customer(id).name, b = (k, html, c = '') => `<button class="ui-p ${c}" data-k="${k}" aria-label="${esc(UI[k][0])}">${html}</button>`, seen = new Set();
    root.innerHTML = `<div class="ui-two"><div class="d4-screen"><p class="d4-bar">List report <small>first page</small></p><div class="ui-page"><div class="ui-row">${b('label', 'Customer:')}${b('sel', 'Asha', 'ui-in')}${b('vh', AV.icon('copy'), 'ui-sq')}</div><p>${b('hdr', '<b>Orders (6)</b>')}</p>
      <div class="ui-tab">${b('line', `<b>Book</b>${o.map(x => `<span>${esc(x.title)}</span>`).join('')}`)}<div><b>Customer</b>${o.map(x => `<span>${esc(name(x.cust))}</span>`).join('')}</div>${b('crit', `<b>Status</b>${o.map(x => `<span class="ui-${x.status === 'N' ? 'y' : 'g'}">${esc(S.statusText[x.status])}</span>`).join('')}`)}</div></div></div>
      <div class="d4-screen"><p class="d4-bar">Object page <small>after you select a row</small></p><div class="ui-page"><p><b>${o[0].id}</b><br>Order</p><p>${b('facet', '<b>Order</b> (section)')}</p>${b('ident', `<small>Book</small><b>${esc(o[0].title)}</b>`, 'ui-col')}<div class="ui-col ui-pl"><small>Customer</small><b>${esc(name(o[0].cust))}</b></div></div></div></div>
      <p>${b('hide', 'One more element is hidden')}</p><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const btn = $$('.ui-p', root);
    const go = k => { btn.forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k)); seen.add(k); $('.d4-say', root).innerHTML = t(`**${UI[k][0]}: ${UI[k][1]}.** ${UI[k][3]} You have seen ${seen.size} of ${btn.length} parts.`); live($('.d4-code', root), 'Metadata extension', UI[k][2], 'cds'); };
    btn.forEach(x => x.addEventListener('click', () => go(x.dataset.k))); go('line');
  };
})();
