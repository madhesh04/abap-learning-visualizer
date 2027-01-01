/* Browser test of the whole site. Run: npm test. SHOTS=/some/dir also saves screenshots.
   A headless Chromium opens index.html from the file system, the same way a student would. */
import { chromium } from 'playwright'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), base = process.env.BASE || 'file://' + root + '/index.html';
const exe = process.env.CHROME || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
const b = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
const sections = {}; let sec = '', failed = 0;
const section = s => { sec = s; sections[s] = [0, 0]; };
const ok = (c, m) => { sections[sec][0]++; if (!c) { sections[sec][1]++; failed++; console.log(`FAIL [${sec}] ${m}`); } };
const errors = [];
const open = async (w, theme, hash = '') => {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: theme, permissions: [] });
  const p = await ctx.newPage(); p.on('console', m => ['error', 'warning'].includes(m.type()) && errors.push(`${p.url().split('#')[1]}: ${m.text()}`)); p.on('pageerror', e => errors.push(`${p.url().split('#')[1]}: ${e.message}`));
  await p.goto(base + hash); await p.waitForSelector('#view h1'); return p;
};
const go = async (p, h) => { await p.evaluate(x => { location.hash = '#/' + x; }, h); await p.waitForTimeout(25); };
const txt = (p, s) => p.locator(s).first().innerText();

