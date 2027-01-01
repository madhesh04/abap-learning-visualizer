/* Day 6 visualizers: method call, AMDP parameters and errors, consumption, hierarchy, project, external data, Git. */
(() => {
  const { $, $$, t, esc, grid, icon } = AV, S = AV.shop, D4 = AV.d4, D6 = AV.d6, V = AV.viz, m = S.money;
  const seg = AV.segmented, on = AV.onSegmented, { live, field, select, check, pickList } = AV.d4ui;
  const say = (root, text, loud) => { $('.d4-say', root).innerHTML = t(text); if (loud) AV.announce(AV.plain(text)); };
  const cons = lines => `<div class="d6-con"><p>Console</p><pre>${lines.map(l => `<span${l[0] === '!' ? ' class="bad"' : ''}>${esc(l.replace(/^!/, ''))}</span>`).join('\n') || ' '}</pre></div>`;

  /* ---------- 1. method with exception ---------- */
  V.day6Price = root => {
    const st = { price: '500', pct: '20', tr: true };
    root.innerHTML = `<div class="row d5-in"><label class="field"><span>Price</span><input class="input" data-f="price" inputmode="decimal" value="500"></label><label class="field"><span>Discount in percent</span><input class="input" data-f="pct" inputmode="numeric" value="20"></label><div class="row mid"><button class="btn" data-set="-50">Try the price -50</button></div></div>${check('tr', 'The call is between `TRY` and `CATCH`', true)}<div class="d4-code" data-a></div><div class="d4-code" data-b></div><div class="d6-out"></div><p class="d4-say" role="status"></p>`;
    const draw = loud => {
      const p = Number(st.price), q = Number(st.pct), okIn = st.price.trim() !== '' && Number.isFinite(p) && /^\d{1,3}$/.test(st.pct.trim()) && q <= 100 && Math.abs(p) < 1e9, neg = p < 0;
      if (!okIn) { say(root, 'Enter a number as price, and a percentage from 0 to 100.'); return; }
      const res = m(p * (100 - q) / 100), T = st.tr;
      const caller = T ? ['TRY.', `    DATA(result) = ${`calc->discount( iv_price   = '${m(p)}'`}`, `                                   iv_percent = ${q} ).`, '    out->write( |You pay { result }| ).', '  CATCH zcx_d6_price_00 INTO DATA(error).', '    out->write( error->get_text( ) ).', 'ENDTRY.', "out->write( 'The program goes on' )."]
        : [`DATA(result) = calc->discount( iv_price   = '${m(p)}'`, `                               iv_percent = ${q} ).`, 'out->write( |You pay { result }| ).', "out->write( 'The program goes on' )."];
      const ran = T ? (neg ? [0, 1, 2, 4, 5, 6, 7] : [0, 1, 2, 3, 6, 7]) : (neg ? [0, 1] : [0, 1, 2, 3]), inM = neg ? [0, 1, 2] : [0, 1, 3, 4, 5];
      live($('[data-a]', root), 'The caller', caller.join('\n'), 'abap', i => ran.includes(i) ? 'd5-on' : '');
      live($('[data-b]', root), 'The method', 'METHOD discount.\n  IF iv_price < 0.\n    RAISE EXCEPTION NEW zcx_d6_price_00( ).\n  ENDIF.\n  rv_price = iv_price * ( 100 - iv_percent ) / 100.\nENDMETHOD.', 'abap', i => inM.includes(i) ? 'd5-on' : '');
      $('.d6-out', root).innerHTML = cons(neg ? (T ? ['The price must not be negative', 'The program goes on'] : ['!Runtime error UNCAUGHT_EXCEPTION', '!The exception ZCX_D6_PRICE_00 was not caught']) : [`You pay ${res}`, 'The program goes on']);
      say(root, neg ? (T ? 'The method raises the exception. ABAP skips the output of the price, runs the `CATCH` block, and goes on after `ENDTRY`.' : 'Nobody catches the exception, so the program ends. The last line never runs.') : `The price is fine. The method returns **${res}**, and the \`CATCH\` block is skipped.`, loud);
    };
    $$('input[data-f]', root).forEach(i => i.addEventListener('input', () => { st[i.dataset.f] = i.value; draw(); }));
    $('[data-set]', root).addEventListener('click', () => { st.price = '-50'; $('[data-f="price"]', root).value = '-50'; draw(true); });
    $('[data-c="tr"]', root).addEventListener('change', e => { st.tr = e.target.checked; draw(true); }); draw();
  };

  /* ---------- 2. date parameter ---------- */
  V.day6Params = root => {
    const days = ['20261201', '20261212', '20261215', '20261222', '20261225', '20261231'];
    root.innerHTML = `<div class="row">${select('Date for iv_from', 'from', [['', 'Leave it out'], ...days.map(d => [d, D4.date(d)])], D6.from)}</div><div class="d4-code"></div><div class="d4-two"><div class="d4-src"></div><div class="d4-res"></div></div><p class="d4-say" role="status"></p>`;
    const draw = loud => {
      const v = $('[data-f="from"]', root).value, from = v || '20000101', keep = o => o.date >= from && o.status !== 'C', r = D6.sales(from), n = D6.orders.filter(keep).length;
      live($('.d4-code', root), 'The call in ABAP', `zcl_d6_sales_00=>get_sales(\n  EXPORTING iv_client = sy-mandt${v ? `\n            iv_from   = '${v}'` : ''}\n  IMPORTING et_sales  = DATA(sales)\n            ev_orders = DATA(orders) ).`, 'abap', i => v && i === 2 ? 'd5-on' : '');
      $('.d4-src', root).innerHTML = grid(['order_id', 'customer_id', 'order_date', 'status'], D6.orders.map(o => [o.id, o.cust, D4.date(o.date), o.status]), { data: true, caption: 'Table `ZD3_ORDER_00`', mark: (x, i) => keep(D6.orders[i]) ? 'hit' : 'miss' });
      $('.d4-res', root).innerHTML = grid(['customer_id', 'orders', 'total'], r.map(x => [x.id, String(x.orders), m(x.amount)]), { data: true, num: [1, 2], caption: 'Table `sales` in ABAP' });
      say(root, `${v ? `\`iv_from\` arrives as \`${v}\`.` : 'Nothing is passed, so the default `20000101` counts.'} **${n}** orders are used, and \`orders\` has the value **${n}**. The cancelled order 001005 is never used.${n ? '' : ' `sales` is empty. This is not an error.'}`, loud);
    };
    $('[data-f="from"]', root).addEventListener('change', () => draw(true)); draw();
  };

  /* ---------- 3. errors ---------- */
  const ERR = {
    ok: ['Everything is fine', [['abap', 'Caller', 'calls the method in TRY', 1], ['tab', 'SQLScript', 'calculates the average', 1], ['abap', 'Caller', 'gets the value', 1], ['abap', 'CATCH', 'is skipped', 0]], ['Average since 20261201: 961.75'], 'No error. The value arrives with `IMPORTING`.'],
    signal: ['No orders, with SIGNAL', [['abap', 'Caller', 'calls the method in TRY', 1], ['tab', 'SQLScript', 'finds 0 orders and runs SIGNAL', 2], ['abap', 'CX_AMDP_EXECUTION_FAILED', 'carries our text', 2], ['abap', 'CATCH', 'writes the text', 1]], ['No result for 20991231', '... No orders since this date ...'], 'Our own check stops the procedure. The user reads a text that helps.'],
    div: ['No orders, without a check', [['abap', 'Caller', 'calls the method in TRY', 1], ['tab', 'SQLScript', 'divides by zero, SQL error 304', 2], ['abap', 'CX_AMDP_EXECUTION_FAILED', 'carries the text of SAP HANA', 2], ['abap', 'CATCH', 'writes the text', 1]], ['No result for 20991231', '... division by zero undefined ...'], 'The same exception class, but the text is technical. The user does not know what to do.'],
    handler: ['No orders, with an exit handler', [['abap', 'Caller', 'calls the method', 1], ['tab', 'SQLScript', 'divides by zero, SQL error 304', 2], ['tab', 'EXIT HANDLER', 'fills ev_code and ev_text', 1], ['abap', 'Caller', 'must look at ev_code', 1]], ['ev_code = 304', 'ev_text = division by zero undefined ...'], 'No exception arrives. If the caller forgets to check `ev_code`, the error stays hidden.'],
    notry: ['No TRY in the caller', [['abap', 'Caller', 'calls the method without TRY', 1], ['tab', 'SQLScript', 'runs SIGNAL', 2], ['abap', 'CX_AMDP_EXECUTION_FAILED', 'finds no CATCH', 2], ['abap', 'Program', 'ends', 2]], ['!Runtime error UNCAUGHT_EXCEPTION'], 'Every AMDP call belongs between `TRY` and `CATCH`.'],
    noraise: ['No RAISING in the method', [['abap', 'Caller', 'calls the method in TRY', 1], ['tab', 'SQLScript', 'runs SIGNAL', 2], ['abap', 'Method', 'has not declared the exception', 2], ['abap', 'Program', 'ends, CATCH does not help', 2]], ['!Runtime error, the exception was not declared'], 'Write `RAISING cx_amdp_error` into the definition of the AMDP method.']
  };
  V.day6Errors = root => {
    const act = D6.orders.filter(o => o.status !== 'C'); ERR.ok[2][0] = `Average since 20261201: ${m(D4.sum(act, S.amount) / act.length)}`;
    root.innerHTML = `<div class="d5-pick" role="group" aria-label="Situation">${Object.entries(ERR).map(([k, v]) => `<button class="btn" data-k="${k}">${esc(v[0])}</button>`).join('')}</div><ol class="d6-way"></ol><div class="d6-out"></div><p class="d4-say" role="status"></p>`;
    pickList(root, '[data-k]', k => { const [, way, out, txt] = ERR[k]; $('.d6-way', root).innerHTML = way.map(w => `<li class="${['off', 'good', 'bad'][w[3]]}"><span class="node ${w[0] === 'tab' ? 'tab' : 'abapc'}"><small>${w[0] === 'tab' ? 'SAP HANA' : 'ABAP'}</small><b>${w[1].replace(/_/g, '_<wbr>')}</b><span>${w[2]}</span></span></li>`).join(''); $('.d6-out', root).innerHTML = cons(out); say(root, txt); }, 'ok');
  };

  /* ---------- 4. consumption ---------- */
  const WAY = {
    proc: ['ABAP calls a procedure', [['abapc', 'ABAP class', 'zcl_d6_salesrun_00', 'passes iv_client = sy-mandt'], ['abapc', 'AMDP procedure', 'get_sales', 'reads :iv_client'], ['tab', 'Table', 'ZD3_ORDER_00', 'WHERE client = :iv_client']], 'The caller passes the client. Only ABAP code can use the result.', "zcl_d6_sales_00=>get_sales(\n  EXPORTING iv_client = sy-mandt\n            iv_from   = '20261215'\n  IMPORTING et_sales  = DATA(sales) ).", 'abap'],
    sql: ['ABAP SQL reads a table function', [['abapc', 'ABAP class', 'SELECT', 'passes only p_from'], ['cdsc', 'CDS table function', 'ZD6_TF_SALES_00', 'p_client is filled by ABAP SQL'], ['abapc', 'AMDP function', 'get_data', 'reads :p_client'], ['tab', 'Table', 'ZD3_ORDER_00', 'WHERE client = :p_client']], 'ABAP SQL fills the client, because the parameter has the annotation `@Environment.systemField: #CLIENT`.', 'SELECT FROM zd6_tf_sales_00( p_from = @from )\n  FIELDS customer_id, orders, total\n  INTO TABLE @DATA(rows).', 'abap'],
    cds: ['A CDS view reads a table function', [['mem', 'App or class', 'SELECT', 'passes only p_from'], ['cdsc', 'CDS view', 'ZD6_I_SALESFROM_00', 'passes $session.client'], ['cdsc', 'CDS table function', 'ZD6_TF_SALES_00', 'receives both values'], ['abapc', 'AMDP function', 'get_data', 'reads :p_client'], ['tab', 'Table', 'ZD3_ORDER_00', 'WHERE client = :p_client']], 'Here the view must pass the client. In return, apps, other views and access control can use the result.', 'define view entity ZD6_I_SALESFROM_00\n  with parameters p_from : abap.dats\n  as select from ZD6_TF_SALES_00( p_client : $session.client,\n                                  p_from   : $parameters.p_from ) as Sales', 'cds']
  };
  V.day6Way = root => {
    root.innerHTML = `<div>${seg('Way', Object.entries(WAY).map(([k, v]) => [k, v[0]]), 'cds', 'way')}</div><ol class="d6-way"></ol><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = k => { const [name, way, txt, code, lang] = WAY[k]; $('.d6-way', root).innerHTML = way.map(w => `<li><span class="node ${w[0]}"><small>${w[1]}</small><b>${esc(AV.suffix(w[2])).replace(/_/g, '_<wbr>')}</b><span>${esc(w[3])}</span></span></li>`).join(''); say(root, txt); live($('.d4-code', root), name, code, lang); };
    on(root, 'way', draw); draw('cds');
  };

  /* ---------- 5. hierarchy ---------- */
  V.day6Hier = root => {
    const T = D4.tree, kids = p => T.filter(n => n.parent === p).sort((a, b) => a.id < b.id ? -1 : 1), flat = []; (function go(p, l) { kids(p).forEach(n => { flat.push({ ...n, level: l, rank: flat.length + 1 }); go(n.id, l + 1); }); })('', 1);
    const by = id => flat.find(n => n.id === id), up = id => { const n = by(id); return n.parent ? [...up(n.parent), by(n.parent)] : []; };
    const st = { q: 'all', node: 'DEV' };
    root.innerHTML = `<div class="row">${field('Question', seg('Question', [['all', 'The whole tree'], ['desc', 'Everything below'], ['anc', 'Everything above']], st.q, 'q'))}${select('Start node', 'node', flat.map(n => [n.id, n.id]), st.node)}</div><div class="d4-two"><ul class="d6-tree" aria-label="Book tree"></ul><div class="d4-res"></div></div><p class="d4-say" role="status"></p><div class="d4-code"></div>`;
    const draw = loud => {
      const s = $('[data-f="node"]', root), all = st.q === 'all'; s.disabled = all; const me = by(st.node);
      const hit = all ? flat : st.q === 'desc' ? flat.filter(n => n.id === me.id || up(n.id).some(x => x.id === me.id)) : [...up(me.id), me];
      $('.d6-tree', root).innerHTML = flat.map(n => `<li class="${hit.includes(n) ? 'hit' : ''}" style="--l:${n.level - 1}"><b>${n.id}</b> <span>${esc(n.name)}</span>${hit.includes(n) ? '<span class="sr">in the result</span>' : ''}</li>`).join('');
      $('.d4-res', root).innerHTML = grid(['rank', 'level', 'node_id', 'parent_id', ...(all ? [] : ['distance'])], hit.map(n => [String(n.rank), String(n.level), n.id, n.parent, ...(all ? [] : [String(n.level - me.level)])]), { data: true, num: [0, 1, 4], caption: `Result: ${hit.length} ${hit.length === 1 ? 'row' : 'rows'}` });
      say(root, all ? 'Every node appears once. The rank gives the order from top to bottom, the level tells you how far to indent.' : st.q === 'desc' ? `**${hit.length - 1}** nodes are below ${me.id}. The start node has the distance 0.${hit.length === 1 ? ' It is a leaf.' : ''}` : `**${hit.length - 1}** nodes are above ${me.id}. Their distance is negative, because you go up.`, loud);
      live($('.d4-code', root), 'The query in SQLScript', `lt_tree = SELECT * FROM HIERARCHY(\n            SOURCE ( SELECT node_id, parent_id FROM zd4_booktree_00\n                      WHERE client = :iv_client )\n            START WHERE parent_id = ''\n            SIBLING ORDER BY node_id );\n\n` + (all ? 'et_node = SELECT hierarchy_rank, hierarchy_level, node_id, parent_id\n            FROM :lt_tree\n           ORDER BY hierarchy_rank;' : `et_node = SELECT hierarchy_rank, hierarchy_level, node_id, parent_id,\n                 hierarchy_distance\n            FROM HIERARCHY_${st.q === 'desc' ? 'DESCENDANTS' : 'ANCESTORS'}(\n                   SOURCE :lt_tree\n                   START WHERE node_id = '${st.node}' )\n           ORDER BY hierarchy_rank;`), 'sql');
    };
    on(root, 'q', v => { st.q = v; draw(true); }); $('[data-f="node"]', root).addEventListener('change', e => { st.node = e.target.value; draw(true); }); draw();
  };

  /* ---------- 6. expected fees ---------- */
  V.day6Fees = root => {
    root.innerHTML = `<div>${field('Year', seg('Year', ['2025', '2026', '2027'], '2026', 'year'))}</div><div class="d4-res"></div><p class="d4-say" role="status"></p>`;
    const draw = (y, loud) => { const r = D6.feesOf(y); $('.d4-res', root).innerHTML = grid(['Course', 'Title', 'Fees'], r.map(c => [c.id, c.title, m(c.total)]), { data: true, num: [2], caption: `Expected rows for ${y}` }); say(root, r.length ? `**${r.length}** courses, **${m(D4.sum(r, c => c.total))}** together. The order of the rows can be different in your preview.` : 'No receipt was paid in this year, so the result is empty. This is correct.', loud); };
    on(root, 'year', v => draw(v, true)); draw('2026');
  };

  /* ---------- 7. project ---------- */
  const FILES = [
    [0, 'booksales', 'The project. It is a folder in your workspace and usually one Git repository.'],
    [1, 'mta.yaml', 'The description of the whole project: which modules it has, and which services they need. The deployment reads it.', "ID: booksales\nversion: 1.0.0\nmodules:\n  - name: db\n    type: hdb\n    path: db\n    requires:\n      - name: hdi_db\nresources:\n  - name: hdi_db\n    type: com.sap.xs.hdi-container"],
    [1, 'db', 'The database module. Build works on this folder.'],
    [2, 'cfg', 'Configuration, for example permissions for objects outside the container.'],
    [3, 'shop.hdbgrants', 'Asks for the permission to read tables of another schema.', '{\n  "shop-service": {\n    "object_owner": {\n      "object_privileges": [\n        { "schema": "SHOP",\n          "name": "SHOP_ORDERS",\n          "privileges_with_grant_option": [ "SELECT" ] }\n      ]\n    }\n  }\n}'],
    [2, 'src', 'All database objects. Each file becomes one or more objects in the container.'],
    [3, '.hdiconfig', 'Tells the build which file endings exist. It is created for you.'],
    [3, '.hdinamespace', 'A prefix for the names of the objects, if you want one.', '{\n  "name": "",\n  "subfolder": "ignore"\n}'],
    [3, 'city.hdbtable', 'A table of the project. There is no `CREATE` at the beginning, because the build decides whether to create or to change it.', 'COLUMN TABLE "CITY" (\n  "NAME"  NVARCHAR(40) NOT NULL,\n  "STATE" NVARCHAR(40),\n  PRIMARY KEY ( "NAME" )\n)'],
    [3, 'shop.hdbsynonym', 'A name inside the container for a table outside.', '{\n  "ORDERS": {\n    "target": {\n      "object": "SHOP_ORDERS",\n      "schema": "SHOP"\n    }\n  }\n}'],
    [3, 'net_price.hdbfunction', 'A function in SQLScript, as in the lessons of Day 5.', 'FUNCTION "NET_PRICE" ( price DECIMAL( 9, 2 ) )\n  RETURNS result DECIMAL( 9, 2 )\n  LANGUAGE SQLSCRIPT AS\nBEGIN\n  result = :price * 0.9;\nEND'],
    [3, 'SALES.hdbcalculationview', 'The calculation view. You open it in the graphical editor. The file itself contains XML.'],
    [1, '.gitignore', 'Files that Git must not save, for example the results of a build.']
  ];
  V.day6Project = root => {
    root.innerHTML = `<div class="d6-proj"><ul class="d6-files">${FILES.map((f, i) => `<li style="--l:${f[0]}"><button data-k="${i}">${icon(f[3] === undefined && !/\./.test(f[1]) ? 'layers' : 'code')}<span>${esc(f[1]).replace(/(.)\.hdb/, '$1<wbr>.hdb')}</span></button></li>`).join('')}</ul><div class="d6-file"><h4></h4><p class="d4-say" role="status"></p><div class="d4-code"></div></div></div><div class="row mid"><button class="btn primary" data-build>Build the module</button></div><div class="d6-out"></div>`;
    pickList(root, '[data-k]', k => { const f = FILES[k]; $('h4', root).textContent = f[1]; say(root, f[2]); $('.d4-code', root).innerHTML = f[3] ? `<figure class="code"><pre class="src d6-plain" tabindex="0" aria-label="${esc(f[1])}">${esc(f[3])}</pre></figure>` : ''; }, '2');
    $('[data-build]', root).addEventListener('click', () => { $('.d6-out', root).innerHTML = cons(['Reading the files in db/src ...', 'Permission for the schema SHOP: granted', 'Synonym ORDERS: created', 'Table CITY: created', 'Function NET_PRICE: created', 'Calculation view SALES: created', 'Build finished. The objects are in the container.']); AV.announce('Build finished'); });
  };

  /* ---------- 8. external data ---------- */
  const EXT = [
    ['You start', 'The table SHOP_ORDERS is in the schema SHOP. Your view is in the container. The container does not know the schema at all.', 0],
    ['Service', 'An administrator creates a **user-provided service**. It contains a database user who may read the schema SHOP. You add the service to `mta.yaml`.', 1],
    ['Permission', 'The file `.hdbgrants` uses this service and gives the owner of your container the right to read.', 2],
    ['Synonym', 'The file `.hdbsynonym` gives the table a name inside your container, here ORDERS.', 3],
    ['Use it', 'After the build, your calculation view reads ORDERS like an own table. No data was copied.', 4]];
  V.day6External = root => {
    let i = 0;
    root.innerHTML = `<div class="d6-ext"><div class="panel"><p class="muted">Your container</p><div class="node cdsc" data-s="4"><small>Calculation view</small><b>SALES</b></div><div class="node cdsc" data-s="3"><small>Synonym</small><b>ORDERS</b></div></div><div class="d6-door"><span data-s="1">Service</span><span data-s="2">Permission</span></div><div class="panel"><p class="muted">Schema SHOP</p><div class="node tab"><small>Table</small><b>SHOP_ORDERS</b></div></div></div><p class="d4-say" role="status"></p><div class="row mid"><button class="btn" data-back>Back</button><button class="btn primary" data-next>Next step</button></div>`;
    const draw = loud => { say(root, `**Step ${i + 1} of ${EXT.length}: ${EXT[i][0]}.** ${EXT[i][1]}`, loud); $$('[data-s]', root).forEach(e => e.classList.toggle('dim', +e.dataset.s > EXT[i][2])); $('[data-back]', root).disabled = !i; $('[data-next]', root).textContent = i === EXT.length - 1 ? 'Start again' : 'Next step'; };
    $('[data-next]', root).addEventListener('click', () => { i = (i + 1) % EXT.length; draw(true); }); $('[data-back]', root).addEventListener('click', () => { i--; draw(true); }); draw();
  };

  /* ---------- 9. Git ---------- */
  V.day6Git = root => {
    const fresh = () => ({ work: 0, stage: 0, local: ['First version'], remote: ['First version'], known: 1, n: 1, log: 'You cloned the project. Your copy and the server are equal. Change a file to start.' }); let g = fresh();
    root.innerHTML = '<div class="d6-git"></div><div class="d5-pick d6-acts" role="group" aria-label="Git actions"></div><p class="d4-say" role="status"></p>';
    const ACT = {
      edit: ['Change a file', () => true, () => { g.work++; return 'The file is changed and saved in your workspace. Git sees the change, but has not stored it yet.'; }],
      stage: ['Stage', () => g.work, () => { g.stage += g.work; g.work = 0; return 'The change is chosen for the next commit.'; }],
      commit: ['Commit', () => g.stage, () => { g.local = [...g.local, `Your change ${g.n++}`]; g.stage = 0; return 'A new version exists, but only on your side. Your team does not see it yet.'; }],
      push: ['Push', () => g.local.some(c => !g.remote.includes(c)), () => { if (g.remote.some(c => !g.local.includes(c))) return '**Push refused.** The server has a commit that you do not have. Pull first, then push again.'; g.remote = [...g.local]; g.known = g.remote.length; return 'The server has your commits now. Your team can pull them.'; }],
      mate: ['A colleague pushes', () => g.remote.filter(c => c.startsWith('Colleague')).length < 2, () => { g.remote = [...g.remote, `Colleague ${g.remote.filter(c => c.startsWith('Colleague')).length + 1}`]; return 'The server has a commit of your colleague. You do not notice it until you fetch or pull.'; }],
      fetch: ['Fetch', () => true, () => { const x = g.remote.filter(c => !g.local.includes(c)).length; g.known = g.remote.length; return x ? `Git tells you: **${x}** new ${x === 1 ? 'commit' : 'commits'} on the server. Your files are still the same.` : 'Nothing new on the server.'; }],
      pull: ['Pull', () => true, () => { const x = g.remote.filter(c => !g.local.includes(c)), mine = g.local.filter(c => !g.remote.includes(c)); g.local = [...g.local, ...x]; g.known = g.remote.length; return !x.length ? 'Nothing new on the server.' : mine.length ? 'The commits of your colleague are merged with yours. Now you can push.' : 'You have the commits of your colleague now, and your files are changed.'; }],
      reset: ['Start again', () => true, () => { g = fresh(); return g.log; }]
    };
    $('.d6-acts', root).innerHTML = Object.entries(ACT).map(([k, a]) => `<button class="btn${k === 'reset' ? ' ghost' : ''}" data-g="${k}">${a[0]}</button>`).join('');
    const draw = loud => {
      const list = l => l.length ? `<ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted">empty</p>', times = n => n ? [`${n} changed ${n === 1 ? 'file' : 'files'}`] : [];
      $('.d6-git', root).innerHTML = [['Workspace', times(g.work), 'mem'], ['Staged', times(g.stage), 'cdsc'], ['Your repository', g.local, 'abapc'], ['Server', g.remote, 'tab']].map(([n, l, c]) => `<div class="node ${c}"><b>${n}</b>${list(l)}</div>`).join('');
      Object.entries(ACT).forEach(([k, a]) => { $(`[data-g="${k}"]`, root).disabled = !a[1](); }); say(root, g.log, loud);
    };
    $$('[data-g]', root).forEach(b => b.addEventListener('click', () => { g.log = ACT[b.dataset.g][2](); draw(true); if (b.disabled) { const nx = $$('[data-g]', root).find(x => !x.disabled); if (nx) nx.focus(); } })); draw();
  };
})();
