/* Browser test for Day 5. Opens index.html from disk, no server needed.
   Run: node tests/day5.mjs            Exit code 1 if a check fails.
   SHOTS=/some/dir saves screenshots.  CHROME=/path uses another browser. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import core from '@abaplint/core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), base = pathToFileURL(path.join(root, 'index.html')).href;
const local = process.env.CHROME || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
let bad = 0, good = 0;
const ok = (c, name, info = '') => { c ? good++ : bad++; if (!c) console.log(`FAIL ${name} ${info}`); };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, `got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
const browser = await chromium.launch(fs.existsSync(local) ? { executablePath: local } : {});
const problems = [];
const open = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'], ...opts }), p = await ctx.newPage();
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); }); p.on('pageerror', e => problems.push(e.stack));
  p.go = async t => { await p.goto(`${base}#/learn/day5/${t}`); await p.locator('main h1').first().waitFor(); await p.waitForTimeout(80); };
  p.viz = n => p.locator(`.viz[data-viz="${n}"], [data-viz="${n}"]`).first();
  p.shot = async n => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); };
  return p;
};
const TOPICS = ['select', 'sqlscript', 'procedures', 'amdp', 'tablefunction', 'challenge', 'exam', 'theory', 'check'];

/* 1. every topic, three widths, both themes */
{
  const p = await open();
  for (const t of TOPICS) for (const w of [1440, 820, 375]) for (const th of ['light', 'dark']) {
    await p.setViewportSize({ width: w, height: 900 }); await p.go(t);
    await p.evaluate(x => { if (document.documentElement.dataset.theme !== x) document.querySelector('#theme').click(); }, th);
    await p.evaluate(() => document.querySelectorAll('main details').forEach(d => { d.open = true; }));
    const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, theme: document.documentElement.dataset.theme, h1: document.querySelectorAll('main h1').length,
      empty: [...document.querySelectorAll('[data-viz]')].filter(v => !v.children.length).map(v => v.dataset.viz), text: document.querySelector('main').innerText,
      noName: [...document.querySelectorAll('main button, main input, main select, main textarea')].filter(e => !(e.innerText || e.getAttribute('aria-label') || (e.labels && e.labels.length))).length }));
    const at = `${t} ${w} ${th}`;
    ok(r.over <= 0, 'no page overflow ' + at, r.over); eq(r.theme, th, 'theme ' + at); eq(r.h1, 1, 'one h1 ' + at); eq(r.empty, [], 'visualizers filled ' + at); eq(r.noName, 0, 'controls have names ' + at);
    ok(!/undefined|NaN|\[object/.test(r.text), 'no broken values ' + at, (r.text.match(/.{30}(undefined|NaN|\[object).{20}/) || [''])[0]);
    ok(!/[\u2013\u2014]/.test(r.text), 'no long dashes ' + at); await p.shot(`${t}-${w}-${th}`);
  }
  const links = await p.evaluate(() => AV.d5Quiz.map(q => { const [k, s] = q.link.split('?s='), T = AV.topics[k]; return !!T && T.blocks.some(b => b.k === 'h' && b.id === s) && q.o.length === 4 && q.why.length === 4 && q.why.every(Boolean) && q.a >= 0 && q.a < 4; }));
  eq(links, Array(10).fill(true), 'ten complete quiz questions with working links');
  const src = await p.evaluate(() => Object.values(AV.topics).filter(t => t.module === 'day5').flatMap(t => (t.sources || []).filter(s => !AV.sources[s])));
  eq(src, [], 'all documentation links exist');
  await p.context().close();
}