const part = process.argv[2] || 'all', on = x => part === 'all' || part === x;   // pages | features | shots
/* ---------- 1. every page, three widths, two themes ---------- */
const probe = await open(1440, 'light');
const routes = await probe.evaluate(() => ['dashboard', 'roadmap', ...Object.keys(AV.topics).map(k => 'learn/' + k), 'annotations', ...AV.annotations.map(a => 'annotations/' + a.id), 'types', ...AV.types.map(a => 'types/' + a.id), 'lab', 'lab/errors', ...AV.labSteps.map(s => 'lab/' + s.id), ...Object.values(AV.code).filter(c => !c.hidden).map(c => 'reference/' + c.id), 'quiz']);
section('Every page opens without errors, missing parts or sideways scrolling');
const links = new Set();
if (on('pages')) for (const [w, th] of [[1440, 'light'], [1440, 'dark'], [820, 'light'], [375, 'dark']]) {
  const p = await open(w, th);
  for (const r of routes) {
    if (w !== 1440 && r.startsWith('reference/') && routes.indexOf(r) % 6) continue;
    await go(p, r);
    const s = await p.evaluate(() => ({ h: document.querySelectorAll('#view h1').length, nf: document.title.startsWith('Page not found'), miss: /Missing (example|visualizer)|undefined|\[object|NaN/.exec(document.querySelector('#view').innerText), o: document.documentElement.scrollWidth - innerWidth, links: [...document.querySelectorAll('#view a[href^="#/"]')].map(a => a.getAttribute('href')), empty: [...document.querySelectorAll('.viz-body')].filter(v => !v.children.length).length, noname: [...document.querySelectorAll('#view button, #view a, #view input, #view select')].filter(e => !(e.textContent || '').trim() && !e.getAttribute('aria-label') && !(e.labels && e.labels.length) && !e.title).length }));
    ok(s.h === 1 && !s.nf, `${r}: one page title`); ok(!s.miss, `${r} ${w}: ${s.miss && s.miss[0]}`); ok(s.o <= 0, `${r} ${w}: ${s.o}px too wide`); ok(!s.empty, `${r}: empty visualizer`); ok(!s.noname, `${r}: ${s.noname} controls without a name`);
    s.links.forEach(l => links.add(l));
  }
  await p.context().close();
}
section('Internal links lead to a page and to the right heading');
if (on('pages')) for (const l of links) { await go(probe, l.slice(2)); const r = await probe.evaluate(() => { const s = AV.parse(location.hash).q.get('s'); return { nf: document.title.startsWith('Page not found'), s: !s || !!document.getElementById('s-' + s) }; }); ok(!r.nf && r.s, `${l}: ${r.nf ? 'not found' : 'heading missing'}`); }
section('Every search result and quiz link opens the right place');
const targets = await probe.evaluate(() => [...new Set([...AV.buildIndex().map(e => e.hash), ...AV.quiz.map(q => q.link)])]);
if (on('pages')) for (const l of targets) { await go(probe, l); const r = await probe.evaluate(() => { const s = AV.parse(location.hash).q.get('s'); return { nf: document.title.startsWith('Page not found'), s: !s || !!document.getElementById('s-' + s) }; }); ok(!r.nf && r.s, `${l}: ${r.nf ? 'not found' : 'heading missing'}`); }

/* ---------- 2. features ---------- */
if (on('features')) {
const p = await open(1440, 'light'); p.setDefaultTimeout(3000);
section('Navigation');
for (const [name, h1] of [['ABAP Dictionary', 'What is the ABAP Dictionary?'], ['Annotations Explorer', 'Annotations Explorer'], ['CDS Associations', ''], ['Analytical CDS', 'Analytical CDS'], ['Practical Lab', 'Practical Lab: Book Shop'], ['Dashboard', 'Learn ABAP']]) {
  await p.locator('#nav a', { hasText: name }).first().click(); await p.waitForTimeout(40); ok((await txt(p, '#view h1')).startsWith(h1), `${name} opens`); ok(await p.locator('#nav a[aria-current]').count() === 1 && (await txt(p, '#nav a[aria-current]')).includes(name), `${name} is marked in the menu`);
}
await p.selectOption('#quick', 'learn/advanced/case'); await p.waitForTimeout(40); ok((await p.evaluate(() => location.hash)) === '#/learn/advanced/case', 'quick navigation'); ok((await txt(p, '.crumbs')).includes('Advanced CDS'), 'breadcrumb');
await p.locator('.pn .n').click(); await p.waitForTimeout(40); ok((await p.evaluate(() => location.hash)) === '#/learn/advanced/aggregation', 'next topic'); await p.goBack(); await p.waitForTimeout(40); ok((await p.evaluate(() => location.hash)) === '#/learn/advanced/case', 'browser back');

section('Search');
for (const [q, want] of [['deliveryClass', 'deliveryClass'], ['numc', 'NUMC'], ['append', 'APPEND'], ['left outer', 'left outer join'], ['order by', 'order by'], ['no rows', 'no rows'], ['association', 'association'], ['cardinality', 'ardinality']]) {
  await p.keyboard.press('/'); await p.fill('#sq', q); const first = await txt(p, '#sr li'); ok(first.toLowerCase().includes(want.toLowerCase()), `"${q}" finds ${want}, first result: ${first.split('\n')[0]}`); await p.keyboard.press('Enter'); await p.waitForTimeout(40); ok(!(await p.title()).startsWith('Page not found') && !(await p.locator('#search[open]').count()), `"${q}" opens a page`);
}
await p.keyboard.press('/'); await p.fill('#sq', 'case'); await p.selectOption('#sc', 'Errors'); const cats = await p.locator('#sr .tag').allInnerTexts(); ok(cats.every(c => c === 'Errors'), 'category filter'); await p.selectOption('#sc', 'All'); await p.selectOption('#sl', 'Advanced'); ok(await p.locator('#sr a').count() > 0, 'difficulty filter'); await p.fill('#sq', 'zzzz'); ok((await txt(p, '#sr')).includes('No match'), 'empty result has a hint'); await p.keyboard.press('Escape'); ok(!(await p.locator('#search[open]').count()), 'Escape closes the search');

section('Explorers');
await go(p, 'annotations'); const all = await p.locator('.xitems a').count(); await p.fill('.xlist input', 'label'); const some = await p.locator('.xitems a').count(); ok(some > 0 && some < all, `annotation search ${some} of ${all}`); await p.fill('.xlist input', '');
for (const k of ['f1', 'f2']) { const v = await p.locator(`[data-x=${k}] option`).nth(1).getAttribute('value'); await p.selectOption(`[data-x=${k}]`, v); const n = await p.locator('.xitems a').count(); ok(n > 0 && n < all, `annotation filter ${k}: ${n}`); await p.selectOption(`[data-x=${k}]`, 'All'); }
await p.locator('.xitems a').first().click(); await p.waitForTimeout(40); ok(await p.locator('#view .code').count() > 0, 'annotation detail has an example');
await go(p, 'types'); const ta = await p.locator('.xitems a').count(); await p.selectOption('[data-x=f1]', await p.locator('[data-x=f1] option').nth(1).getAttribute('value')); const tn = await p.locator('.xitems a').count(); ok(tn > 0 && tn < ta, `type filter: ${tn} of ${ta}`);

section('Code blocks');
await go(p, 'learn/associations/basics'); const line = p.locator('.seg[role]', { hasText: 'association [0..1] to' }).first(); await line.click(); const ex = await txt(p, '.code .exp'); ok(/customer/i.test(ex) && !/Select a line/.test(ex), 'click on a line explains it'); ok(await line.getAttribute('aria-selected') === 'true', 'the line is marked');
await p.locator('.code .src').first().press('ArrowDown'); ok(await line.getAttribute('aria-selected') === 'false', 'arrow key moves to the next line');
await p.evaluate(() => { window.copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.copied = t; } } }); });
await p.locator('[data-act=copy]').first().click(); await p.waitForTimeout(30); ok((await p.evaluate(() => copied)).includes('define view entity ZD3_I_ORDER_00'), 'copy gives the full code'); ok((await txt(p, '[data-act=copy]')).trim() === 'Copied', 'copy shows a confirmation');
await go(p, 'learn/itabs/fill'); await p.locator('[data-act=full]').first().click(); ok((await txt(p, '.code .src')).includes('ENDCLASS'), 'full class can be shown'); 
await p.fill('#num', '17'); await p.locator('#num').press('Enter'); await p.waitForTimeout(40); await go(p, 'lab/customer-table'); ok((await txt(p, '.code')).includes('zd3_cust_17') && !(await txt(p, '#view')).includes('_00'), 'own number changes all names'); await p.locator('[data-act=copy]').first().click(); await p.waitForTimeout(30); ok((await p.evaluate(() => copied)).includes('zd3_cust_17'), 'own number is in the copied code'); await p.fill('#num', '00'); await p.locator('#num').press('Enter');
await go(p, 'reference/ord-2'); await p.locator('.seg[role]').first().click(); await p.locator('[data-act=reset-code]').click(); ok((await txt(p, '.exp')).includes('Line by line'), 'reset clears the selection'); await p.locator('#cx-n').click(); await p.waitForTimeout(40); ok((await p.evaluate(() => location.hash)) !== '#/reference/ord-2', 'next example'); await p.selectOption('#cx-t', { label: 'ABAP Dictionary' }); await p.waitForTimeout(40); ok((await p.evaluate(() => location.hash)).includes('dic-'), 'choose a topic');

