/* Browser test for Day 4. Opens index.html from disk, no server needed.
   Run: node tests/day4.mjs            Exit code 1 if a check fails.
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
  p.go = async t => { await p.goto(`${base}#/learn/day4/${t}`); await p.locator('main h1').first().waitFor(); await p.waitForTimeout(80); };
  p.viz = n => p.locator(`.viz[data-viz="${n}"], [data-viz="${n}"]`).first();
  p.shot = async n => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); };
  return p;
};
const TOPICS = ['joins', 'analytical', 'challenge', 'exam', 'theory', 'check'];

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
  const links = await p.evaluate(() => AV.d4Quiz.map(q => { const [k, s] = q.link.split('?s='), T = AV.topics[k]; return !!T && T.blocks.some(b => b.k === 'h' && b.id === s) && q.o.length === 4 && q.why.length === 4 && q.why.every(Boolean) && q.a >= 0 && q.a < 4; }));
  eq(links, Array(10).fill(true), 'ten complete quiz questions with working links');
  const src = await p.evaluate(() => Object.values(AV.topics).filter(t => t.module === 'day4').flatMap(t => (t.sources || []).filter(s => !AV.sources[s])));
  eq(src, [], 'all documentation links exist');
  await p.context().close();
}

/* 2. SELECT and join playground */
{
  const p = await open(); await p.go('joins');
  const s = p.viz('day4Select'); const say = () => s.locator('.d4-say').innerText();
  ok((await say()).includes('sy-dbcnt = 3'), 'select: all rows'); await s.getByText('SINGLE, wrong key').click(); ok((await say()).includes('sy-subrc = 4'), 'select: not found');
  const j = p.viz('day4Join'), rows = () => j.locator('.d4-res tbody tr').count(), pick = x => j.getByText(x, { exact: true }).click();
  eq(await rows(), 6, 'inner join, orders left'); await pick('LEFT OUTER JOIN'); eq(await rows(), 7, 'outer join, orders left');
  ok((await j.locator('.d4-res').innerText()).includes('null'), 'null in the database result'); await pick('In ABAP'); ok((await j.locator('.d4-res').innerText()).includes('(initial)'), 'initial in ABAP');
  await pick('Customers'); eq(await rows(), 7, 'outer join, customers left'); ok((await j.locator('.d4-src').innerText()).startsWith('Left table: ZD3_CUST_00'), 'tables swapped');
  await pick('INNER JOIN'); eq(await rows(), 6, 'inner join, customers left'); await j.locator('[data-c="demo"]').uncheck(); eq(await rows(), 6, 'inner join without demo rows'); await pick('LEFT OUTER JOIN'); eq(await rows(), 6, 'outer join without demo rows');
  ok((await j.locator('.d4-code').innerText()).includes('LEFT OUTER JOIN zd3_order_00 AS ord'), 'code follows the settings');
  await j.locator('[data-d4copy]').click(); ok((await p.evaluate(() => navigator.clipboard.readText())).startsWith('SELECT FROM zd3_cust_00 AS cust\n  LEFT OUTER JOIN'), 'copy the generated code');
  /* object names follow the student number */
  await p.locator('#num, header input[maxlength]').first().fill('07'); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.waitForTimeout(100);
  ok((await p.viz('day4Join').locator('.d4-code').innerText()).includes('zd3_order_07'), 'student number in the generated code');
  await p.context().close();
}

/* 3. analytical CDS */
{
  const p = await open(); await p.go('analytical');
  const a = p.viz('day4Arch'); await a.locator('[data-k="srv"]').focus(); await p.keyboard.press('Enter'); ok((await a.locator('.d4-info').innerText()).includes('does not choose a protocol'), 'architecture: keyboard selection');
  const c = p.viz('day4Cube'), total = async () => (await c.locator('.d4-res tbody tr').last().innerText()).split(/\s+/).pop(), t0 = await total();
  await c.locator('[data-c="city"]').check(); await c.locator('[data-c="title"]').check(); eq(await total(), t0, 'cube: same total for every grouping'); eq(await c.locator('.d4-res tbody tr').count(), 6, 'cube: five groups and a total');
  const f = p.viz('day4Fiori'); await f.locator('[data-vh]').click(); await f.locator('[data-id="0002"]').click(); eq(await f.locator('tbody tr').count(), 1, 'value help filters'); await f.locator('[data-c="line"]').uncheck(); eq(await f.locator('tbody tr').count(), 0, 'no columns without lineItem');
  await f.locator('[data-c="sel"]').uncheck(); eq(await f.locator('[data-go]').count(), 0, 'no filter without selectionField');
  const s = p.viz('day4Service'); for (let i = 0; i < 3; i++) { ok((await s.innerText()).includes('404'), 'service step ' + i); await s.locator('[data-next]').click(); } ok((await s.innerText()).includes('200 OK'), 'service answers after publishing');
  const x = p.viz('day4Access'), n = () => x.locator('.d4-res > *').nth(1).locator('tbody tr').count(); eq(await n(), 3, 'access: rules are not passed on'); await x.getByText('Inherits from the cube').click(); eq(await n(), 1, 'access: inherited role');
  const an = p.viz('day4Anno'); await an.getByText('Authorization', { exact: true }).first().click(); eq(await an.locator('tbody tr').count(), 2, 'annotation filter');
  await p.context().close();
}

