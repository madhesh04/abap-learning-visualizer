/* Browser test for Day 6, calculation views, CDS entities and SQL views, and the recap of UI annotations. Opens index.html from disk, no server needed.
   Run: node tests/day6.mjs            Exit code 1 if a check fails.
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
  p.go = async t => { await p.goto(`${base}#/learn/${t}`); await p.locator('main h1').first().waitFor(); await p.waitForTimeout(80); };
  p.viz = n => p.locator(`.viz[data-viz="${n}"], [data-viz="${n}"]`).first();
  p.shot = async n => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); };
  return p;
};
const TOPICS = ['methods', 'parameters', 'errors', 'consume', 'hierarchy', 'challenge', 'exam', 'theory', 'check'].map(x => 'day6/' + x).concat(['intro', 'nodes', 'sets', 'columns', 'check'].map(x => 'calc/' + x), 'cds/sql-view', 'extensions/recap');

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
    ok(!/[\u2013\u2014]/.test(r.text), 'no long dashes ' + at); await p.shot(`${t.replace('/', '-')}-${w}-${th}`);
  }
  const links = await p.evaluate(() => [...AV.d6Quiz, ...AV.cvQuiz].map(q => { const [k, s] = q.link.split('?s='), T = AV.topics[k]; return !!T && (!s || T.blocks.some(b => b.k === 'h' && b.id === s)) && q.o.length === 4 && q.why.length === 4 && q.why.every(Boolean) && q.a >= 0 && q.a < 4; }));
  eq(links, Array(20).fill(true), 'twenty complete quiz questions with working links');
  const src = await p.evaluate(() => Object.values(AV.topics).filter(t => ['day6', 'calc'].includes(t.module)).flatMap(t => (t.sources || []).filter(s => !AV.sources[s])));
  eq(src, [], 'all documentation links exist');
  const plan = await p.evaluate(() => AV.plan.flatMap(d => d[2]).filter(([n, r]) => { const [k, x] = r.split('?s='), T = AV.topics[k]; return !T || (x && !T.blocks.some(b => b.k === 'h' && b.id === x)); })); eq(plan, [], 'class plan links work');
  const inText = await p.evaluate(() => [...JSON.stringify([Object.values(AV.topics).map(t => t.blocks), AV.errors, AV.keywords]).matchAll(/learn\/([a-z0-9]+\/[a-z0-9-]+)(?:\?s=([a-z0-9-]+))?/g)].filter(([, k, x]) => !AV.topics[k] || (x && !AV.topics[k].blocks.some(b => b.k === 'h' && b.id === x))).map(x => x[0])); eq(inText, [], 'links inside the texts work');
  await p.context().close();
}

/* 2. calculation views */
{
  const p = await open(); await p.go('calc/nodes'); const v = p.viz('dayCvNodes'), node = async k => { await v.locator(`[data-k="${k}"]`).click(); return v.locator('.d4-res tbody tr').count(); }, body = () => v.locator('.d4-res tbody').innerText(), seg = (r, x) => r.getByRole('radio', { name: x, exact: true }).click();
  eq([await node('to'), await node('po'), await node('join'), await node('agg')], [7, 6, 6, 4], 'nodes: left outer join'); ok((await body()).includes('null') && (await body()).includes('1797.00'), 'nodes: null and total');
  await seg(v, 'Inner'); eq([await node('join'), await node('agg')], [5, 3], 'nodes: inner join'); await seg(v, 'Top 1'); eq(await node('rank'), 1, 'nodes: rank'); ok((await body()).includes('Asha'), 'nodes: best customer'); ok((await v.locator('.d4-code').innerText()).includes('UP TO 1 ROWS'), 'nodes: rank in ABAP SQL');
  await seg(v, 'Off'); await v.locator('[data-c="filter"]').uncheck(); eq(await node('po'), 7, 'nodes: no filter'); await seg(v, 'City'); await node('agg'); ok((await body()).includes('820.00'), 'nodes: cancelled order counts');
  await p.go('calc/sets'); const s = p.viz('dayCvSets'), n = () => s.locator('.d4-res tbody tr').count(); eq(await n(), 6, 'union'); eq(await s.locator('.d4-res th').count(), 3, 'constant column'); await seg(s, 'Intersect'); eq(await n(), 2, 'intersect'); await seg(s, 'Minus'); ok((await s.locator('.d4-res').innerText()).includes('Stapler'), 'minus'); await s.getByRole('radio', { name: '2026' }).click(); ok((await s.locator('.d4-res').innerText()).includes('Marker set'), 'minus, other order');
  await p.go('calc/columns'); const c = p.viz('dayCvColumns'), res = () => c.locator('.d4-res tbody tr').first().innerText(); ok(/3500\.00\s+2300\.00/.test(await res()), 'restricted column'); await seg(c, 'Filter in the projection'); ok(/2300\.00/.test(await res()) && !/3500/.test(await res()), 'filter'); await c.locator('[data-c="calc"]').check(); ok(/32\.86/.test(await res()), 'calculated column');
  await p.go('calc/intro'); const t = p.viz('dayCvType'); await t.locator('[data-t="dim"]').click(); ok((await t.innerText()).includes('Try again'), 'type: wrong'); for (const k of ['cube', 'dim', 'sql', 'cube', 'dim']) { await t.locator(`[data-t="${k}"]`).click(); ok((await t.innerText()).includes('Right.'), 'type: right'); await t.locator('[data-next]').click(); } ok((await t.innerText()).includes('Situation 1 of 5'), 'type: starts again');
  await p.go('cds/sql-view'); const e = p.viz('dayEntity'); await seg(e, 'SQL view'); ok((await e.innerText()).includes('does not know the view'), 'SQL view is unknown in ABAP');
  await p.go('extensions/recap'); const u = p.viz('dayUiScreen'), b = u.locator('.ui-p'); eq(await b.count(), 9, 'nine parts of the screen'); for (let i = 0; i < 9; i++) await b.nth(i).click(); ok((await u.innerText()).includes('9 of 9 parts'), 'all parts seen');
  await p.context().close();
}