section('Folds, exercises and lab');
await go(p, 'learn/ddic/domain'); const d = p.locator('.exercise details').first(); await d.locator('summary').click(); ok(await d.evaluate(e => e.open), 'hint opens'); await d.locator('summary').click(); ok(!(await d.evaluate(e => e.open)), 'hint closes');
await go(p, 'lab/errors?s=projection'); ok(await p.locator('#s-projection').isVisible(), 'a search result opens the right error');

section('Diagrams react');
const vizPages = await p.evaluate(() => Object.values(AV.topics).filter(t => t.blocks.some(x => x.k === 'viz')).map(t => t.key));
for (const k of vizPages) {
  await go(p, 'learn/' + k);
  for (let i = 0; i < await p.locator('.viz').count(); i++) {
    const v = p.locator('.viz').nth(i), snap = () => v.evaluate(e => e.innerHTML + [...e.querySelectorAll('input,select')].map(x => x.value + x.checked).join());
    const before = await snap(), ctl = v.locator('button:not([disabled]):not([aria-checked=true]):not([aria-pressed=true]), select, input'); const n = await ctl.count(); if (!n) { ok((await v.locator('svg, .node, table').count()) > 0, `${k} viz ${i} has content`); continue; }
    let changed = false; for (let j = 0; j < Math.min(n, 4) && !changed; j++) { const c = ctl.nth(j), tag = await c.evaluate(e => e.tagName + (e.type || '')); try { if (tag.startsWith('SELECT')) await c.selectOption({ index: 1 }, { timeout: 800 }); else if (tag === 'INPUTcheckbox') await c.click({ timeout: 800 }); else if (tag.startsWith('INPUT')) { await c.fill(tag === 'INPUTdate' ? '2027-01-07' : '7', { timeout: 800 }); } else await c.click({ timeout: 800 }); } catch (e) { /* try the next control */ } changed = (await snap()) !== before; }
    ok(changed, `${k}: diagram ${i + 1} reacts`);
  }
}