/* 4. challenge: checklist, hints, editor, instructor section */
{
  const p = await open(); await p.go('challenge');
  const h = p.viz('day4Hints'), hints = () => h.locator('li').count(); eq(await hints(), 0, 'hints closed'); ok(!(await h.locator('[data-hide]').isVisible()), 'nothing to hide yet');
  await h.locator('[data-more]').click(); eq(await hints(), 1, 'first hint only'); await h.locator('[data-more]').click(); eq(await hints(), 2, 'second hint');
  const c = p.viz('day4Checklist'); await c.locator('input').first().check(); ok((await c.locator('.d4-say').innerText()).startsWith('1 of'), 'checklist counts');
  const e = p.viz('day4Editor'); await e.locator('textarea').fill('define view entity ZTEST\nas select from x'); await p.reload(); await p.waitForTimeout(150);
  eq(await p.viz('day4Editor').locator('textarea').inputValue(), 'define view entity ZTEST\nas select from x', 'editor text survives a reload'); eq(await p.viz('day4Hints').locator('li').count(), 2, 'hints survive a reload'); ok(await p.viz('day4Checklist').locator('input').first().isChecked(), 'checklist survives a reload');
  await p.viz('day4Editor').locator('[data-clear]').click(); ok((await p.viz('day4Editor').locator('textarea').inputValue()).length > 0, 'clear asks first'); await p.viz('day4Editor').locator('[data-clear]').click(); eq(await p.viz('day4Editor').locator('textarea').inputValue(), '', 'clear on the second click');
  while (await h.locator('[data-more]').isVisible()) await h.locator('[data-more]').click(); await h.locator('[data-hide]').click(); eq(await hints(), 0, 'hints hidden again');
  const r = p.viz('day4Reveal'), sol = () => r.locator('.code').count(); eq(await sol(), 0, 'solution not on the page'); await r.locator('[data-ask]').click(); eq(await sol(), 0, 'solution needs a confirmation'); await r.locator('[data-no]').click(); eq(await sol(), 0, 'not yet');
  await r.locator('[data-ask]').click(); await r.locator('[data-yes]').click(); eq(await sol(), 5, 'challenge solution with five objects'); await p.shot('challenge-solution');
  await r.locator('.src .ln').nth(2).click(); ok((await r.locator('.exp').first().innerText()).length > 20, 'line explanation in the solution'); await r.locator('[data-close]').click(); eq(await sol(), 0, 'solution closed');
  await p.context().close();
}