/* 2. SELECT builder, stations, functions */
{
  const p = await open(); await p.go('select');
  const b = p.viz('day5Builder'), rows = () => b.locator('tbody tr').count(), pick = a => b.locator(`[data-o="${a}"]`).click(), next = () => b.locator('[data-go]').click(), text = () => b.innerText();
  ok(await b.locator('[data-s="1"]').isDisabled(), 'builder: the next step is closed before the prediction'); eq(await rows(), 0, 'builder: no result before the prediction');
  await pick(0); ok((await text()).includes('Not quite.'), 'builder: wrong prediction'); eq(await rows(), 1, 'builder: one total row'); await b.locator('[data-redo]').click(); eq(await rows(), 0, 'builder: predict again'); await pick(2); ok((await text()).includes('Right.'), 'builder: right prediction');
  await next(); eq(await b.locator('.ln.d5-new').count(), 1, 'builder: one new line'); ok((await b.locator('.ln.d5-new').innerText()).includes("WHERE order_status <> 'C'"), 'builder: WHERE is marked');
  await pick(0); await next(); await pick(1); eq(await rows(), 3, 'builder: three groups'); await next(); await pick(2); ok((await text()).includes('1430.00') && (await text()).includes('355.00'), 'builder: total and average'); await next(); await pick(1); await next(); await pick(0); eq(await rows(), 2, 'builder: HAVING removes a group'); await p.shot('builder-having');
  await next(); ok((await text()).includes('CONCAT_WITH_SPACE'), 'builder: goes on with text and dates');
  for (const a of [1, 2, 0]) { await pick(a); ok((await text()).includes('Right.'), 'builder: text step'); await next(); } await pick(1); ok((await text()).includes('2027-01-13') && (await text()).includes('Cancelled'), 'builder: date and ELSE'); await next(); await pick(2); eq(await rows(), 6, 'builder: one row for each order'); await p.shot('builder-dates');
  const answers = await p.evaluate(() => AV.code['d5-totals'].text); ok(answers.includes('HAVING SUM( quantity * price ) > 1000'), 'the class has the finished statement');
  const f = p.viz('day5Flow'); for (const [k, n] of [['from', 6], ['where', 6], ['group', 5], ['having', 3], ['fields', 2], ['order', 2]]) { await f.locator(`[data-k="${k}"]`).click(); eq(await f.locator('tbody tr').count(), n, 'stations: ' + k); }
  const g = p.viz('day5Func'), res = () => g.locator('.d5-val').innerText(), fn = x => g.locator('select').selectOption(x);
  eq(await res(), 'SAPHANA', 'function: trailing blank is lost'); for (const [n, r] of [['CONCAT_WITH_SPACE', 'SAP\u00a0HANA'], ['LENGTH', '11'], ['LEFT', 'ABAP'], ['RIGHT', 'Basics'], ['SUBSTRING', 'Bas'], ['UPPER', 'ABAP\u00a0BASICS'], ['REPLACE', 'ABAP\u00a0Expert']]) { await fn(n); eq(await res(), r, 'function: ' + n); }
  await g.getByText('Date', { exact: true }).first().click(); for (const [n, r] of [['DATS_DAYS_BETWEEN', '6'], ['DATS_ADD_DAYS', '20270113'], ['DATS_ADD_MONTHS', '20270228'], ['DATS_IS_VALID', '0'], ['EXTRACT_MONTH', '12'], ['DAYNAME', 'WEDNESDAY']]) { await fn(n); eq(await res(), r, 'function: ' + n); }
  await fn('DATS_DAYS_BETWEEN'); await g.locator('[data-i="e"]').fill('2026-12-25'); eq(await res(), '-5', 'function: negative days');
  await p.locator('#num, header input[maxlength]').first().fill('07'); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.waitForTimeout(100); await p.go('amdp'); ok((await p.locator('main').innerText()).includes('zcl_d5_sales_07'), 'student number in the Day 5 names');
  await p.context().close();
}

/* 3. SQLScript, procedures, AMDP, table functions */
{
  const p = await open(); await p.go('sqlscript');
  const s = p.viz('day5Script'), next = v => v.locator('[data-next]').click(); ok(await s.locator('[data-back]').isDisabled(), 'stepper: starts at the first step'); for (let i = 0; i < 4; i++) await next(s); eq(await s.locator('tbody tr').count(), 2, 'stepper: two rows in the result'); ok((await s.locator('.d5-on').innerText()).includes('SELECT * FROM :lt_big'), 'stepper: active line');
  await s.getByText('FOR and IF').click(); ok((await s.innerText()).includes('Step 1 of 6'), 'stepper: other example'); for (let i = 0; i < 5; i++) await next(s); ok((await s.locator('.d5-vars').innerText()).includes('243.00'), 'stepper: price after two rounds'); await p.shot('script-loop'); await next(s); ok((await s.innerText()).includes('Step 1 of 6'), 'stepper: start again');
  await p.go('procedures'); const k = p.viz('day5Kinds'); await k.getByText('Table function', { exact: true }).click(); ok((await k.innerText()).includes("orders_of( '100', '0001' )"), 'kinds: table function');
  await p.go('amdp'); const c = p.viz('day5Call'); for (let i = 0; i < 5; i++) await next(c); ok((await c.innerText()).includes('Step 6 of 6'), 'call: last step');
  const cl = p.viz('day5Client'), sum = () => cl.locator('.d4-res tbody').innerText(); ok(!(await sum()).includes('1797.00'), 'client: wrong totals without the condition'); await cl.locator('input').check(); ok((await sum()).includes('1797.00') && (await sum()).includes('620.00') && (await sum()).includes('1430.00'), 'client: right totals with the condition');
  const r = p.viz('day5Repair'); await r.locator('[data-l="0"]').click(); ok((await r.innerText()).includes('Line 1 is fine'), 'repair: right line'); for (const l of [2, 9, 16, 19, 20]) await r.locator(`[data-l="${l}"]`).click(); ok((await r.innerText()).includes('5 of 5 found') && (await r.innerText()).includes('All five mistakes'), 'repair: all found'); await p.shot('repair-done');
  await r.locator('[data-reset]').click(); await r.locator('[data-show]').click(); eq(await r.locator('.d4-say li').count(), 5, 'repair: show all');
  await p.go('tablefunction'); const t = p.viz('day5Tf'); for (const n of ['read', 'ddl', 'cls', 'db']) { await t.locator(`[data-k="${n}"]`).click(); ok((await t.locator('.d4-say').innerText()).length > 40, 'table function: ' + n); }
  await p.context().close();
}