section('Quiz');
await go(p, 'quiz'); await p.selectOption('[data-q=area]', 'cds'); await p.selectOption('[data-q=level]', 'Advanced'); ok(await p.locator('#q-start').isDisabled(), 'no questions: start is disabled'); await p.selectOption('[data-q=level]', 'All');
/* answer every question once: the first run right, then a run with wrong answers */
const answer = async right => {
  for (let guard = 0; guard < 100 && await p.locator('#q-score').count(); guard++) {
    const q = await p.evaluate(() => { const h = document.querySelector('.qh').textContent, tx = y => { const e = document.createElement('p'); e.innerHTML = AV.t(y.q); return e.textContent; }; const x = AV.quiz.find(y => tx(y) === h && (y.kind !== 'error' || document.querySelector('.qlines').textContent.length && y.code.every(l => document.querySelector('.qlines').textContent.includes(AV.suffix(l.trim()))))) || {}; return { kind: x.kind, a: x.a, id: x.id }; });
    if (!q.kind) { ok(false, 'question not recognised'); break; }
    if (q.kind === 'task') await p.locator(`[data-self="${right ? 1 : 0}"]`).click();
    else if (q.kind === 'fill') { await p.fill('#q-in', right ? q.a : 'xyz'); await p.keyboard.press('Enter'); }
    else { if (guard === 0 && right) { await p.locator('#q-form button').click(); ok((await txt(p, '#q-msg')).includes('Choose'), 'a hint appears without an answer'); } const o = p.locator('#q-form input[type=radio]'); const n = await o.count(); for (let i = 0; i < n; i++) if ((+await o.nth(i).getAttribute('value') === q.a) === right) { await o.nth(i).check(); break; } await p.locator('#q-form button').click(); }
    const fb = await txt(p, '#q-fb'); ok(right ? /^(Correct|Well done)/.test(fb) : /^(Not correct|Saved for later)/.test(fb), `${q.id}: feedback ${fb.slice(0, 30)}`); ok(q.kind === 'task' || fb.length > 60, `${q.id}: explanation`);
    await p.locator('#q-next').click(); await p.waitForTimeout(5);
  }
};
await p.selectOption('[data-q=area]', 'All'); await p.selectOption('[data-q=n]', 'all'); await p.locator('#q-start').click(); await p.waitForTimeout(40); await answer(true);
const nq = await p.evaluate(() => AV.quiz.filter(x => x.kind !== 'task').length); ok((await txt(p, '#view h1')) === `${nq} of ${nq} correct`, 'full score: ' + await txt(p, '#view h1'));
await go(p, 'quiz'); await p.locator('[data-area=extensions]').click(); await p.waitForTimeout(40); await answer(false); ok((await txt(p, '#view h1')).startsWith('0 of'), 'wrong answers give no points'); await p.locator('#q-rw').click(); await p.waitForTimeout(40); await answer(true); ok(!(await txt(p, '#view h1')).startsWith('0 of'), 'retry works');
await go(p, 'quiz'); await p.locator('#q-tasks').click(); await p.waitForTimeout(40); await answer(true); ok((await txt(p, '#view h1')) === '5 of 5 correct', 'practical challenges');