/* 5. exam: timer with a controlled clock, gate for the solution */
{
  const p = await open(); await p.clock.install({ time: new Date('2026-12-30T09:00:00') }); await p.go('exam');
  const T = () => p.viz('day4Timer'), time = () => T().locator('.d4-time').innerText(), phase = () => T().locator('[aria-current="step"] b').innerText(), go = () => T().locator('[data-go]'), live = () => p.locator('#live').innerText();
  eq(await time(), '40:00', 'timer starts at 40 minutes'); await go().click(); await p.clock.runFor(60e3); eq(await time(), '39:00', 'timer runs');
  await go().click(); eq(await go().innerText(), 'Continue', 'paused'); await p.clock.runFor(120e3); eq(await time(), '39:00', 'pause holds the time'); await go().click(); await p.clock.runFor(60e3); eq(await time(), '38:00', 'timer continues');
  await p.evaluate(() => { location.hash = '#/learn/day4/theory'; }); await p.clock.runFor(180e3); await p.evaluate(() => { location.hash = '#/learn/day4/exam'; }); await p.clock.runFor(300); eq(await time(), '35:00', 'time goes on while another page is open');
  await p.reload(); await p.clock.runFor(300); ok(['34:59', '35:00', '34:58'].includes(await time()), 'timer survives a reload', await time());
  await p.clock.runFor(30 * 60e3 + 1000); ok(await T().locator('.d4-time.low').count() === 1, 'last five minutes are marked'); await p.clock.runFor(5 * 60e3); eq(await phase(), 'Review', 'changes to the review'); await p.clock.runFor(100); ok((await live()).includes('Review time'), 'phase change is announced', await live()); await p.shot('exam-review');
  await p.clock.runFor(20 * 60e3); eq(await phase(), 'Finished', 'review ends'); eq(await time(), '00:00', 'clock at zero'); await T().locator('[data-reset]').click(); eq([await time(), await phase()], ['40:00', 'Coding'], 'reset');
  await go().click(); await T().locator('[data-skip]').click(); eq([await time(), await phase()], ['20:00', 'Review'], 'go to the review');
  await p.evaluate(() => { location.hash = '#/learn/day4/theory'; }); await p.clock.runFor(40 * 60e3); await p.evaluate(() => { location.hash = '#/learn/day4/exam'; }); await p.clock.runFor(300); eq(await phase(), 'Finished', 'timer ended while away'); await T().locator('[data-reset]').click();
  const r = p.viz('day4Reveal'); ok(await r.locator('[data-ask]').isDisabled(), 'reference solution is closed at first');
  const ta = p.locator('.viz textarea'); eq(await ta.count(), 2, 'editors for the view and the class'); await ta.nth(0).fill('a\nb\nc\nd\ne'); ok(await r.locator('[data-ask]').isDisabled(), 'one part is not enough'); await ta.nth(1).fill('a\nb\nc\nd\ne'); ok(await r.locator('[data-ask]').isEnabled(), 'both parts open the gate');
  await r.locator('[data-ask]').click(); eq(await r.locator('.code').count(), 0, 'exam solution needs a confirmation'); await r.locator('[data-yes]').click(); eq(await r.locator('.code').count(), 3, 'exam solution'); ok((await r.innerText()).includes('if_oo_adt_classrun'), 'class in the solution'); await p.shot('exam-solution');
  const a = p.viz('day4Assoc'); await a.locator('[data-k="B006"]').click(); eq(await a.locator('.node.tab.on').count(), 0, 'book without a publisher'); await a.getByText('From publisher to books').click(); eq(await a.locator('.node.tab.on').count(), 2, 'publisher with two books');
  await p.context().close();
}

/* 6. theory */
{
  const p = await open(); await p.go('theory');
  const st = p.viz('day4Star'); for (const k of ['cust', 'book', 'time', 'status', 'pub', 'fact']) { await st.locator(`[data-k="${k}"]`).click(); ok((await st.locator('.d4-info').innerText()).includes('In CDS:') && await st.locator('.d4-info tbody tr').count() > 0, 'star: ' + k); }
  const r = p.viz('day4Rank'); await r.locator('[data-f="by"]').selectOption('Quantity'); await r.locator('[data-f="n"]').selectOption('1'); eq(await r.locator('tr.hit').count(), 3, 'rank: three orders share rank 1'); await r.locator('[data-f="part"]').selectOption('yes'); ok((await r.locator('.d4-code').innerText()).includes('PARTITION BY CustomerId'), 'rank: partition in the code');
  const q = p.viz('day4Param'); await q.getByText('20 %').click(); await q.locator('select').selectOption('Mumbai'); eq(await q.locator('tbody tr').count(), 2, 'variable filters rows'); ok((await q.locator('tbody').innerText()).includes('280.00'), 'parameter changes the amount');
  const h = p.viz('day4Hier'), n = await h.locator('.d4-tree li').count(); await h.locator('[data-k="DEV"]').click(); ok(await h.locator('.d4-tree li').count() < n, 'hierarchy closes'); await h.getByText('Level-based', { exact: true }).click(); eq(await h.locator('.d4-tree li').count(), 7, 'level hierarchy');
  const c = p.viz('day4Curr'); await c.getByText('GBP').click(); ok((await c.locator('.d4-res').innerText()).includes('null'), 'currency without a rate'); const d = p.viz('day4Time'); await d.getByText('2026-04-01').first().click(); ok((await d.locator('.d4-say').innerText()).includes('Chennai'), 'key date'); await d.getByText('2026-03-31').first().click(); ok((await d.locator('.d4-say').innerText()).includes('Pune'), 'key date, last day of the old period');
  const g = p.viz('day4Agg'); await g.getByText('count', { exact: true }).click(); ok((await g.locator('.d4-code').innerText()).includes('count( * )'), 'aggregation code'); await p.shot('theory-changed');
  await p.context().close();
}