/* 3. Day 6, coding lessons */
{
  const p = await open(); await p.go('day6/methods'); const v = p.viz('day6Price'), con = () => v.locator('.d6-con pre').innerText(); ok((await con()).includes('400.00'), 'method: good price'); await v.locator('[data-set]').click(); ok((await con()).includes('must not be negative') && (await con()).includes('goes on'), 'method: caught'); eq(await v.locator('[data-b] .d5-on').count(), 3, 'method: three lines run');
  await v.locator('[data-c="tr"]').uncheck(); ok((await con()).includes('UNCAUGHT_EXCEPTION'), 'method: not caught'); await v.locator('[data-f="price"]').fill('abc'); ok((await v.innerText()).includes('Enter a number'), 'method: wrong entry'); await v.locator('[data-f="price"]').fill('80'); await v.locator('[data-f="pct"]').fill('25'); ok((await con()).includes('60.00'), 'method: other numbers');
  await p.go('day6/parameters'); const d = p.viz('day6Params'), rows = () => d.locator('.d4-res tbody').innerText(); ok(/0001\s+1\s+897\.00/.test(await rows()) && /0003\s+2\s+1430\.00/.test(await rows()), 'date: 15 December'); await d.locator('select').selectOption(''); ok(/0001\s+2\s+1797\.00/.test(await rows()) && !(await d.locator('.d4-code').innerText()).includes('iv_from'), 'date: default'); await d.locator('select').selectOption('20261231'); ok((await rows()).includes('No rows'), 'date: no orders');
  await p.go('day6/errors'); const e = p.viz('day6Errors'); for (const k of ['signal', 'div', 'handler', 'notry', 'noraise', 'ok']) { await e.locator(`[data-k="${k}"]`).click(); ok((await e.locator('.d4-say').innerText()).length > 30, 'error: ' + k); } ok((await e.locator('.d6-con').innerText()).includes(await p.evaluate(() => AV.code['d6-averagerun'].out.split('\n')[0])), 'error: same average as in the code example');
  await p.go('day6/consume'); const w = p.viz('day6Way'); await w.getByRole('radio', { name: 'ABAP SQL reads a table function' }).click(); eq(await w.locator('.d6-way li').count(), 4, 'consume: four stations');
  await p.go('day6/hierarchy'); const h = p.viz('day6Hier'), n = () => h.locator('.d4-res tbody tr').count(); eq(await n(), 5, 'tree: all'); await h.getByRole('radio', { name: 'Everything below' }).click(); eq(await n(), 3, 'tree: below DEV'); await h.getByRole('radio', { name: 'Everything above' }).click(); await h.locator('select').selectOption('DATA'); eq(await n(), 3, 'tree: above DATA'); ok((await h.locator('.d4-res').innerText()).includes('-2'), 'tree: distance');
  await p.locator('#num, header input[maxlength]').first().fill('07'); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.waitForTimeout(100); await p.go('day6/methods'); const txt = await p.locator('main').innerText(); ok(txt.includes('zcx_d6_price_07') && txt.includes('zcl_d6_price_07') && !/d6_\w+_00/i.test(txt), 'student number in the Day 6 names');
  await p.context().close();
}

