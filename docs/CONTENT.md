# How content works

Plain classic scripts, no build step, no modules (the site must also open from `file://`). Everything hangs off `window.AV`. Script order is in `index.html`.

## Lessons
`AV.registerModule({ id, title, summary, topics: [...] })`. A topic:
`{ id, title, short, level: 'Fundamental'|'Intermediate'|'Advanced', flags: ['RAP-specific', ...], lead, goals: [], blocks: [], exercise: { task, hint, solution: [blocks] }, related: ['module/topic' or 'Label|route'], sources: ['sourceId'], kw: 'extra search words' }`
Its address is `#/learn/<module>/<topic>`. "Mark as done", breadcrumb, side list, previous/next and search come for free.

Block helpers (`const B = AV.B`): `B.p(text)`, `B.h(text)`, `B.list([..])`, `B.steps([..])`, `B.table(head, rows, caption)`, `B.note('info'|'warn'|'rule', title, text)`, `B.code(codeId)`, `B.viz(name, args, title, hint)`, `B.fold(title, [blocks])`, `B.html(string)`.
Text supports `` `code` ``, `**bold**`, `[label](#/route)` and `[label](https://...)`; everything else is escaped.

## Code examples
`AV.registerCode(id, { title, lang: 'abap'|'cds'|'ddl'|'dcl'|'mde'|'sql', object: 'ZD3_CUST_00', topic: 'module/topic', level, intro, run: 'how to run it', out: 'console text' or { title, head, rows, num: [numeric column indexes] }, segs: [[codeLines, explanation], ...] })`.
Each segment is one or more whole lines plus the explanation shown when a student clicks it. Use `''` as explanation for blank lines. The full example is the segments joined by newlines. `hidden: true` keeps it out of search and Code Reference (solutions).

## Visualizers
`AV.viz.name = (root, args) => { ... }` fills `root` and wires events. Helpers: `AV.grid(head, rows, { num, data: true, mark: (row, i) => 'hit'|'miss'|'new'|'chg'|'off', caption })` (a `null` cell shows as null), `AV.segmented(label, options, value, name)` with `AV.onSegmented(root, name, cb)`, `AV.codeBlock(codeId, { bare: true })`, `AV.icon(name)`, `AV.t(text)`, `AV.esc`, `AV.announce(msg)` for screen readers. Timers must be stopped with `AV.onLeave(fn)`.
Classes: `.cols`, `.panel`, `.flow` with `.node` + `.arr`, `.row`, `.btn` (`primary`, `sm`), `.input`, `.field`. A node takes the colour of its layer: `dic` Dictionary, `tab` database table, `mem` internal table, `cdsc` CDS, `abapc` ABAP class.
Sample data and calculations: `AV.shop`. Never type a result by hand if it can be computed from it.

## Names
Object names end in `_00` (`ZD3_CUST_00`, `ZCL_D3_FILL_00`, Day 4: `ZD4_...`, `ZCL_D4_...`, Day 5: `ZD5_...`, `ZCL_D5_...`, Day 6: `ZD6_...`, `ZCL_D6_...`, `ZCX_D6_...`). The site swaps `_00` for the student's number everywhere. Element names are CamelCase.

## Writing
Plain, short sentences for beginners. No em-dashes. No "simply" or "just". Say what is release-dependent, RAP-specific or not runnable.

## Classes, lab steps, quiz questions, errors and search words

- `AV.registerMain(id, 'ZCL_D3_NAME_00', def)` registers only the lines of the `main` method. The page shows those lines. **Full class** and **Copy class** give the complete class.
- A lab step is one entry of `AV.labSteps` in `js/data/project.js`: `id, title, object, layer, type, level, learn, errors, goal, blocks, check`.
- A quiz question is one `add(...)` or `tf(...)` line in `js/data/quiz.js`. `a` is the index of the right answer, counted from 0. For `error` questions it is the wrong line. `why` is the explanation and `link` is the lesson.
- A common error is one entry of `AV.errors` in `js/data/errors.js`. A search word is one row in `js/data/keywords.js`.
- The table "Find a topic by class day" on the roadmap is `AV.plan` in `js/data/plan.js`: day, subtitle, and rows of `[label, 'module/topic?s=section']`.
- After a change run `npm test` and `npm run test:abap`.
