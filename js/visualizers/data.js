/* Visualizers for internal tables, classes and database operations */
(() => {
  const { $, $$, t, esc, icon, grid, shop } = AV;
  const arr = AV.vizArrow, node = AV.vizNode, H = ['CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'];
  const base = () => shop.customers.map(c => [c.id, c.name, c.city]);
  const syntax = s => `<pre class="mini" tabindex="0">${AV.highlightLines(AV.suffix(s), 'abap').join('\n')}</pre>`;
  /* class for each row of `after` compared with `before` (first column is the key) */
  const diff = (before, after) => r => { const o = before.find(x => x[0] === r[0]); return !o ? 'new' : o.join('|') !== r.join('|') ? 'chg' : ''; };
  const gone = after => r => after.some(x => x[0] === r[0]) ? '' : 'miss';

  AV.viz.itabOps = (root, a) => {
    const ops = AV.itabOps.filter(o => a.ops.includes(o.id)); let cur = ops[0].id;
    const h = ['id', 'title', 'qty'], g = (rows, cap, m) => grid(h, rows.map(r => r.map(String)), { data: true, num: [0, 2], caption: cap, mark: (r, i) => (m && m[i]) || '' });
    root.innerHTML = AV.segmented('Operation', ops.map(o => [o.id, o.name]), cur, 'iop') + '<div data-o class="stack"></div>';
    const draw = id => {
      const o = ops.find(x => x.id === id);
      const after = o.afterGrid ? grid(o.afterGrid[0], o.afterGrid[1], { data: true, caption: 'After: `labels`' }) : g(o.after, o.before ? 'After' : 'Right after the declaration', o.marks.a);
      $('[data-o]', root).innerHTML = `<div class="opcard"><div><h4>${esc(o.name)}</h4><p>${t(o.text)}</p><p><strong>Use case:</strong> ${t(o.use)}</p></div><div><p class="lbl">Syntax</p>${syntax(o.syntax)}</div></div>
        <div class="cols">${o.before ? g(o.before, 'Before', o.marks.b) : ''}${after}</div>${AV.codeBlock(o.code)}`;
    };
    AV.onSegmented(root, 'iop', draw); draw(cur);
  };

  AV.viz.itabKinds = root => {
    const sorted = [4, 9, 12, 17, 23, 31, 38, 46], std = [23, 4, 38, 12, 46, 9, 31, 17]; let kind = 'std', key = 31;
    const search = () => {
      if (kind === 'std') { const i = std.indexOf(key); return std.slice(0, i + 1).map((x, n) => n); }
      if (kind === 'sorted') { const p = []; let lo = 0, hi = 7; while (lo <= hi) { const m = (lo + hi) >> 1; p.push(m); if (sorted[m] === key) break; sorted[m] < key ? lo = m + 1 : hi = m - 1; } return p; }
      return [std.indexOf(key)];
    };
    const TX = { std: 'Compares row after row, from the top, until it finds the number.', sorted: 'Looks in the middle, then only in the half where the number can be. Each step halves the range.', hashed: 'Calculates the place of the row from the key and goes straight to it.' };
    root.innerHTML = AV.segmented('Kind of table', [['std', 'Standard'], ['sorted', 'Sorted'], ['hashed', 'Hashed']], kind, 'ik') + `<label class="field"><span>Search for order number</span><select class="input" data-k>${sorted.map(x => `<option${x === key ? ' selected' : ''}>${x}</option>`).join('')}</select></label><div data-o class="stack"></div>`;
    const draw = () => {
      const p = search(), list = kind === 'sorted' ? sorted : std, n = [10, 1000, 100000], est = { std: x => x / 2, sorted: x => Math.ceil(Math.log2(x)), hashed: () => 1 };
      $('[data-o]', root).innerHTML = `<ol class="cells">${list.map((x, i) => { const s = p.indexOf(i); return `<li class="${x === key ? 'hit' : s >= 0 ? 'seen' : ''}"><small>${kind === 'hashed' ? '' : 'row ' + (i + 1)}</small><b>${x}</b><span>${s >= 0 ? (x === key ? 'found, ' : '') + 'step ' + (s + 1) : ''}</span></li>`; }).join('')}</ol>
        <p aria-live="polite"><strong>${p.length} ${p.length === 1 ? 'step' : 'steps'}.</strong> ${TX[kind]}</p>
        ${grid(['Rows in the table', 'Standard: average steps', 'Sorted: at most about', 'Hashed'], n.map(x => [x.toLocaleString('en-US'), est.std(x).toLocaleString('en-US'), String(est.sorted(x)), '1']), { num: [0, 1, 2, 3], caption: 'What this means for larger tables' })}`;
    };
    AV.onSegmented(root, 'ik', v => { kind = v; draw(); }); $('[data-k]', root).addEventListener('change', e => { key = +e.target.value; draw(); }); draw();
  };

  /* memory against database, one statement at a time */
  AV.viz.memVsDb = root => {
    let s; const start = () => { s = { step: 0, mem: null, db: base(), msg: 'The program has started. The internal table does not exist yet. The database has three customers.', pm: null, pd: base() }; };
    const ST = [
      ['SELECT * FROM zd3_cust_00 INTO TABLE @DATA(itab).', () => { s.mem = base(); return 'The rows were **copied** into memory. The database is unchanged.'; }],
      ["itab[ 1 ]-city = 'Surat'.", () => { s.mem[0] = ['0001', 'Asha', 'Surat']; return 'Only the copy in memory changed. In the database, Asha still lives in Vadodara.'; }],
      ["DELETE itab WHERE customer_id = '0003'.", () => { s.mem = s.mem.filter(r => r[0] !== '0003'); return 'Meena is gone from memory, and still in the database.'; }],
      ['MODIFY zd3_cust_00 FROM TABLE @itab.', () => { s.db = s.db.map(r => s.mem.find(m => m[0] === r[0]) || r); return 'Now the database changed: the rows of the internal table were written. Meena stays, because a missing row in memory does not delete anything.'; }],
      ['COMMIT WORK.', () => 'The change is final and visible for all users.'],
      ['ENDMETHOD.   " the program ends', () => { s.mem = null; return 'The internal table disappears with the program. The database keeps its rows.'; }]];
    const draw = f => {
      root.innerHTML = `<ol class="stmts">${ST.map((x, i) => `<li class="${i < s.step ? 'done' : i === s.step ? 'next' : ''}"><code>${esc(AV.suffix(x[0]))}</code></li>`).join('')}</ol>
        <div class="row"><button type="button" class="btn primary" data-a="run"${s.step >= ST.length ? ' disabled' : ''}>${icon('play')}Run next statement</button><button type="button" class="btn" data-a="reset">${icon('reset')}Start again</button></div>
        <p aria-live="polite">${t(s.msg)}</p>
        <div class="cols"><div class="panel mem"><h4>Internal table <code>itab</code> <span class="tag">memory</span></h4>${s.mem ? grid(H, s.mem, { data: true, mark: s.pm ? diff(s.pm, s.mem) : () => 'new' }) : '<p class="muted">Does not exist</p>'}</div>
        <div class="panel tab"><h4>${esc(AV.suffix('ZD3_CUST_00'))} <span class="tag">SAP HANA</span></h4>${grid(H, s.db, { data: true, mark: diff(s.pd, s.db) })}</div></div>`;
      $('[data-a="run"]', root).addEventListener('click', () => { s.pm = s.mem && s.mem.map(r => r.slice()); s.pd = s.db; s.msg = ST[s.step][1](); s.step++; draw(s.step >= ST.length ? 'reset' : 'run'); });
      $('[data-a="reset"]', root).addEventListener('click', () => { start(); draw('run'); }); if (f) $(`[data-a="${f}"]`, root).focus();
    };
    start(); draw();
  };

  AV.viz.objectLab = root => {
    const B = shop.orders.map(o => [o.title, o.price]).slice(0, 5); let objs = [], n = 0, qty = 3, pick = 0;
    const draw = f => {
      root.innerHTML = `<div class="cols"><div class="panel abapc"><h4>Class ${esc(AV.suffix('ZCL_D3_BOOK_00'))}</h4><p><code>title</code>, <code>price</code>, <code>get_total( )</code></p><p>Static attribute <code>book_count</code> = <strong>${n}</strong></p>
          <label class="field"><span>Book for the new object</span><select class="input" data-b>${B.map((b, i) => `<option value="${i}"${i === pick ? ' selected' : ''}>${esc(b[0])}, ${b[1]}.00</option>`).join('')}</select></label>
          <div class="row"><button type="button" class="btn primary" data-a="new"${objs.length >= 4 ? ' disabled' : ''}>NEW: create object</button><button type="button" class="btn" data-a="reset">${icon('reset')}Start again</button></div></div>
        <div class="stack"><label class="field"><span>Quantity for get_total( )</span><input class="input" type="number" min="1" max="99" value="${qty}" data-q style="width:7rem"></label><div class="objs" aria-live="polite">${objs.map((o, i) => `<div class="node mem"><small>object ${i + 1}</small><b>${esc(o[0])}</b><span>title = ${esc(o[0])}</span><span>price = ${o[1]}.00</span><span>get_total( <i data-qn>${qty}</i> ) = <strong data-t="${i}">${shop.money(o[1] * qty)}</strong></span></div>`).join('') || '<p class="muted">No object yet. The class alone holds no book.</p>'}</div></div></div>`;
      $('[data-b]', root).addEventListener('change', e => { pick = +e.target.value; });
      $('[data-a="new"]', root).addEventListener('click', () => { objs.push(B[pick]); n++; pick = (pick + 1) % B.length; draw(objs.length >= 4 ? '[data-a="reset"]' : '[data-a="new"]'); });
      $('[data-a="reset"]', root).addEventListener('click', () => { objs = []; n = 0; draw('[data-a="new"]'); });
      $('[data-q]', root).addEventListener('input', e => { qty = Math.max(0, Math.min(99, Math.floor(+e.target.value) || 0)); objs.forEach((o, i) => { $(`[data-t="${i}"]`, root).textContent = shop.money(o[1] * qty); }); $$('[data-qn]', root).forEach(x => { x.textContent = qty; }); });
      if (f) $(f, root).focus();
    };
    draw();
  };

  AV.viz.visibility = root => {
    const W = { out: ['Another class or program', ['Public'], 'It uses the class from outside. It sees only the public section.'], sub: ['A subclass', ['Public', 'Protected'], 'It inherits from the class, so it also sees the protected section. This works only if the class is not `FINAL`.'], own: ['The class itself', ['Public', 'Protected', 'Private'], 'Its own methods can use everything.'] };
    const S = [['Public', 'PUBLIC SECTION', '`title`, `get_total`, `currency`'], ['Protected', 'PROTECTED SECTION', 'Help methods for subclasses'], ['Private', 'PRIVATE SECTION', '`price`']];
    root.innerHTML = AV.segmented('Who wants to use it?', Object.entries(W).map(([k, v]) => [k, v[0]]), 'out', 'vis') + '<div data-o class="stack"></div>';
    const draw = k => { $('[data-o]', root).innerHTML = `<div class="secs">${S.map(s => { const ok = W[k][1].includes(s[0]); return `<div class="${ok ? 'yes' : 'no'}">${icon(ok ? 'check' : 'close')}<div><b>${s[1]}</b><p>${t(s[2])}</p></div><span class="tag">${ok ? 'Allowed' : 'Not allowed'}</span></div>`; }).join('')}</div><p aria-live="polite">${t(W[k][2])}</p>`; };
    AV.onSegmented(root, 'vis', draw); draw('out');
  };

  AV.viz.dbOps = root => {
    const st = { op: 'insert', v: 0 };
    root.innerHTML = AV.segmented('Operation', AV.dbOps.map(o => [o.id, o.name]), 'insert', 'dop') + '<div data-o class="stack"></div>';
    const draw = () => {
      const o = AV.dbOps.find(x => x.id === st.op), box = $('[data-o]', root);
      box.innerHTML = `<div class="opcard"><div><h4>${o.name}: ${esc(o.purpose.toLowerCase())}</h4><p>${t(o.text)}</p></div><div><p class="lbl">Syntax</p>${syntax(o.syntax)}</div></div>
        ${o.danger ? `<aside class="note warn">${icon('warn')}<div><p>${t('DELETE removes data for good once it is committed. Practise it only on your own tables.')}</p></div></aside>` : ''}
        ${AV.segmented('Case', o.variants.map((v, i) => [String(i), v[0]]), '0', 'dva')}<div data-r class="stack"></div>
        <div class="cols"><section class="panel yes"><h4>Use it when</h4><p>${t(o.when)}</p></section><section class="panel no"><h4>Do not use it when</h4><p>${t(o.not)}</p></section></div>
        <div><h4>Common errors</h4>${AV.blocks([AV.B.list(o.errors)])}</div>
        <details class="fold"><summary>${icon('chevron')}<span>Complete example to run in Eclipse</span></summary><div class="fold-b">${AV.codeBlock(o.code)}</div></details>`;
      const run = i => {
        const v = o.variants[i], b = base(), r = v[2](b);
        $('[data-r]', box).innerHTML = `${syntax(v[1])}<div class="cols"><div>${grid(H, b, { data: true, caption: 'Database table before', mark: gone(r.rows) })}</div><div>${r.result ? grid(H, r.result, { data: true, caption: 'Result in the internal table', mark: () => 'hit' }) : grid(H, r.rows, { data: true, caption: 'Database table after', mark: diff(b, r.rows) })}</div></div>
          <div class="sys" aria-live="polite">${r.exc ? '<span class="tag bad">Exception CX_SY_OPEN_SQL_DB</span>' : `<span class="tag ${r.subrc ? 'warnt' : 'okt'}">sy-subrc = ${r.subrc}</span><span class="tag">sy-dbcnt = ${r.dbcnt}</span>`}<p>${r.warn ? '<strong>Be careful.</strong> ' : ''}${t(r.msg)}</p></div>`;
      };
      AV.onSegmented(box, 'dva', v => run(+v)); run(0);
    };
    AV.onSegmented(root, 'dop', v => { st.op = v; draw(); }); draw();
  };

  AV.viz.luwLab = root => {
    let s; const start = () => { s = { db: base(), me: base(), log: [], msg: 'Nothing has changed yet. Choose a change above.' }; };
    const A = {
      ins: ["INSERT customer 0004 Kiran", () => { if (s.me.some(r => r[0] === '0004')) return 'The key 0004 exists already: sy-subrc = 4, nothing happens.'; s.me = [...s.me, ['0004', 'Kiran', 'Surat']]; return 'Your program sees Kiran. Other users do not, because there was no commit yet.'; }],
      upd: ['UPDATE city of 0001 to Surat', () => { s.me = s.me.map(r => r[0] === '0001' ? ['0001', 'Asha', 'Surat'] : r); return 'Changed for your program only, until you commit.'; }],
      del: ['DELETE customer 0003', () => { if (!s.me.some(r => r[0] === '0003')) return 'No such row: sy-subrc = 4.'; s.me = s.me.filter(r => r[0] !== '0003'); return 'Deleted for your program. Everybody else still sees Meena.'; }],
      com: ['COMMIT WORK', () => { s.db = s.me.map(r => r.slice()); return 'All changes are now final and visible for everybody. A rollback can no longer undo them.'; }],
      rol: ['ROLLBACK WORK', () => { s.me = s.db.map(r => r.slice()); return 'All changes since the last commit are undone.'; }],
      err: ['Runtime error (not caught)', () => { s.me = s.db.map(r => r.slice()); return 'The program stops with a runtime error. The system rolls back all changes since the last commit.'; }]
    };
    const draw = f => {
      const open = JSON.stringify(s.me) !== JSON.stringify(s.db);
      root.innerHTML = `<div class="row">${['ins', 'upd', 'del'].map(k => `<button type="button" class="btn" data-a="${k}">${A[k][0]}</button>`).join('')}</div>
        <div class="row"><button type="button" class="btn primary" data-a="com">COMMIT WORK</button><button type="button" class="btn" data-a="rol">ROLLBACK WORK</button><button type="button" class="btn danger" data-a="err">${A.err[0]}</button><button type="button" class="btn ghost" data-a="reset">${icon('reset')}Start again</button></div>
        <p aria-live="polite">${t(s.msg)}</p>
        <div class="cols"><div class="panel abapc"><h4>Your program sees</h4>${grid(H, s.me, { data: true, mark: diff(s.db, s.me) })}<p>${open ? '<strong>Open changes.</strong> This LUW is not finished.' : 'No open changes.'}</p></div><div class="panel tab"><h4>Everybody else sees</h4>${grid(H, s.db, { data: true, mark: gone(s.me) })}<p class="muted">Only committed rows.</p></div></div>
        ${s.log.length ? `<p class="muted">Statements so far: ${s.log.map(esc).join(', ')}</p>` : ''}`;
      $$('[data-a]', root).forEach(b => b.addEventListener('click', () => { const k = b.dataset.a; if (k === 'reset') start(); else { s.msg = A[k][1](); s.log.push(A[k][0]); if (s.log.length > 8) s.log.shift(); } draw(`[data-a="${k}"]`); }));
      if (f) $(f, root).focus();
    };
    start(); draw();
  };

  AV.viz.opFlow = root => {
    const c = base(), mem = c.map(r => ['', ...r]), db = c.map(r => ['100', ...r]), HC = ['CLIENT', ...H];
    AV.nodeChain(root, [
      { id: 'c', cls: 'abapc', small: 'ABAP class', name: 'ZCL_D3_FILL_00', text: 'Started with F9', title: 'Eclipse calls the method main', body: `<p>${t('The class contains the code. It does not contain the data: the rows exist only while the program runs.')}</p>` },
      { id: 'm', cls: 'mem', small: 'Internal table', name: 'lt_customer', text: '3 rows in memory', title: 'VALUE #( ) creates the rows in memory', body: grid(HC, mem.map(r => r.map(x => x || '(empty)')), { data: true }) + '<p>The client is still empty. Nobody else can see these rows.</p>' },
      { id: 's', cls: 'abapc', small: 'ABAP SQL', name: 'INSERT', text: 'FROM TABLE @lt_customer', title: 'ABAP SQL sends the rows to the database', body: `<p>${t('One statement for all rows. It adds the client number, checks the primary key, and sets `sy-subrc` and `sy-dbcnt`.')}</p>` },
      { id: 'd', cls: 'tab', small: 'Database table', name: 'ZD3_CUST_00', text: 'Stored in SAP HANA', via: '', title: 'After COMMIT WORK the rows are permanent', body: grid(HC, db, { data: true }) },
      { id: 'p', cls: 'tab', small: 'Data Preview', name: 'F8', text: 'Look at the rows', title: 'Data preview in Eclipse', body: `<p>${t('Open the table and press **F8**. Eclipse reads the table with a SELECT and shows the rows of your client.')}</p>` }
    ]);
  };
})();