/* 4. solo task and exam: hints, timer, preview, no solution on the page */
{
  const p = await open(); await p.go('challenge'); const h = p.viz('day4Hints'); await h.locator('[data-more]').click(); await h.locator('[data-more]').click(); eq(await h.locator('li').count(), 2, 'two hints');
  await p.evaluate(() => { location.hash = '#/learn/day4/challenge'; }); await p.waitForTimeout(150); eq(await p.viz('day4Hints').locator('li').count(), 0, 'Day 4 hints have their own counter');
  const all = await p.evaluate(() => JSON.stringify([Object.values(AV.code).filter(c => /^d5-/.test(c.id)).map(c => c.text), Object.values(AV.topics).filter(t => t.module === 'day5').map(t => t.blocks)])); ok(!/(LIMIT|TOP) 3\b[^.`]*FROM|zd5_i_itemorder_00\s+as select|dats_days_between\( *order_date, *\$session/i.test(all), 'no solution of the task or the exam in the site');
  await p.clock.install({ time: new Date('2026-12-31T14:30:00') }); await p.go('exam'); const T = p.viz('day4Timer'), time = () => T.locator('.d4-time').innerText();
  eq(await time(), '40:00', 'timer starts at 40 minutes'); await T.locator('[data-go]').click(); await p.clock.runFor(60e3); eq(await time(), '39:00', 'timer runs'); await p.evaluate(() => { location.hash = '#/learn/day4/exam'; }); await p.clock.runFor(1000); eq(await p.viz('day4Timer').locator('.d4-time').innerText(), '40:00', 'Day 4 has its own timer');
  await p.evaluate(() => { location.hash = '#/learn/day5/exam'; }); await p.clock.runFor(300); ok(/^38:5/.test(await p.viz('day4Timer').locator('.d4-time').innerText()), 'Day 5 timer goes on'); await p.clock.runFor(40 * 60e3); ok((await p.viz('day4Timer').innerText()).toLowerCase().includes('review'), 'review phase');
  const v = p.viz('day5Preview'); await v.locator('input').fill('2027-01-05'); const row = async i => (await v.locator('tbody tr').nth(i).innerText()).split(/\t|\n/).map(x => x.trim()).filter(Boolean); eq(await row(0), ['10001', 'Notebook A4', '25', '45.00', '2026-12-01', 'D', '1125.00', 'Delivered', '35'], 'preview: first row'); ok((await row(5)).includes('Unknown'), 'preview: unknown status');
  eq(await v.evaluate(e => { const x = e.querySelector('.d4-res > *'); return x.scrollWidth <= x.clientWidth + 1; }), true, 'preview fits on a laptop screen');
  await p.context().close();
}

/* 5. theory */
{
  const p = await open(); await p.go('theory'); const s = p.viz('day5Store'), box = i => s.locator('.panel').nth(i).locator('li').count(), act = a => s.locator(`[data-a="${a}"]`).click();
  await act('ins'); await act('ins'); eq([await box(0), await box(1), await box(2), await box(3)], [2, 2, 2, 2], 'store: new rows in delta and log'); await act('save'); eq([await box(1), await box(2), await box(3)], [2, 4, 0], 'store: savepoint'); await act('ins'); await act('off'); ok(await s.locator('[data-a="ins"]').isDisabled(), 'store: no work without power'); eq(await box(0), 0, 'store: memory is empty');
  await act('off'); eq([await box(0), await box(1)], [2, 3], 'store: everything is back'); await act('merge'); eq([await box(0), await box(1), await box(3)], [5, 0, 0], 'store: delta merge'); await act('merge'); ok((await s.innerText()).includes('nothing to merge'), 'store: empty merge'); await act('reset'); eq(await box(0), 2, 'store: reset');
  const l = p.viz('day5Load'); for (const k of ['test', 'csv', 'hdi', 'etl', 'real', 'none']) { await l.locator(`[data-k="${k}"]`).click(); ok((await l.locator('.d4-say').innerText()).length > 30, 'load: ' + k); }
  const r = p.viz('day5Remote'), go = a => r.locator(`[data-a="${a}"]`).click(), val = async () => (await r.locator('.d5-two b').allInnerTexts()); await go('chg'); eq(await val(), ['125.00', '100.00'], 'remote: copy is old'); await go('ref'); eq(await val(), ['125.00', '125.00'], 'remote: copy refreshed'); await go('pow'); eq(await val(), ['Error', '125.00'], 'remote: system is off'); await p.shot('remote-off'); await go('ref'); ok((await r.innerText()).includes('cannot be updated'), 'remote: no refresh while off');
  await p.context().close();
}

/* 6. knowledge check: three wrong, correction round, all again */
{
  const p = await open(); await p.go('check'); const right = await p.evaluate(() => AV.d5Quiz.map(q => q.a)), q = () => p.locator('.d4-quiz');
  const run = async (ids, f, label = 'Question') => { for (let i = 0; i < ids.length; i++) { ok((await q().innerText()).includes(`${label} ${i + 1} of ${ids.length}`), `${label} ${i + 1}`); await q().locator(`[data-i="${f(ids[i])}"]`).focus(); await p.keyboard.press('Enter'); const t = await q().locator('.d4-fb').innerText(); ok(t.startsWith('Correct') === (f(ids[i]) === right[ids[i]]), 'feedback'); await q().locator('.btn.primary').last().click(); } };
  const ten = [...Array(10).keys()], bad3 = [1, 4, 8]; await run(ten, i => bad3.includes(i) ? (right[i] + 1) % 4 : right[i]); ok((await q().innerText()).includes('7 of 10'), 'score 7'); ok(await p.evaluate(() => !!AV.store.get('done')['day5/check']), 'topic is marked as done'); await p.shot('check-result');
  await q().locator('[data-fix]').click(); await run(bad3, i => i === 4 ? (right[i] + 1) % 4 : right[i], 'Correction: question'); ok((await q().innerText()).includes('2 of 3'), 'correction round'); await q().locator('[data-fix]').click(); await run([4], i => right[i], 'Correction: question'); ok((await q().innerText()).includes('All mistakes are corrected'), 'all corrected'); ok((await q().innerText()).includes('7 of 10'), 'best first try stays 7');
  await q().locator('[data-again]').click(); await run(ten, i => right[i]); ok((await q().innerText()).includes('10 of 10'), 'score 10'); eq(await q().locator('[data-fix]').count(), 0, 'nothing to correct');
  await p.evaluate(() => { location.hash = '#/learn/day4/check'; }); await p.waitForTimeout(150); ok((await q().innerText()).includes('Question 1 of 10'), 'Day 4 check is separate');
  await p.context().close();
}

/* 7. ABAP and CDS: parse every example of Day 5 */
{
  const p = await open(); await p.go('select'); const code = await p.evaluate(() => Object.values(AV.code).filter(c => /^d5-/.test(c.id) && c.lang !== 'sql').map(c => [c.id, AV.suffix(c.text)])); await p.context().close();
  const { Registry, MemoryFile, Config } = core, reg = new Registry(Config.getDefault('v758')), name = {}; let n = 0;
  code.forEach(([id, t], i) => {
    let m, f; if ((m = t.match(/define (?:transient )?(?:view entity|hierarchy|table function) (\w+)/i))) f = `${m[1].toLowerCase()}.ddls.asddls`; else if ((m = t.match(/CLASS (\w+) DEFINITION/))) f = `${m[1].toLowerCase()}.clas.abap`;
    else if (/define (service|role|table)/i.test(t)) return; else { f = `zcl_t${i}.clas.abap`; t = `CLASS zcl_t${i} DEFINITION PUBLIC.\n  PUBLIC SECTION.\n    METHODS run.\nENDCLASS.\nCLASS zcl_t${i} IMPLEMENTATION.\n  METHOD run.\n${t}\n  ENDMETHOD.\nENDCLASS.`; }
    name[f] = id; n++; reg.addFile(new MemoryFile(f, t));
  });
  const err = reg.parse().findIssues().filter(i => ['parser_error', 'cds_parser_error'].includes(i.getKey())).map(i => `${name[i.getFilename()]}:${i.getStart().getRow()} ${i.getMessage()}`);
  eq(err, [], `${n} code examples can be parsed`); console.log(`abaplint parsed ${n} of ${code.length} examples. Tables have no parser there.`);
}
eq([...new Set(problems)], [], 'no console errors');
await browser.close(); console.log(`${good} checks passed, ${bad} failed`); process.exit(bad ? 1 : 0);