/* 4. solo task, exam, theory */
{
  const p = await open(); await p.go('day6/challenge'); const f = p.viz('day6Fees'), total = async y => { await f.getByRole('radio', { name: y }).click(); return f.locator('.d4-say').innerText(); }; ok((await total('2025')).includes('19500.00'), 'fees 2025'); ok((await total('2026')).includes('42000.00'), 'fees 2026'); ok((await total('2027')).includes('empty'), 'fees 2027');
  const all = await p.evaluate(() => JSON.stringify([Object.values(AV.code).map(c => c.text), Object.values(AV.topics).map(t => t.blocks)])); ok(!/LEFT\( *(f\.)?paid_on|define table function zd6_tf_coursefee|CLASS zc[lx]_d6_(fine|return|coursefee)_00/i.test(all), 'no solution in the code of the site');
  await p.clock.install({ time: new Date('2027-01-02T14:30:00') }); await p.go('day6/exam'); const T = p.viz('day4Timer'), time = () => T.locator('.d4-time').innerText(); eq(await time(), '40:00', 'timer starts at 40 minutes'); await T.locator('[data-go]').click(); await p.clock.runFor(60e3); eq(await time(), '39:00', 'timer runs'); ok(/25\.00/.test(await p.locator('main').innerText()), 'five test cases');
  await p.context().close(); const q = await open(); await q.go('day6/theory');
  const files = q.viz('day6Project').locator('[data-k]'); for (let i = 0; i < await files.count(); i++) { await files.nth(i).click(); ok((await q.viz('day6Project').locator('.d4-say').innerText()).length > 20, 'project file ' + i); } await q.viz('day6Project').locator('[data-build]').click(); ok((await q.viz('day6Project').innerText()).includes('Build finished'), 'project: build');
  const x = q.viz('day6External'); for (let i = 0; i < 4; i++) await x.locator('[data-next]').click(); eq(await x.locator('.dim').count(), 0, 'external data: open'); ok((await x.innerText()).includes('Step 5 of 5'), 'external data: last step');
  const g = q.viz('day6Git'), act = k => g.locator(`[data-g="${k}"]`).click(), log = () => g.locator('.d4-say').innerText(); ok(await g.locator('[data-g="commit"]').isDisabled(), 'git: nothing to commit'); await act('edit'); await act('stage'); await act('commit'); await act('mate'); await act('push'); ok((await log()).includes('refused'), 'git: push refused'); await act('fetch'); ok((await log()).includes('1 new commit'), 'git: fetch'); await act('pull'); await act('push'); eq(await g.locator('.node').nth(3).locator('li').count(), 3, 'git: three versions on the server'); eq(await g.locator('.node').nth(2).locator('li').count(), 3, 'git: three versions on your side'); await act('reset');
  await q.context().close();
}

/* 5. roadmap with the class plan */
{
  const p = await open(); await p.goto(base + '#/roadmap'); await p.locator('.plan').waitFor(); eq(await p.locator('.plan section').count(), 4, 'plan: four days'); await p.locator('.plan').getByText('Rank nodes').click(); await p.waitForTimeout(150); ok((await p.locator('main h1').innerText()).length > 3 && p.url().includes('rank-nodes'), 'plan: link opens'); await p.context().close();
}

/* 6. knowledge check: three wrong, correction round, all again */
{
  const p = await open(); await p.go('day6/check'); const right = await p.evaluate(() => AV.d6Quiz.map(q => q.a)), q = () => p.locator('.d4-quiz');
  const run = async (ids, f, label = 'Question') => { for (let i = 0; i < ids.length; i++) { ok((await q().innerText()).includes(`${label} ${i + 1} of ${ids.length}`), `${label} ${i + 1}`); await q().locator(`[data-i="${f(ids[i])}"]`).focus(); await p.keyboard.press('Enter'); const t = await q().locator('.d4-fb').innerText(); ok(t.startsWith('Correct') === (f(ids[i]) === right[ids[i]]), 'feedback'); await q().locator('.btn.primary').last().click(); } };
  const ten = [...Array(10).keys()], bad3 = [1, 4, 8]; await run(ten, i => bad3.includes(i) ? (right[i] + 1) % 4 : right[i]); ok((await q().innerText()).includes('7 of 10'), 'score 7'); ok(await p.evaluate(() => !!AV.store.get('done')['day6/check']), 'topic is marked as done'); await p.shot('check-result');
  await q().locator('[data-fix]').click(); await run(bad3, i => i === 4 ? (right[i] + 1) % 4 : right[i], 'Correction: question'); ok((await q().innerText()).includes('2 of 3'), 'correction round'); await q().locator('[data-fix]').click(); await run([4], i => right[i], 'Correction: question'); ok((await q().innerText()).includes('All mistakes are corrected'), 'all corrected'); ok((await q().innerText()).includes('7 of 10'), 'best first try stays 7');
  await q().locator('[data-again]').click(); await run(ten, i => right[i]); ok((await q().innerText()).includes('10 of 10'), 'score 10'); eq(await q().locator('[data-fix]').count(), 0, 'nothing to correct');
  await p.evaluate(() => { location.hash = '#/learn/calc/check'; }); await p.waitForTimeout(150); ok((await q().innerText()).includes('Question 1 of 10'), 'check of the calculation views is separate');
  await p.context().close();
}

/* 7. ABAP and CDS: parse every new example */
{
  const p = await open(); await p.go('day6/methods'); const code = await p.evaluate(() => Object.values(AV.code).filter(c => /^(d6|cv)-/.test(c.id) && c.lang !== 'sql').map(c => [c.id, AV.suffix(c.text)])); await p.context().close();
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