/* 7. knowledge check: all wrong, then all right, by keyboard */
{
  const p = await open(); await p.go('check'); const right = await p.evaluate(() => AV.d4Quiz.map(q => q.a)), q = () => p.locator('.d4-quiz');
  const run = async f => { for (let i = 0; i < 10; i++) { ok((await q().innerText()).includes(`Question ${i + 1} of 10`), 'question ' + (i + 1)); eq(await q().locator('.d4-opt').count(), 4, 'four answers'); await q().locator(`[data-i="${f(i)}"]`).focus(); await p.keyboard.press('Enter'); const t = await q().locator('.d4-fb').innerText(); if (f(i) === right[i]) ok(t.startsWith('Correct'), 'correct feedback'); else ok(t.includes('Your answer') && t.includes('is right'), 'wrong feedback explains both'); if (i === 1 && f(i) !== right[i]) await p.shot('check-feedback'); await q().locator('[data-next]').focus(); await p.keyboard.press('Enter'); } };
  await run(i => (right[i] + 1) % 4); ok((await q().innerText()).includes('0 of 10'), 'score 0'); ok(await q().locator('a[href*="?s="]').count() >= 5, 'weak topics with links');
  ok(await p.evaluate(() => !!AV.store.get('done')['day4/check']), 'topic is marked as done'); ok(await p.evaluate(() => document.activeElement.tagName === 'H4'), 'focus is on the result'); await p.shot('check-result');
  await q().locator('a[href*="?s="]').first().click(); await p.waitForTimeout(150); ok(p.url().includes('day4/joins?s='), 'weak topic link opens the lesson'); await p.goBack(); await p.waitForTimeout(150);
  await q().locator('[data-again]').click(); await run(i => right[i]); ok((await q().innerText()).includes('10 of 10'), 'score 10 after the retry'); eq(await q().getByText('Weak topics').count(), 0, 'no weak topics');
  await p.context().close();
}

/* 8. ABAP and CDS: parse every example of Day 4 */
{
  const p = await open(); await p.go('joins'); const code = await p.evaluate(() => Object.values(AV.code).filter(c => /^d4-/.test(c.id)).map(c => [c.id, AV.suffix(c.text)])); await p.context().close();
  const { Registry, MemoryFile, Config } = core, reg = new Registry(Config.getDefault('v758')), name = {}; let n = 0;
  code.forEach(([id, t], i) => {
    let m, f; if ((m = t.match(/define (?:transient )?(?:view entity|hierarchy) (\w+)/i))) f = `${m[1].toLowerCase()}.ddls.asddls`; else if ((m = t.match(/CLASS (\w+) DEFINITION/))) f = `${m[1].toLowerCase()}.clas.abap`;
    else if (/define (service|role|table)/i.test(t)) return; else { f = `zcl_t${i}.clas.abap`; t = `CLASS zcl_t${i} DEFINITION PUBLIC.\n  PUBLIC SECTION.\n    METHODS run.\nENDCLASS.\nCLASS zcl_t${i} IMPLEMENTATION.\n  METHOD run.\n${t}\n  ENDMETHOD.\nENDCLASS.`; }
    name[f] = id; n++; reg.addFile(new MemoryFile(f, t));
  });
  const err = reg.parse().findIssues().filter(i => ['parser_error', 'cds_parser_error'].includes(i.getKey())).map(i => `${name[i.getFilename()]}:${i.getStart().getRow()} ${i.getMessage()}`);
  eq(err, [], `${n} code examples can be parsed`); console.log(`abaplint parsed ${n} of ${code.length} examples. Tables, access controls and service definitions have no parser there.`);
}
eq([...new Set(problems)], [], 'no console errors');
await browser.close(); console.log(`${good} checks passed, ${bad} failed`); process.exit(bad ? 1 : 0);
