/* Dashboard (#/dashboard) and learning roadmap (#/roadmap). */
(() => {
  const { $, $$, t, esc, icon } = AV;
  const mod = id => AV.modules.find(m => m.id === id), isDone = k => !!AV.store.get('done')[k];
  const lab = () => ({ done: AV.labSteps.filter(s => AV.store.get('steps')[s.id]).length, total: AV.labSteps.length });
  const quizP = () => { const q = AV.quiz.filter(x => x.kind !== 'task'); return { done: q.filter(x => AV.store.get('quiz')[x.id] === 1).length, total: q.length }; };
  const bar = p => `<span class="barm"><i style="width:${p.total ? p.done / p.total * 100 : 0}%"></i></span>`;
  const PHASES = [
    { id: 'dict', title: 'Describe and store data', text: 'Create types and tables, and choose the right data type and annotation.', mods: ['ddic', 'tables'], also: [['Data Types Explorer', 'types'], ['Annotations Explorer', 'annotations']] },
    { id: 'abap', title: 'Work with data in ABAP', text: 'Use internal tables and classes, and save rows safely.', mods: ['itabs', 'classes'] },
    { id: 'cds', title: 'Read data with CDS', text: 'Build your first views and understand each clause.', mods: ['cds'] },
    { id: 'adv', title: 'Connect, calculate and extend', text: 'Joins, totals, associations and extensions.', mods: ['advanced', 'associations', 'extensions'] },
    { id: 'lab', title: 'Build the Book Shop', text: 'Put everything together in 13 steps in Eclipse.', lab: true },
    { id: 'calc', title: 'Model in SAP HANA', text: 'Calculation views: view types, nodes, data sets, calculated and restricted columns.', mods: ['calc'] },
    { id: 'day4', title: 'Day 4: go further', text: 'Analytical views, a coding challenge and timed exam practice.', mods: ['day4'] },
    { id: 'day5', title: 'Day 5: SQLScript', text: 'Grow a SELECT step by step, then write SQLScript in AMDP methods and table functions.', mods: ['day5'] },
    { id: 'day6', title: 'Day 6: AMDP II and projects', text: 'Methods with exceptions, parameters and errors in AMDP, a hierarchy query, and modeling projects.', mods: ['day6'] },
    { id: 'quiz', title: 'Check yourself', text: 'Questions with instant answers, and practical challenges.', quiz: true }
  ];
  const nextUp = () => {
    for (const p of PHASES) {
      for (const id of p.mods || []) { const tp = mod(id).topics.find(x => !isDone(x.key)); if (tp) return ['learn/' + tp.key, AV.plain(tp.title), mod(id).title]; }
      if (p.lab) { const s = AV.labSteps.find(x => !AV.store.get('steps')[x.id]); if (s) return ['lab/' + s.id, `Step ${AV.labSteps.indexOf(s) + 1}: ${s.title}`, 'Practical Lab']; }
    }
    return ['quiz', 'Quiz & Assessment', 'Check yourself'];
  };
  const STACK = [
    ['dic', 'Dictionary types', 'Meaning and rules', 'ZD3_E_CUSTID_00', 'learn/ddic'], ['tab', 'Database tables', 'Rows that stay', 'ZD3_ORDER_00', 'learn/tables'],
    ['cdsc', 'CDS views', 'Questions about the data', 'ZD3_I_ORDER_00', 'learn/cds'], ['abapc', 'ABAP classes', 'Logic that reads and writes', 'ZCL_D3_FILL_00', 'learn/classes'], ['mem', 'Internal tables', 'Rows in memory', 'lt_order', 'learn/itabs']];

  AV.pages.dashboard = () => {
    const o = AV.overall(), n = nextUp(), last = AV.store.get('last'), q = quizP(), l = lab();
    const card = (href, title, text, p, unit) => `<li><a href="#/${href}"><b>${esc(title)}</b><span>${esc(text)}</span>${p ? `${bar(p)}<small>${p.done} of ${p.total} ${unit}</small>` : ''}</a></li>`;
    const m = id => card('learn/' + id, mod(id).title, mod(id).summary, AV.moduleProgress(id), 'topics done');
    return { title: 'Dashboard', html: `<article class="topic wide dash">
      <header class="hero"><div><h1>Learn ABAP by seeing what each line does</h1><p class="lead">Follow one small book shop from a customer number to a finished report. Every picture reacts, and every example can be copied into Eclipse.</p>
        <div class="row mid"><a class="btn primary" href="#/${n[0]}">${o.done ? 'Continue' : 'Start'}: ${t(n[1])}</a><a class="btn" href="#/roadmap">Learning roadmap</a></div>
        ${last && last.title && last.hash !== '#/' + n[0] ? `<p class="muted">Last opened: <a href="${esc(last.hash)}">${esc(last.title)}</a></p>` : ''}</div>
        <div class="panel prog"><h2>Your progress</h2><p class="big">${o.pct}%</p>${bar(o)}<p class="muted">${o.done} of ${o.total} topics and lab steps</p><p class="muted">${q.done} of ${q.total} quiz questions correct</p></div></header>
      <section aria-labelledby="stack-h"><h2 id="stack-h">How the parts belong together</h2><p>Each colour stands for one part of an ABAP system, on every page of this site. Select a part to open its lessons.</p>
        <div class="flow stackf">${STACK.map((s, i) => `${i ? `<span class="arr">${icon('chevron')}</span>` : ''}<a class="node ${s[0]}" href="#/${s[4]}"><small>${s[1]}</small><b>${esc(AV.suffix(s[3])).replace(/_/g, '_<wbr>')}</b><span>${s[2]}</span></a>`).join('')}</div></section>
      <h2>Dictionary and data</h2><ul class="mods">${m('ddic')}${m('tables')}${m('itabs')}${m('classes')}</ul>
      <h2>Core Data Services</h2><ul class="mods">${m('cds')}${m('advanced')}${m('associations')}${m('extensions')}</ul>
      <h2>Look up and practise</h2><ul class="mods six">${card('annotations', 'Annotations Explorer', `${AV.annotations.length} annotations with values, examples and the place where they belong.`)}${card('types', 'Data Types Explorer', `${AV.types.length} types, with help to choose the right one.`)}${card('reference', 'Code Reference', 'All examples in one place. Click a line to read what it does.')}${card('lab', 'Practical Lab', 'Build the Book Shop in Eclipse, step by step.', l, 'steps done')}${card('quiz', 'Quiz & Assessment', 'Answers and reasons after each question.', q, 'correct')}</ul>
      <h2>SAP HANA modeling and class days</h2><ul class="mods">${m('calc')}${m('day4')}${m('day5')}${m('day6')}</ul></article>` };
  };

  AV.pages.roadmap = () => {
    const o = AV.overall(), n = nextUp(), q = quizP();
    const row = (href, label, on, sub) => `<li><a href="#/${href}"${'#/' + href === '#/' + n[0] ? ' class="nxt"' : ''}><i class="dot${on ? ' on' : ''}">${on ? icon('check') : ''}</i><span>${t(label)}</span>${sub || ''}${on ? '<span class="sr">done</span>' : ''}</a></li>`;
    return { title: 'Learning Roadmap', crumbs: [['Learning Roadmap']], html: `<article class="topic wide">
      <header class="th"><h1>Learning Roadmap</h1><p class="lead">Ten stages, from the first data type to your own project. Each stage uses the one before it. You can still open any topic at any time.</p></header>
      <div class="row mid"><a class="btn primary" href="#/${n[0]}">${o.done ? 'Continue' : 'Start'}: ${t(n[1])}</a><span class="muted">${o.done} of ${o.total} done, ${o.pct}%</span></div>
      <section class="plan" aria-labelledby="plan-h"><h2 id="plan-h">Find a topic by class day</h2><div class="plang">${AV.plan.map(([d, s, l]) => `<section class="panel"><h3>${d}</h3><p class="muted">${esc(s)}</p><ul>${l.map(([n, r]) => `<li><a href="#/learn/${r}">${esc(n)}</a></li>`).join('')}</ul></section>`).join('')}</div></section>
      <h2>The ten stages</h2><ol class="road">${PHASES.map((p, i) => {
        const g = p.mods ? p.mods.map(id => { const m = mod(id), pr = AV.moduleProgress(id); return `<section><h3><a href="#/learn/${id}">${esc(m.title)}</a> <small>${pr.done} of ${pr.total}</small></h3><ul>${m.topics.map(x => row('learn/' + x.key, x.short || x.title, isDone(x.key), AV.levelTag(x.level))).join('')}</ul></section>`; }).join('')
          : p.lab ? `<section><h3><a href="#/lab">Practical Lab</a> <small>${lab().done} of ${lab().total}</small></h3><ul>${AV.labSteps.map(s => row('lab/' + s.id, s.title, !!AV.store.get('steps')[s.id])).join('')}</ul></section>`
          : `<section><h3><a href="#/quiz">Quiz &amp; Assessment</a> <small>${q.done} of ${q.total} correct</small></h3><p class="muted">Choose a topic and a difficulty. Wrong answers can be repeated.</p></section>`;
        const all = p.mods ? p.mods.flatMap(id => mod(id).topics).every(x => isDone(x.key)) : p.lab ? lab().done === lab().total : q.done === q.total;
        return `<li class="${all ? 'ok' : ''}"><span class="n">${all ? icon('check') : i + 1}</span><div class="ph"><h2>${esc(p.title)}</h2><p>${esc(p.text)}</p><div class="phg">${g}</div>${p.also ? `<p class="muted">Useful here: ${p.also.map(a => `<a href="#/${a[1]}">${a[0]}</a>`).join(', ')}</p>` : ''}</div></li>`; }).join('')}</ol>
      <section class="panel" aria-label="Reset"><h2>Start again</h2><p>Your progress is stored only in this browser. Resetting removes finished topics, lab steps and quiz answers.</p><div class="row" id="rs"><button class="btn danger" id="rs-1">Reset my progress</button></div></section></article>`,
      mount(root) {
        const box = $('#rs', root), again = () => { box.innerHTML = '<button class="btn danger" id="rs-1">Reset my progress</button>'; ask(); };
        const ask = () => $('#rs-1', box).addEventListener('click', () => {
          box.innerHTML = '<p>This cannot be undone.</p><button class="btn danger" id="rs-y">Yes, reset</button><button class="btn" id="rs-n">Keep my progress</button>';
          $('#rs-n', box).focus(); $('#rs-n', box).addEventListener('click', () => { again(); $('#rs-1', box).focus(); });
          $('#rs-y', box).addEventListener('click', () => { AV.store.resetProgress(); AV.resetQuiz(); AV.render({ keep: true }); AV.announce('Progress was reset'); $('#rs-1').focus(); });
        });
        ask();
      } };
  };
})();