section('Progress and settings');
await go(p, 'learn/ddic/overview'); await p.locator('#mark').click(); await go(p, 'lab/domain'); await p.locator('#mark').click(); await go(p, 'learn/day4/joins'); await p.locator('#mark').click(); ok((await txt(p, '#nav a[data-route="learn/ddic"]')).includes('1/4'), 'menu shows progress'); ok((await txt(p, '#progress b')) !== '0%', 'top bar shows progress');
await p.reload(); await p.waitForSelector('#view h1'); ok((await txt(p, '#nav a[data-route="learn/ddic"]')).includes('1/4'), 'progress is kept after a reload'); await go(p, 'roadmap'); ok(await p.locator('.road .dot.on').count() === 3, 'roadmap shows finished topics');
await p.locator('#rs-1').click(); await p.locator('#rs-n').click(); ok(await p.locator('.road .dot.on').count() === 3, 'reset can be cancelled'); await p.locator('#rs-1').click(); await p.locator('#rs-y').click(); ok(await p.locator('.road .dot.on').count() === 0, 'reset works');
await p.locator('#theme').click(); ok(await p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark mode'); await p.reload(); ok(await p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark mode is kept'); await p.locator('#theme').click();
await p.locator('#size').click(); ok(await p.evaluate(() => document.documentElement.style.fontSize) === '112%', 'larger text');

section('Phone and tablet');
const m = await open(375, 'light', '#/learn/cds/first-view'); ok(!(await m.locator('#nav a').first().isVisible()) || (await m.locator('.side').boundingBox()).x < 0, 'menu is closed at first'); await m.locator('#menu').click(); await m.waitForTimeout(300); ok((await m.locator('.side').boundingBox()).x >= 0, 'menu opens'); await m.locator('#nav a', { hasText: 'Quiz' }).last().click(); await m.waitForTimeout(300); ok((await txt(m, '#view h1')).startsWith('Quiz'), 'menu link works'); ok((await m.locator('.side').boundingBox()).x < 0, 'menu closes after a choice');
const small = await m.evaluate(() => [...document.querySelectorAll('.top button, .top a, #view .btn')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height < 24; }).length); ok(!small, 'touch targets are large enough');

section('Text contrast (WCAG AA) in both themes');
const contrast = () => { const lum = c => { const a = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }, parse = s => (s.match(/[\d.]+/g) || []).map(Number); const bad = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || e.closest('[disabled], .sr, svg, .off, .dead')) continue; const s = getComputedStyle(e); let bg = null, x = e; while (x && !bg) { const c = parse(getComputedStyle(x).backgroundColor); if (c.length && (c[3] === undefined || c[3] === 1)) bg = c; x = x.parentElement; } bg = bg || [255, 255, 255]; const l1 = lum(parse(s.color)), l2 = lum(bg), r = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700); if (r < (big ? 3 : 4.5)) bad.add(`${e.tagName}.${e.className} ${r.toFixed(2)} "${w.currentNode.data.trim().slice(0, 20)}"`); } return [...bad].slice(0, 5); };
for (const th of ['light', 'dark']) { const c = await open(1440, th); for (const r of ['dashboard', 'roadmap', 'learn/ddic/domain', 'learn/itabs/kinds', 'learn/cds/order-view', 'learn/advanced/joins', 'learn/associations/basics', 'learn/day4/analytical', 'learn/day5/select', 'learn/day5/sqlscript', 'learn/day5/amdp', 'learn/day5/theory', 'learn/calc/nodes', 'learn/calc/columns', 'learn/cds/sql-view', 'learn/extensions/recap', 'learn/day6/methods', 'learn/day6/errors', 'learn/day6/hierarchy', 'learn/day6/theory', 'annotations', 'types/numc', 'lab', 'lab/amount', 'reference/fill', 'quiz']) { await go(c, r); const x = await c.evaluate(contrast); ok(!x.length, `${r} ${th}: ${x.join('; ')}`); } await c.context().close(); }
}

