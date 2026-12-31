/* Day 5 visualizers: SELECT builder, SQLScript, AMDP, exam preview and theory. Shared helpers come from day4.js. */
(() => {
  const { $, $$, t, esc, icon, grid } = AV, S = AV.shop, D4 = AV.d4, D5 = AV.d5, m = S.money, V = AV.viz;
  const seg = AV.segmented, on = AV.onSegmented, { live, field, select, check, nd, pickList } = AV.d4ui;
  const arr = `<span class="arr">${icon('chevron')}</span>`;
  const act = S.active(), of = id => act.filter(o => o.cust === id), ids = ['0001', '0002', '0003'];
  /* Back and Next buttons with a counter */
  const pager = (root, n, draw) => {
    let i = 0; const el = $('.d5-pager', root);
    el.innerHTML = `<button class="btn" data-back>Back</button><button class="btn primary" data-next>Next step</button><span class="muted" data-at></span>`;
    const b = $('[data-back]', el), x = $('[data-next]', el);
    const go = k => { i = k; b.disabled = i === 0; x.textContent = i === n() - 1 ? 'Start again' : 'Next step'; $('[data-at]', el).textContent = `Step ${i + 1} of ${n()}`; draw(i); };
    b.addEventListener('click', () => { go(i - 1); if (b.disabled) x.focus(); }); x.addEventListener('click', () => go(i === n() - 1 ? 0 : i + 1)); go(0); return go;
  };

  /* ---------- 1. SELECT ---------- */
  const TOT = { orders: ['COUNT( * ) AS orders', 'orders', r => r.length], books: ['SUM( quantity ) AS books', 'books', r => D4.sum(r, o => o.qty)], total: ['SUM( quantity * price ) AS total', 'total', r => m(D4.sum(r, S.amount))], avg: ['AVG( price AS DEC( 9, 2 ) ) AS average_price', 'average_price', r => m(D4.sum(r, o => o.price) / r.length)], ship: ["SUM( CASE WHEN order_status = 'S' THEN 1 ELSE 0 END ) AS shipped", 'shipped', r => r.filter(o => o.status === 'S').length] };
  const stmt = (fields, rest) => ['SELECT FROM zd3_order_00', ...fields.map((f, i) => (i ? '         ' : '  FIELDS ') + f + (i < fields.length - 1 ? ',' : '')), ...rest.map(r => '  ' + r), '  INTO TABLE @DATA(result).'].join('\n');
  const totals = (cols, groups, rest) => ({ code: stmt([...(groups ? ['customer_id'] : []), ...cols.map(c => TOT[c][0])], rest), head: [...(groups ? ['customer_id'] : []), ...cols.map(c => TOT[c][1])], num: cols.map((c, i) => i + (groups ? 1 : 0)) });
  const W = "WHERE order_status <> 'C'", G = ['GROUP BY customer_id', 'ORDER BY customer_id'], H = 'HAVING SUM( quantity * price ) > 1000', byC = (cols, f = () => true) => ids.map(of).filter(f).map(r => [r[0].cust, ...cols.map(c => String(TOT[c][2](r)))]);
  const ALL5 = ['orders', 'books', 'total', 'avg', 'ship'];
  const F = { label: ["CONCAT_WITH_SPACE( 'Order', order_id, 1 ) AS label", o => 'Order ' + o.id], title: ['UPPER( book_title ) AS title', o => o.title.toUpperCase()], title_length: ['LENGTH( book_title ) AS title_length', o => String(o.title.length)],
    status_text: ["CASE order_status WHEN 'N' THEN 'New'\n                           WHEN 'S' THEN 'Shipped' END AS status_text", o => o.status === 'C' ? null : S.statusText[o.status]], status_full: ["CASE order_status WHEN 'N' THEN 'New'\n                           WHEN 'S' THEN 'Shipped'\n                           ELSE 'Cancelled' END AS status_text", o => S.statusText[o.status]],
    pay_until: ['DATS_ADD_DAYS( order_date, 14 ) AS pay_until', o => D4.date(D5.addDays(o.date, 14))], days_old: ['DATS_DAYS_BETWEEN( order_date, @today ) AS days_old', o => String(D5.days(o.date, D5.key))] };
  const perRow = cols => ({ code: stmt(cols.map(c => F[c][0]), ['ORDER BY order_id']), head: cols.map(c => c === 'status_full' ? 'status_text' : c), rows: S.orders.map(o => cols.map(c => F[c][1](o))), num: cols.map((c, i) => /length|days/.test(c) ? i : -1) });
  const TRACK = {
    tot: ['Totals', [
      { t: 'Count and add up', q: 'The table has six orders. How many rows does this statement return?', o: ['6 rows', '3 rows', '1 row'], a: 2, why: 'Without `GROUP BY` the whole table is one group. The result is one row: 6 orders and 13 books.', ...totals(['orders', 'books'], false, []), rows: [[String(S.orders.length), String(D4.sum(S.orders, o => o.qty))]] },
      { t: 'WHERE', q: 'Order 001005 is cancelled and has 1 book. What is the value of `books` now?', o: ['12', '13', '5'], a: 0, why: '`WHERE` removes the cancelled order before anything is added up. 13 minus 1 is 12, and 5 orders are left.', ...totals(['orders', 'books'], false, [W]), rows: [[String(act.length), String(D4.sum(act, o => o.qty))]] },
      { t: 'GROUP BY', q: 'Now we group by customer. How many rows come back?', o: ['1 row', '3 rows', '5 rows'], a: 1, why: 'Three different customers have active orders, so there are three groups and three rows.', ...totals(['orders', 'books'], true, [W, ...G]), rows: byC(['orders', 'books']) },
      { t: 'SUM and AVG', q: 'Customer 0003 bought 1 book for 350.00 and 3 books for 360.00 each. What is `total`?', o: ['710.00', '355.00', '1430.00'], a: 2, why: 'The database multiplies in each row first: 350.00 and 1080.00. Then it adds up. `average_price` is 355.00, because `AVG( price )` looks at the two prices and not at the quantity.', ...totals(['orders', 'books', 'total', 'avg'], true, [W, ...G]), rows: byC(['orders', 'books', 'total', 'avg']) },
      { t: 'CASE', q: 'Customer 0001 has the orders 001001 (new) and 001003 (shipped). What is `shipped`?', o: ['2', '1', '0'], a: 1, why: 'The new order gives 0 and the shipped order gives 1. The sum is 1. This is how you count only some rows of a group.', ...totals(ALL5, true, [W, ...G]), rows: byC(ALL5) },
      { t: 'HAVING', q: 'The totals are 1797.00, 620.00 and 1430.00. Which customer disappears?', o: ['0002', '0001', '0003'], a: 0, why: '`HAVING` checks the finished totals. 620.00 is not above 1000, so the whole group 0002 is removed.', ...totals(ALL5, true, [W, G[0], H, G[1]]), rows: byC(ALL5, r => D4.sum(r, S.amount) > 1000) }]],
    txt: ['Text and dates', [
      { t: 'Join texts', q: 'What is the first `label`?', o: ['Order001001', 'Order 001001', '001001 Order'], a: 1, why: 'The third value says how many spaces stand between the texts. With plain `CONCAT` there would be no space.', ...perRow(['label']) },
      { t: 'UPPER and LENGTH', q: 'The field `book_title` has the type CHAR 40. What is `title_length` for SQL Guide?', o: ['40', '8', '9'], a: 2, why: '`LENGTH` ignores the spaces at the end of the field, but it counts the space between the words.', ...perRow(['label', 'title', 'title_length']) },
      { t: 'CASE', q: 'Order 001005 has the status C. The CASE knows only N and S. What does it return?', o: ['The value null', 'The text C', 'An error'], a: 0, why: 'No condition is true and there is no `ELSE`, so the result is null. In your class you see an empty text, because an ABAP field cannot hold null.', ...perRow(['label', 'title', 'title_length', 'status_text']) },
      { t: 'ELSE and dates', q: 'The order date is 2026-12-30. What is `pay_until`, 14 days later?', o: ['2027-01-14', '2027-01-13', '2026-12-44'], a: 1, why: 'December has 31 days. One day to the 31st, then 13 days in January. The function changes month and year for you. The new `ELSE` also gives the cancelled order a text.', ...perRow(['label', 'title', 'title_length', 'status_full', 'pay_until']) },
      { t: 'Days between', q: `We say that today is ${D4.date(D5.key)}. What is \`days_old\`?`, o: ['-6', '5', '6'], a: 2, why: 'The function counts from the first date to the second one. The later date stands second, so the number is positive. In your own class you see the days up to your date.', ...perRow(['label', 'title', 'title_length', 'status_full', 'pay_until', 'days_old']) }]]
  };
  const kept = { tot: { i: 0, pick: {} }, txt: { i: 0, pick: {} } }; let track = 'tot';
  const bare = l => l.trim().replace(/^FIELDS /, '').replace(/,$/, '');   // compare lines without their place in the list
  V.day5Builder = root => {
    root.innerHTML = `<div>${seg('Statement', Object.entries(TRACK).map(([k, v]) => [k, v[0]]), track, 'tr')}</div><ol class="d5-steps"></ol><div class="d5-code"></div><div class="d5-ask"></div>`;
    const draw = focus => {
      const L = TRACK[track][1], k = kept[track], s = L[k.i], p = k.pick[k.i], done = p !== undefined, last = k.i === L.length - 1, old = k.i ? new Set(L[k.i - 1].code.split('\n').map(bare)) : null;
      $('.d5-steps', root).innerHTML = L.map((x, i) => `<li><button data-s="${i}"${i === k.i ? ' aria-current="step"' : ''}${i > 0 && k.pick[i - 1] === undefined ? ' disabled' : ''}><b>${i + 1}</b><span>${esc(x.t)}</span>${k.pick[i] !== undefined ? `<i>${icon('check')}<span class="sr">done</span></i>` : ''}</button></li>`).join('');
      live($('.d5-code', root), `Step ${k.i + 1}: ${s.t}`, s.code, 'abap', i => old && !old.has(bare(s.code.split('\n')[i])) ? 'd5-new' : '');
      $('.d5-ask', root).innerHTML = `<div class="d5-q"><p class="d5-qt" tabindex="-1"><strong>Predict:</strong> ${t(s.q)}</p><div class="d5-opts" role="group" aria-label="Your prediction">${s.o.map((o, i) => `<button class="d5-opt${done ? (i === s.a ? ' right' : i === p ? ' wrong' : '') : ''}" data-o="${i}"${done ? ' disabled' : ''}>${esc(o)}${done && i === s.a ? icon('check') + '<span class="sr">right</span>' : done && i === p ? icon('close') + '<span class="sr">your answer, wrong</span>' : ''}</button>`).join('')}</div></div>
        ${done ? `<p class="d4-say" tabindex="-1"><strong>${p === s.a ? 'Right.' : 'Not quite.'}</strong> ${t(s.why)}</p>${grid(s.head, s.rows, { data: true, num: s.num, caption: `Result: ${s.rows.length} ${s.rows.length === 1 ? 'row' : 'rows'}` })}<div class="row mid"><button class="btn primary" data-go>${last ? (track === 'tot' ? 'Go on with text and dates' : 'Start again') : 'Add the next part'}</button><button class="btn" data-redo>Predict again</button></div>` : ''}`;
      $$('[data-s]', root).forEach(b => b.addEventListener('click', () => { k.i = +b.dataset.s; draw('.d5-qt'); }));
      $$('[data-o]', root).forEach(b => b.addEventListener('click', () => { k.pick[k.i] = +b.dataset.o; draw('.d4-say'); }));
      const go = $('[data-go]', root), redo = $('[data-redo]', root);
      if (go) go.addEventListener('click', () => { if (!last) { k.i++; draw('.d5-qt'); } else if (track === 'tot') $('[data-v="txt"]', root).click(); else { kept[track] = { i: 0, pick: {} }; draw('.d5-qt'); } });
      if (redo) redo.addEventListener('click', () => { delete k.pick[k.i]; draw('.d5-qt'); });
      if (focus) $(focus, root).focus({ preventScroll: focus === '.d4-say' });
    };
    on(root, 'tr', v => { track = v; draw(); }); draw();
  };

  V.day5Flow = root => {
    const oh = ['order_id', 'customer_id', 'quantity', 'price', 'order_status'], or = o => [o.id, o.cust, String(o.qty), m(o.price), o.status], big = byC(['orders', 'total'], r => D4.sum(r, S.amount) > 1000);
    const sorted = [...act].sort((a, b) => a.cust < b.cust ? -1 : a.cust > b.cust ? 1 : a.id < b.id ? -1 : 1), color = i => 'd4-g' + ids.indexOf(sorted[i].cust);
    const ST = {
      from: ['FROM', '6 rows', 'The database starts with the table. All six orders are there.', () => grid(oh, S.orders.map(or), { data: true, num: [2, 3] })],
      where: ['WHERE', '5 rows', "`WHERE order_status <> 'C'` looks at each row alone. Order 001005 is cancelled and leaves. No total exists yet, so a condition on a total is impossible here.", () => grid(oh, S.orders.map(or), { data: true, num: [2, 3], mark: r => r[4] === 'C' ? 'miss' : 'hit' })],
      group: ['GROUP BY', '3 groups', 'Rows with the same `customer_id` go into one group. Each colour is one group. Now the totals can be calculated.', () => grid(oh, sorted.map(or), { data: true, num: [2, 3], mark: (r, i) => color(i) })],
      having: ['HAVING', '2 groups', '`HAVING SUM( quantity * price ) > 1000` looks at whole groups. Group 0002 has only 620.00 and leaves.', () => grid(['customer_id', 'SUM( quantity * price )'], byC(['total']), { data: true, num: [1], mark: r => +r[1] > 1000 ? 'hit' : 'miss' })],
      fields: ['FIELDS', '2 rows', 'Only now the columns of the result are built: names after `AS`, calculations, `CASE` and functions.', () => grid(['customer_id', 'orders', 'total'], big, { data: true, num: [1, 2] })],
      order: ['ORDER BY', '2 rows', 'The last station sorts the finished rows. Without it the order is not defined.', () => grid(['customer_id', 'orders', 'total'], [...big].sort((a, b) => a[0] < b[0] ? -1 : 1), { data: true, num: [1, 2] })]
    };
    root.innerHTML = `<div class="flow d5-flow">${Object.entries(ST).map(([k, s]) => `<button class="node mem" data-k="${k}" aria-pressed="false"><b>${s[0]}</b><span>${s[1]}</span></button>`).join(arr)}</div><p class="d4-say" role="status"></p><div class="d4-res"></div>`;
    pickList(root, '[data-k]', k => { $('.d4-say', root).innerHTML = t(ST[k][2]); $('.d4-res', root).innerHTML = ST[k][3](); }, 'from');
  };

  const cut = s => s.replace(/ +$/, ''), lit = s => `'${s.replace(/'/g, "''")}'`;
  const A = ['a', 'Text', 'ABAP Basics'], DA = ['d', 'Date', '20261230', 'date'], N = (l, v) => ['n', l, v, 'number'];
  const FN = {
    CONCAT: ['txt', [['a', 'First text', 'SAP '], ['b', 'Second text', 'HANA']], v => cut(cut(v.a) + cut(v.b)), v => `CONCAT( ${lit(v.a)}, ${lit(v.b)} )`, 'The space at the end of the first text is lost.'],
    CONCAT_WITH_SPACE: ['txt', [['a', 'First text', 'SAP'], ['b', 'Second text', 'HANA'], N('Spaces', 1)], v => cut(v.a) + ' '.repeat(Math.max(1, v.n)) + cut(v.b), v => `CONCAT_WITH_SPACE( ${lit(v.a)}, ${lit(v.b)}, ${Math.max(1, v.n)} )`, 'At least one space is needed.'],
    LENGTH: ['txt', [A], v => cut(v.a).length, v => `LENGTH( ${lit(v.a)} )`, 'Spaces at the end do not count, spaces between words do.'],
    LEFT: ['txt', [A, N('Characters', 4)], v => cut(v.a).slice(0, v.n), v => `LEFT( ${lit(v.a)}, ${v.n} )`, 'The number must not be larger than the length of the text field.'],
    RIGHT: ['txt', [A, N('Characters', 6)], v => v.n ? cut(v.a).slice(-v.n) : '', v => `RIGHT( ${lit(v.a)}, ${v.n} )`, 'Counts from the last character that is not a space.'],
    SUBSTRING: ['txt', [A, ['p', 'Position', 6, 'number'], N('Characters', 3)], v => cut(v.a).slice(Math.max(1, v.p) - 1, Math.max(1, v.p) - 1 + v.n), v => `SUBSTRING( ${lit(v.a)}, ${Math.max(1, v.p)}, ${v.n} )`, 'The first character has position 1. In ABAP itself, an offset starts with 0.'],
    UPPER: ['txt', [A], v => cut(v.a).toUpperCase(), v => `UPPER( ${lit(v.a)} )`, 'Useful to compare texts without caring about large and small letters.'],
    REPLACE: ['txt', [A, ['b', 'Search for', 'Basics'], ['c', 'Replace with', 'Expert']], v => v.b ? cut(v.a).split(v.b).join(v.c) : cut(v.a), v => `REPLACE( ${lit(v.a)}, ${lit(v.b)}, ${lit(v.c)} )`, 'Every occurrence is replaced. Large and small letters must match.'],
    DATS_DAYS_BETWEEN: ['dat', [['d', 'First date', '20261230', 'date'], ['e', 'Second date', D5.key, 'date']], v => D5.days(v.d, v.e), v => `DATS_DAYS_BETWEEN( '${v.d}', '${v.e}' )`, 'If the second date is earlier, the result is negative.'],
    DATS_ADD_DAYS: ['dat', [DA, N('Days', 14)], v => D5.addDays(v.d, v.n), v => `DATS_ADD_DAYS( '${v.d}', ${v.n} )`, 'A negative number goes back in time.'],
    DATS_ADD_MONTHS: ['dat', [['d', 'Date', '20270131', 'date'], N('Months', 1)], v => D5.addMonths(v.d, v.n), v => `DATS_ADD_MONTHS( '${v.d}', ${v.n} )`, 'February has no day 31, so you get the last day of February.'],
    DATS_IS_VALID: ['dat', [['a', 'Eight digits', '20270230']], v => D5.validDate(v.a) ? 1 : 0, v => `DATS_IS_VALID( ${lit(v.a)} )`, '1 means valid, 0 means not valid. The value 00000000 is not valid.'],
    EXTRACT_MONTH: ['dat', [DA], v => +v.d.slice(4, 6), v => `EXTRACT_MONTH( '${v.d}' )`, 'The result is a number. There are also EXTRACT_YEAR and EXTRACT_DAY.'],
    DAYNAME: ['dat', [DA], v => ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][new Date(`${D4.date(v.d)}T00:00:00Z`).getUTCDay()], v => `DAYNAME( '${v.d}' )`, 'The name is always English and in upper case.']
  };
  V.day5Func = root => {
    let kind = 'txt', fn = 'CONCAT', v = {};
    root.innerHTML = `<div class="row">${field('Kind', seg('Kind', [['txt', 'Text'], ['dat', 'Date']], kind, 'fk'))}<div class="d5-fs"></div></div><div class="row d5-in"></div><div class="d5-code"></div><div class="d5-out" role="status"></div>`;
    const show = () => {
      const f = FN[fn], r = String(f[2](v));
      live($('.d5-code', root), 'Expression in the field list', f[3](v));
      $('.d5-out', root).innerHTML = `<p class="muted">Result</p><p class="d5-val"><code>${esc(r).replace(/ /g, '\u00a0') || '(empty)'}</code></p><p>${t((/^\d{8}$/.test(r) ? `This is the date ${D4.date(r)}. ` : '') + f[4])}</p>`;
    };
    const inputs = () => {
      const f = FN[fn]; v = {}; f[1].forEach(([k, , d]) => { v[k] = d; });
      $('.d5-in', root).innerHTML = f[1].map(([k, l, d, ty]) => `<label class="field"><span>${esc(l)}</span><input class="input" data-i="${k}" type="${ty || 'text'}" value="${esc(ty === 'date' ? D4.date(d) : d)}"${ty === 'number' ? ` min="${/^DATS/.test(fn) ? -999 : 0}" max="999"` : ty ? '' : ' maxlength="30"'} autocomplete="off"></label>`).join('');
      $$('[data-i]', root).forEach(e => e.addEventListener('input', () => { const k = e.dataset.i; if (e.type === 'date') { const d = e.value.replace(/-/g, ''); if (D5.validDate(d)) v[k] = d; } else v[k] = e.type === 'number' ? Math.max(+e.min, Math.min(999, Math.trunc(+e.value) || 0)) : e.value; show(); }));
      show();
    };
    const names = () => { const L = Object.keys(FN).filter(k => FN[k][0] === kind); fn = L[0]; $('.d5-fs', root).innerHTML = select('Function', 'fn', L.map(k => [k, k]), fn); $('select', root).addEventListener('change', e => { fn = e.target.value; inputs(); }); inputs(); };
    on(root, 'fk', x => { kind = x; names(); }); names();
  };

  /* ---------- 2. SQLScript ---------- */
  V.day5Script = root => {
    const sales = D4.sales(), big = sales.filter(r => r.amount >= 1000), g = (r, c) => grid(['CUSTOMER_ID', 'TOTAL'], r.map(x => [x.id, m(x.amount)]), { data: true, num: [1], caption: c });
    /* f: [segments of the example that are active, text, scalar variables, tables] */
    const RUNS = { tab: ['d5-block', [
      [[0], 'The block starts. No variable exists yet.', [], ''],
      [[1], 'The scalar variable gets its value.', [['lv_minimum', '1000.00']], ''],
      [[3], 'The first `SELECT` runs over the order table. Its result is kept in `lt_sales`. Nothing is sent to ABAP.', [['lv_minimum', '1000.00']], g(sales, 'lt_sales')],
      [[5], 'The second `SELECT` reads `:lt_sales`, not the order table. Only totals from 1000 stay.', [['lv_minimum', '1000.00']], g(sales, 'lt_sales') + g(big, 'lt_big')],
      [[7], 'The last `SELECT` returns the rows, the largest total first.', [['lv_minimum', '1000.00']], g([...big].sort((a, b) => b.amount - a.amount), 'Result of the block')]]],
    loop: ['d5-loop', [
      [[1], 'Two variables. `lv_price` starts with 300, `lv_round` has no value yet.', [['lv_price', '300.00'], ['lv_round', 'null']], ''],
      [[3, 4], 'Round 1: ten percent less.', [['lv_price', '270.00'], ['lv_round', '1']], ''],
      [[5], '270 is not below 250. The loop goes on.', [['lv_price', '270.00'], ['lv_round', '1']], ''],
      [[3, 4], 'Round 2: again ten percent less.', [['lv_price', '243.00'], ['lv_round', '2']], ''],
      [[5], '243 is below 250. `BREAK` leaves the loop, rounds 3 to 5 never run.', [['lv_price', '243.00'], ['lv_round', '2']], ''],
      [[8], 'The variables are shown as one row of the table `DUMMY`.', [['lv_price', '243.00'], ['lv_round', '2']], grid(['ROUNDS', 'PRICE'], [['2', '243.00']], { data: true, num: [0, 1], caption: 'Result of the block' })]]] };
    let k = 'tab';
    root.innerHTML = `<div>${seg('Example', [['tab', 'Table variables'], ['loop', 'FOR and IF']], k, 'ex')}</div><div class="d4-two"><div class="d5-code"></div><div class="d5-mem"><p class="d4-say" role="status"></p><div class="d5-vars"></div><div class="d4-res"></div></div></div><div class="row mid d5-pager"></div>`;
    const go = pager(root, () => RUNS[k][1].length, i => {
      const [id, fr] = RUNS[k], [segs, txt, vars, tabs] = fr[i], S0 = AV.code[id].segs, owner = S0.flatMap((s, n) => s[0].split('\n').map(() => n));
      live($('.d5-code', root), 'SQLScript block', AV.code[id].text, 'sql', l => segs.includes(owner[l]) ? 'd5-on' : '');
      $('.d4-say', root).innerHTML = t(txt); $('.d5-vars', root).innerHTML = vars.map(([n, v]) => `<p><code>${n}</code><b>${v}</b></p>`).join(''); $('.d4-res', root).innerHTML = tabs;
    });
    on(root, 'ex', v => { k = v; go(0); });
  };

  V.day5Kinds = root => {
    const K = {
      proc: ['Procedure', 'client', 'GET_SALES', 'one or more tables and values', "CALL get_sales( '100', ? );", 'A procedure is called with its own statement. You cannot use it inside a `SELECT`. It is the only one of the three that may return several tables, and that may change data.'],
      scalar: ['Scalar function', 'price, percent', 'NET_PRICE', 'one value', 'SELECT book_title, net_price( price, 10 ) AS net\n  FROM zd3_order_00;', 'A scalar function stands where a single value may stand: in the column list or in a condition. It runs once for each row, so keep it small.'],
      table: ['Table function', 'client, customer', 'ORDERS_OF', 'one table', "SELECT order_id, amount\n  FROM orders_of( '100', '0001' )\n WHERE amount > 500;", 'A table function stands after `FROM`. You can filter, sort and join its rows, like a view with parameters. The CDS table function is built on this kind.']
    };
    root.innerHTML = `<div>${seg('Kind', Object.entries(K).map(([k, v]) => [k, v[0]]), 'proc', 'kd')}</div><div class="flow d5-io"></div><p class="d4-say" role="status"></p><div class="d5-code"></div>`;
    const draw = k => { const [, i, n, o, c, x] = K[k]; $('.d5-io', root).innerHTML = `<div class="node mem"><small>In</small><b>${i}</b></div>${arr}<div class="node tab"><small>In the database</small><b>${n}</b></div>${arr}<div class="node mem"><small>Out</small><b>${o}</b></div>`; $('.d4-say', root).innerHTML = t(x); live($('.d5-code', root), 'How you use it', c, 'sql'); };
    on(root, 'kd', draw); draw('proc');
  };

  /* ---------- 4. AMDP ---------- */
  V.day5Call = root => {
    const BOX = [['abapc', 'ABAP class', 'ZCL_D5_SALESRUN_00', 'the caller'], ['abapc', 'AMDP class', 'ZCL_D5_SALES_00', 'holds the source code'], ['tab', 'SAP HANA', 'GET_SALES', 'the procedure runs here'], ['tab', 'Table', 'ZD3_ORDER_00', 'the rows']];
    const ST = [
      [[0], 'Your class calls a method. The line looks like any other method call.', 'zcl_d5_sales_00=>get_sales( ... ).', 'abap'],
      [[1], 'ABAP sees that this is an AMDP method. If the procedure does not exist in the database yet, or if the source is newer, ABAP creates it now.', '" done by ABAP: create the procedure\n" ZCL_D5_SALES_00=>GET_SALES', 'abap'],
      [[1, 2], 'The input parameters are copied to the database. This is why they need `VALUE( )`.', "iv_client = '100'", 'sql'],
      [[2, 3], 'The SQLScript runs inside SAP HANA, next to the data. Five order rows become three result rows.', 'et_sales = SELECT customer_id, ... FROM zd3_order_00 ...;', 'sql'],
      [[2, 0], 'Only the three result rows travel back. They arrive in the internal table of your class.', 'IMPORTING et_sales = DATA(sales)', 'abap'],
      [[0], 'From here on it is normal ABAP. You loop over the rows and print them.', 'LOOP AT sales INTO DATA(row).', 'abap']];
    root.innerHTML = `<div class="flow d5-way"></div><p class="d4-say" role="status"></p><div class="d5-code"></div><div class="row mid d5-pager"></div>`;
    pager(root, () => ST.length, i => {
      const [hot, txt, c, l] = ST[i];
      $('.d5-way', root).innerHTML = BOX.map(([cl, s, n, x], j) => `<div class="node ${cl}${hot.includes(j) ? ' on' : ' d5-dim'}">${nd(cl, s, n, x)}</div>`).join(arr);
      $('.d4-say', root).innerHTML = t(txt); live($('.d5-code', root), 'What happens', c, l);
    });
  };

  V.day5Client = root => {
    const other = [{ id: '001001', cust: '0001', qty: 10, price: 500, status: 'N' }, { id: '001002', cust: '0002', qty: 4, price: 250, status: 'N' }, { id: '001003', cust: '0003', qty: 2, price: 90, status: 'S' }].map(o => ({ ...o, client: '200' }));
    const rows = [...S.orders.map(o => ({ ...o, client: '100' })), ...other];
    root.innerHTML = `${check('cl', '`WHERE client = :iv_client` is in the method', false)}<div class="d4-two"><div class="d4-src"></div><div class="d5-side"><div class="d4-res"></div><p class="d4-say" role="status"></p></div></div>`;
    const draw = () => {
      const f = $('input', root).checked, hit = o => o.status !== 'C' && (!f || o.client === '100');
      $('.d4-src', root).innerHTML = grid(['client', 'order_id', 'customer_id', 'amount', 'Read?'], rows.map(o => [o.client, o.id, o.cust, m(S.amount(o)), hit(o) ? 'yes' : 'no']), { data: true, num: [3], caption: '`ZD3_ORDER_00` in the database, all clients', mark: (r, i) => !hit(rows[i]) ? '' : rows[i].client === '100' ? 'hit' : 'miss' });
      const res = ids.map(id => rows.filter(o => o.cust === id && hit(o)));
      $('.d4-res', root).innerHTML = grid(['customer_id', 'orders', 'total'], res.map(r => [r[0].cust, String(r.length), m(D4.sum(r, S.amount))]), { data: true, num: [1, 2], caption: 'Result in client 100' });
      $('.d4-say', root).innerHTML = t(f ? 'Correct. Only the rows of client 100 are read, and the totals are the ones you know.' : '**Wrong totals, and no error message.** The rows of client 200 (red) belong to other people, but they are added too. In a training system with only one client you would not even notice.');
    };
    $('input', root).addEventListener('change', draw); draw();
  };

  const REP = [['CLASS zcl_d5_try_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.'], ['  PUBLIC SECTION.'],
    ['    INTERFACES if_oo_adt_classrun.', '    INTERFACES if_amdp_marker_hdb.', 'The marker interface was missing. Without it, `BY DATABASE PROCEDURE` is not allowed.'],
    ['    TYPES: BEGIN OF ty_city,'], ['             city      TYPE zd3_cust_00-city,'], ['             customers TYPE i,'], ['           END OF ty_city,'], ['           tt_city TYPE STANDARD TABLE OF ty_city WITH EMPTY KEY.'], ['    CLASS-METHODS count_cities'],
    ['      IMPORTING iv_client      TYPE mandt', '      IMPORTING VALUE(iv_client) TYPE mandt', 'AMDP parameters must be passed by value, so `VALUE( )` is needed.'],
    ['      EXPORTING VALUE(et_city) TYPE tt_city.'], ['ENDCLASS.'], [''], ['CLASS zcl_d5_try_00 IMPLEMENTATION.'], ['  METHOD count_cities BY DATABASE PROCEDURE'], ['                      FOR HDB LANGUAGE SQLSCRIPT'],
    ['                      OPTIONS READ-ONLY.', '                      OPTIONS READ-ONLY USING zd3_cust_00.', 'The table is used in the body, so it must be listed after `USING`.'],
    ['    et_city = SELECT city, CAST( COUNT( * ) AS INTEGER ) AS customers'], ['                FROM zd3_cust_00'],
    ["               WHERE city <> ''", "               WHERE client = :iv_client AND city <> ''", 'The client was not filtered. The parameter was there, but nobody used it.'],
    ['               GROUP BY city.', '               GROUP BY city;', 'A SQLScript statement ends with a semicolon, not with a period.'], ['  ENDMETHOD.'], ['ENDCLASS.']];
  V.day5Repair = root => {
    const found = new Set(), all = REP.map((l, i) => i).filter(i => REP[i][1]);
    root.innerHTML = `<div class="d5-rep" role="group" aria-label="Class with five mistakes"></div><p class="d4-say" role="status">Read the class first. Which line cannot work?</p><div class="row mid"><button class="btn" data-show>Show all mistakes</button><button class="btn" data-reset>${icon('reset')}<span>Start again</span></button><span class="muted" data-n></span></div>`;
    const draw = focus => {
      const src = AV.highlightLines(AV.suffix(REP.map((l, i) => found.has(i) ? l[1] : l[0]).join('\n')), 'abap');
      $('.d5-rep', root).innerHTML = REP.map((l, i) => l[0] ? `<button data-l="${i}" class="${found.has(i) ? 'ok' : ''}"><span class="no" aria-hidden="true">${i + 1}</span><span>${src[i]}</span>${found.has(i) ? icon('check') : ''}</button>` : '<span class="gap"></span>').join('');
      $('[data-n]', root).textContent = `${found.size} of ${all.length} found`; $('[data-show]', root).disabled = found.size === all.length;
      $$('[data-l]', root).forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.l, l = REP[i]; const say = $('.d4-say', root);
        if (!l[1]) { say.innerHTML = t(`Line ${i + 1} is fine. Look again.`); return; }
        found.add(i); draw(i); say.innerHTML = t(`**Repaired, line ${i + 1}.** ${l[2]}${found.size === all.length ? ' All five mistakes are found. This class can be activated.' : ''}`);
      }));
      if (focus !== undefined) $(`[data-l="${focus}"]`, root).focus();
    };
    $('[data-show]', root).addEventListener('click', () => { all.forEach(i => found.add(i)); draw(); $('.d4-say', root).innerHTML = `<ul class="dots">${all.map(i => `<li>${t(`Line ${i + 1}: ${REP[i][2]}`)}</li>`).join('')}</ul>`; });
    $('[data-reset]', root).addEventListener('click', () => { found.clear(); draw(); $('.d4-say', root).textContent = 'Read the class first. Which line cannot work?'; }); draw();
  };

  V.day5Tf = root => {
    const K = {
      read: ['mem', 'Reader', 'SELECT or CDS view', 'Any ABAP SQL statement or another CDS view. It sees only the CDS name and does not know that SQLScript is behind it.', 'SELECT FROM zd5_tf_custbooks_00\n  FIELDS customer_name, books\n  INTO TABLE @DATA(rows).', 'abap'],
      ddl: ['cdsc', 'Table function', 'ZD5_TF_CUSTBOOKS_00', 'The CDS part: parameters and columns, but no `select`. It points to the method.', 'implemented by method\n  zcl_d5_custbooks_00=>get_data;', 'cds'],
      cls: ['abapc', 'AMDP class', 'ZCL_D5_CUSTBOOKS_00', 'The class with the SQLScript. The method points back to the table function and takes its parameters and columns from there.', 'CLASS-METHODS get_data\n  FOR TABLE FUNCTION zd5_tf_custbooks_00.', 'abap'],
      db: ['tab', 'SAP HANA', 'Function in the database', 'ABAP creates it from the method when it is used for the first time. You never create or change it by hand.', "RETURN SELECT o.client, c.customer_id, ...\n  FROM zd3_order_00 AS o ...;", 'sql']
    };
    root.innerHTML = `<div class="flow d5-way">${Object.entries(K).map(([k, v]) => `<button class="node ${v[0]}" data-k="${k}" aria-pressed="false">${nd('', v[1], v[2])}</button>`).join(arr)}</div><p class="d4-say" role="status"></p><div class="d5-code"></div>`;
    pickList(root, '[data-k]', k => { $('.d4-say', root).innerHTML = t(K[k][3]); live($('.d5-code', root), K[k][1], K[k][4], K[k][5]); }, 'ddl');
  };

  /* ---------- 7. exam ---------- */
  V.day5Preview = root => {
    root.innerHTML = `<div class="row"><label class="field"><span>Date of your preview</span><input class="input" type="date" value="${D4.date(D5.today())}"></label></div><div class="d4-res"></div>`;
    const inp = $('input', root), draw = () => { const d = inp.value.replace(/-/g, ''); if (!D5.validDate(d)) return;
      $('.d4-res', root).innerHTML = grid(['OrderNo', 'Item', 'Quantity', 'UnitPrice', 'OrderDate', 'OrderStatus', 'TotalAmount', 'StatusText', 'DaysSinceOrder'], D5.items.map(o => [o.id, o.item, String(o.qty), m(o.price), D4.date(o.date), o.status, m(o.qty * o.price), D5.itemText[o.status] || 'Unknown', String(D5.days(o.date, d))]), { data: true, num: [2, 3, 6, 8], caption: `Expected preview on ${D4.date(d)}: ${D5.items.length} rows` }); };
    inp.addEventListener('input', draw); draw();
  };

  /* ---------- 8. theory ---------- */
  V.day5Store = root => {
    const NEW = ['Clean Code', 'SQL Guide', 'RAP Story', 'Git Handbook', 'Eclipse Tips', 'Python Start'];
    const start = () => ({ main: ['ABAP Basics', 'HANA Story'], delta: [], data: ['ABAP Basics', 'HANA Story'], log: [], n: 0, off: false }); let s = start();
    root.innerHTML = `<div class="row d5-acts"><button class="btn primary" data-a="ins">Insert a row</button><button class="btn" data-a="merge">Delta merge</button><button class="btn" data-a="save">Savepoint</button><button class="btn" data-a="off"></button><button class="btn" data-a="reset">${icon('reset')}<span>Reset</span></button></div><div class="d5-store"></div><p class="d4-say" role="status"></p>`;
    const box = (c, h, x, rows, off) => `<div class="panel ${c}"><h4>${h}</h4><p class="muted">${x}</p>${off ? '<p class="d4-empty">No power, memory is empty</p>' : rows.length ? `<ul class="d5-rows">${rows.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : '<p class="d4-empty">empty</p>'}</div>`;
    const draw = say => {
      $('.d5-store', root).innerHTML = `<div class="d5-mem2${s.off ? ' off' : ''}"><p>In memory</p>${box('d5-main', 'Main storage', 'compressed, fast to read', s.main, s.off)}${box('d5-delta', 'Delta storage', 'takes every change', s.delta, s.off)}</div><div class="d5-disk"><p>On disk</p>${box('', 'Data volume', 'written by savepoints', s.data)}${box('', 'Log volume', 'changes since the last savepoint', s.log)}</div>`;
      $$('[data-a]', root).forEach(b => { const a = b.dataset.a; b.disabled = (s.off && !/off|reset/.test(a)) || (a === 'ins' && s.n === NEW.length); }); $('[data-a="off"]', root).textContent = s.off ? 'Start the server again' : 'Power failure';
      $('.d4-say', root).innerHTML = t(say);
    };
    const D = {
      ins: () => { const r = NEW[s.n++]; s.delta.push(r); s.log.push('INSERT ' + r); return `The row **${r}** goes into the delta storage. At commit the change is also written to the log on disk. The main storage is not touched.`; },
      merge: () => { if (!s.delta.length) return 'The delta storage is empty. There is nothing to merge.'; const n = s.delta.length; s.main.push(...s.delta); s.delta = []; s.data = [...s.main]; s.log = []; return `${n} ${n === 1 ? 'row moves' : 'rows move'} from the delta storage into the main storage, compressed and fast to read. The new main storage is also written to disk. SAP HANA starts a merge by itself when it is useful.`; },
      save: () => { s.data = [...s.main, ...s.delta]; s.log = []; return 'The savepoint writes the changed data from memory to the data volume. After a failure, only newer changes must be read from the log. The rows in memory stay where they are.'; },
      off: () => {
        if (!s.off) { s.off = true; return 'The memory loses its content. Look at the disk: the data volume and the log are still there. Start the server again.'; }
        s.off = false; const n = s.log.length, a = s.data.filter(r => !s.main.includes(r)); s.delta = [...a, ...s.log.map(x => x.replace('INSERT ', ''))]; return `**Nothing is lost.** ${s.data.length} rows came back from the data volume, ${n} ${n === 1 ? 'row was' : 'rows were'} repeated from the log.`; },
      reset: () => { s = start(); return 'Two rows are in the main storage. Insert some rows.'; }
    };
    $$('[data-a]', root).forEach(b => b.addEventListener('click', () => draw(D[b.dataset.a]()))); draw('Two rows are in the main storage. Insert some rows.');
  };

  V.day5Load = root => {
    const L = {
      test: ['A few rows for a test', 'Your class', 'INSERT in ABAP', 'Like the fill class of today. ABAP fills the client, checks the types and handles the commit.'],
      csv: ['One CSV file, once', 'CSV file', 'IMPORT FROM', 'SAP HANA reads the file and adds the rows to an existing table. It needs a database user with the IMPORT privilege.'],
      hdi: ['Start data of a SAP HANA project', 'CSV file in the project', '.hdbtabledata', 'In a project with HDI, `.hdbtable` describes the table and `.hdbtabledata` connects it with a CSV file. Both are deployed together, so every new system gets the same rows.'],
      etl: ['Every night, from several systems', 'Several sources', 'SAP Data Services', 'A tool for extracting, transforming and loading (ETL). It cleans and changes the data on the way, and it runs on a schedule.'],
      real: ['Changes within seconds', 'SAP ERP or other database', 'SLT or SDI', 'Replication. SAP Landscape Transformation (SLT) works with triggers in the source system. Smart Data Integration (SDI) is part of the SAP HANA family and can also change data on the way.'],
      none: ['Needed only now and then', 'Remote system', 'No loading', 'Do not copy at all. Create a virtual table and read the data where it is. See the next section.']
    };
    root.innerHTML = `<div class="d5-pick" role="group" aria-label="Situation">${Object.entries(L).map(([k, v]) => `<button class="btn" data-k="${k}" aria-pressed="false">${v[0]}</button>`).join('')}</div><div class="flow d5-io"></div><p class="d4-say" role="status"></p>`;
    pickList(root, '[data-k]', k => { const v = L[k]; $('.d5-io', root).innerHTML = `<div class="node mem"><small>Source</small><b>${v[1]}</b></div>${arr}<div class="node abapc"><small>Way</small><b>${v[2]}</b></div>${arr}<div class="node tab${k === 'none' ? ' d4-off' : ''}"><small>Target</small><b>${k === 'none' ? 'Virtual table, no rows' : 'Table in SAP HANA'}</b></div>`; $('.d4-say', root).innerHTML = t(v[3]); }, 'test');
  };

  V.day5Remote = root => {
    let s = { price: 100, copy: 100, up: true };
    root.innerHTML = `<div class="row d5-acts"><button class="btn primary" data-a="chg">Change the price in the remote system</button><button class="btn" data-a="ref">Refresh the copy</button><button class="btn" data-a="pow"></button></div><div class="d5-rem"></div><p class="d4-say" role="status"></p>`;
    const draw = say => {
      const old = s.copy !== s.price;
      $('.d5-rem', root).innerHTML = `<div class="node mem${s.up ? '' : ' d4-off'}"><small>Remote system</small><b>${s.up ? m(s.price) : 'switched off'}</b><span>the original price</span></div>${arr}<div class="d5-two"><div class="node cdsc${s.up ? '' : ' d5-bad'}"><small>Read the virtual table</small><b>${s.up ? m(s.price) : 'Error'}</b><span>${s.up ? 'always current, 0 rows stored here' : 'the remote system does not answer'}</span></div><div class="node tab${old ? ' d5-old' : ''}"><small>Read the copy</small><b>${m(s.copy)}</b><span>${old ? (s.up ? 'old value until the next update' : 'perhaps old, but it can be read') : 'equal to the original, 1 row stored here'}</span></div></div>`;
      $('[data-a="chg"]', root).disabled = !s.up; $('[data-a="pow"]', root).textContent = s.up ? 'Switch the remote system off' : 'Switch the remote system on'; $('.d4-say', root).innerHTML = t(say);
    };
    const D = {
      chg: () => { s.price += 25; return 'The virtual table shows the new price at once, because it asks the remote system. The copy still has the old price.'; },
      ref: () => { if (!s.up) return 'The copy cannot be updated while the remote system is off.'; s.copy = s.price; return 'The copy is updated. A replication tool does this by itself, for example with every change or once per night.'; },
      pow: () => { s.up = !s.up; return s.up ? 'The remote system is back. The virtual table works again.' : 'The virtual table has no data of its own, so the read fails. The copy still answers.'; }
    };
    $$('[data-a]', root).forEach(b => b.addEventListener('click', () => draw(D[b.dataset.a]()))); draw('Both reads return the same price. Now change it in the remote system.');
  };
})();