section('Browser console'); ok(!errors.length, errors.slice(0, 8).join(' | '));

/* ---------- 3. screenshots ---------- */
if (shots && on('shots')) for (const [n, h, w, th, act] of [
  ['01-dashboard', 'dashboard', 1440, 'light'], ['02-roadmap', 'roadmap', 1440, 'light'], ['03-dictionary', 'learn/ddic/domain', 1440, 'light'], ['04-annotations', 'annotations/delivery-class', 1440, 'light'], ['05-types', 'types/numc', 1440, 'dark'], ['06-foreign-key', 'learn/ddic/keys', 1440, 'light'], ['07-internal-tables', 'learn/itabs/read', 1440, 'light'], ['08-class-operations', 'learn/classes/sql', 1440, 'dark'], ['09-cds-order-view', 'learn/cds/order-view', 1440, 'light'], ['10-joins', 'learn/advanced/joins', 1440, 'light'], ['11-associations', 'learn/associations/basics', 1440, 'dark'], ['12-extensions', 'learn/extensions/metadata', 1440, 'light'], ['13-day4-analytical', 'learn/day4/analytical', 1440, 'light'], ['14-lab', 'lab', 1440, 'light'], ['15-lab-step', 'lab/filter', 1440, 'light'], ['16-code-reference', 'reference/ord-2', 1440, 'light', async c => c.locator('.seg[role]', { hasText: 'association' }).first().click()], ['17-quiz', 'quiz', 1440, 'light'],
  ['18-quiz-question', 'quiz', 1440, 'light', async c => { await c.selectOption('[data-q=kind]', 'error'); await c.locator('#q-start').click(); await c.waitForTimeout(40); await c.locator('#q-form input').nth(1).check(); await c.locator('#q-form button').click(); }],
  ['19-search', 'dashboard', 1440, 'light', async c => { await c.keyboard.press('/'); await c.fill('#sq', 'association'); }], ['20-tablet', 'learn/advanced/case', 820, 'light'], ['21-phone', 'learn/cds/first-view', 375, 'light'], ['22-phone-dark', 'lab/order-table', 375, 'dark'],
  ['23-day5-select', 'learn/day5/select?s=build-the-statement', 1440, 'light', async c => { for (const a of [2, 0, 1]) { await c.locator(`[data-viz="day5Builder"] [data-o="${a}"]`).click(); if (a !== 1) await c.locator('[data-viz="day5Builder"] [data-go]').click(); } }], ['24-day5-amdp', 'learn/day5/amdp?s=the-client-field', 1440, 'dark'], ['25-calculation-view', 'learn/calc/nodes?s=build-a-view-from-nodes', 1440, 'light'], ['26-day6-errors', 'learn/day6/errors?s=what-can-happen', 1440, 'light', async c => { await c.locator('[data-viz="day6Errors"] [data-k="signal"]').click(); }], ['27-day6-git', 'learn/day6/theory?s=git-within-sap-web-ide', 1440, 'dark'], ['28-class-plan', 'roadmap', 1440, 'light']]) {
  const c = await open(w, th, '#/' + h); await c.waitForTimeout(150); if (act) { await act(c); await c.waitForTimeout(80); } ; ok(!(await c.title()).startsWith('Page not found'), n + ' page exists'); await c.screenshot({ path: `${shots}/${n}.png` }); await c.context().close();
}
await b.close();
for (const [s, [n, f]] of Object.entries(sections)) if (n) console.log(`${f ? 'FAILED' : 'ok    '} ${s}: ${n - f} of ${n}`);
const total = Object.values(sections).reduce((a, x) => a + x[0], 0); console.log(`${total} checks, ${failed} failed, ${routes.length} pages`); process.exit(failed ? 1 : 0);
