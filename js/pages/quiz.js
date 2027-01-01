/* Quiz & Assessment: start page with topic progress (#/quiz), the running quiz and the result (#/quiz/run). */
(() => {
  const { $, $$, t, esc, icon } = AV;
  const KIND = { mcq: 'Multiple choice', tf: 'True or false', type: 'Identify the data type', anno: 'Identify the annotation', predict: 'Predict the output', error: 'Find the error', fill: 'Complete the code', task: 'Practical challenge' };
  const extra = { types: 'Data Types', annotations: 'Annotations' };
  const areaName = a => extra[a] || AV.modules.find(m => m.id === a).title;
  const areas = () => [...new Set(AV.quiz.map(q => q.area))];
  const st = { area: 'All', level: 'All', kind: 'All', n: '10' };
  let run = null;                                   // { items: [{ q, order, pick, ok }], at, done }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = () => AV.quiz.filter(q => (st.area === 'All' || q.area === st.area) && (st.level === 'All' || q.level === st.level) && (st.kind === 'All' ? q.kind !== 'task' : q.kind === st.kind));
  const start = qs => { run = { at: 0, done: false, items: qs.map(q => ({ q, order: ['mcq', 'type', 'anno'].includes(q.kind) ? shuffle(q.o.map((_, i) => i)) : (q.kind === 'task' ? [] : q.o || q.code).map((_, i) => i), pick: null, ok: null })) }; if (location.hash === '#/quiz/run') AV.render(); else location.hash = '#/quiz/run'; };
  const opts = (list, v) => list.map(x => { const [a, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${a}"${a === v ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
  const inline = q => typeof q.code === 'string' ? '' : q.code && q.kind !== 'error' ? `<pre class="mini qcode" tabindex="0">${AV.highlightLines(AV.suffix(q.code.join('\n')), q.lang === 'abap' ? 'abap' : 'cds').join('\n')}</pre>` : '';

  const home = () => {
    const res = AV.store.get('quiz'), n = pool().length, all = AV.quiz.filter(q => q.kind !== 'task'), right = all.filter(q => res[q.id] === 1).length, wrong = AV.quiz.filter(q => res[q.id] === 0);
    return { title: 'Quiz & Assessment', crumbs: [['Quiz & Assessment']], html: `<article class="topic wide">
      <header class="th"><h1>Quiz &amp; Assessment</h1><p class="lead">${all.length} questions and ${AV.quiz.length - all.length} practical challenges. You get the answer and the reason after each one.</p></header>
      <section class="viz qset" aria-label="Choose your questions"><header><h2>Choose your questions</h2></header><div class="viz-body">
        <div class="row"><label class="field"><span>Topic</span><select class="input" data-q="area">${opts([['All', 'All topics'], ...areas().map(a => [a, areaName(a)])], st.area)}</select></label>
          <label class="field"><span>Difficulty</span><select class="input" data-q="level">${opts([['All', 'All levels'], 'Beginner', 'Intermediate', 'Advanced'], st.level)}</select></label>
          <label class="field"><span>Kind of question</span><select class="input" data-q="kind">${opts([['All', 'All questions'], ...Object.entries(KIND)], st.kind)}</select></label>
          <label class="field"><span>How many</span><select class="input" data-q="n">${opts([['5', '5'], ['10', '10'], ['20', '20'], ['all', 'All']], st.n)}</select></label></div>
        <div class="row mid"><button class="btn primary" id="q-start" ${n ? '' : 'disabled'}>Start</button><span class="muted" id="q-count">${countText(n)}</span></div></div></section>
      <h2>Your progress by topic</h2><p class="muted">${right} of ${all.length} questions answered correctly. The last answer to a question counts.</p>
      <ul class="qareas">${areas().map(a => { const qs = AV.quiz.filter(q => q.area === a && q.kind !== 'task'), r = qs.filter(q => res[q.id] === 1).length, tried = qs.filter(q => q.id in res).length; return `<li class="panel"><h3>${esc(areaName(a))}</h3><div class="barm" role="img" aria-label="${r} of ${qs.length} correct"><i style="width:${r / qs.length * 100}%"></i></div><p class="muted">${r} of ${qs.length} correct${tried ? '' : ', not started'}</p><button class="btn sm" data-area="${a}">Practise<span class="sr"> ${esc(areaName(a))}</span></button></li>`; }).join('')}</ul>
      <div class="row mid">${wrong.length ? `<button class="btn" id="q-wrong">${icon('reset')}Repeat ${wrong.length} wrong ${wrong.length === 1 ? 'answer' : 'answers'}</button>` : ''}<button class="btn" id="q-tasks">Practical challenges</button><a class="btn" href="#/learn/day4/check">Day 4 knowledge check</a><a class="btn" href="#/learn/day5/check">Day 5 knowledge check</a><a class="btn" href="#/learn/day6/check">Day 6 knowledge check</a><a class="btn" href="#/learn/calc/check">Calculation views check</a></div></article>`,
      mount(root) {
        $$('[data-q]', root).forEach(s => s.addEventListener('change', () => { st[s.dataset.q] = s.value; const c = pool().length; $('#q-count', root).textContent = countText(c); $('#q-start', root).disabled = !c; }));
        const take = () => { const p = shuffle(pool()); start(st.n === 'all' ? p : p.slice(0, +st.n)); };
        $('#q-start', root).addEventListener('click', take);
        $$('[data-area]', root).forEach(b => b.addEventListener('click', () => { Object.assign(st, { area: b.dataset.area, level: 'All', kind: 'All', n: 'all' }); take(); }));
        if (wrong.length) $('#q-wrong', root).addEventListener('click', () => start(shuffle(wrong)));
        $('#q-tasks', root).addEventListener('click', () => start(AV.quiz.filter(q => q.kind === 'task')));
      } };
  };
  const countText = n => n ? `${n} ${n === 1 ? 'question matches' : 'questions match'} your choice` : 'No question matches. Change one of the filters.';

  const answerText = q => q.kind === 'fill' ? `\`${q.a}\`` : q.kind === 'error' ? `Line ${q.a + 1}` : q.o[q.a];
  const body = it => {
    const q = it.q, done = it.ok !== null;
    if (q.kind === 'fill') return `${inline(q)}<label class="field"><span>Your answer for the gap</span><input class="input mono" id="q-in" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(it.pick || '')}" ${done ? 'readonly' : ''}></label>`;
    const code = q.kind === 'error', H = code ? AV.highlightLines(AV.suffix(q.code.join('\n')), q.lang === 'abap' ? 'abap' : 'cds') : null;
    return `${inline(q)}<fieldset class="qopts${code ? ' qlines' : ''}"><legend class="sr">${code ? 'Choose the line' : 'Choose an answer'}</legend>${it.order.map(i => {
      const cls = done ? (i === q.a ? 'right' : i === it.pick ? 'wrong' : '') : '';
      return `<label class="${cls}"><input type="radio" name="qa" value="${i}" ${i === it.pick ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${code ? `<span class="no">${i + 1}</span><code>${H[i] || ' '}</code>` : t(q.o[i])}</span>${cls ? `<em>${cls === 'right' ? icon('check') + 'Correct answer' : icon('close') + 'Your answer'}</em>` : ''}</label>`; }).join('')}</fieldset>`;
  };
  const question = () => {
    const it = run.items[run.at], q = it.q, done = it.ok !== null, last = run.at === run.items.length - 1, task = q.kind === 'task', scored = run.items.filter(x => x.ok !== null), pts = scored.filter(x => x.ok).length;
    return { title: `Question ${run.at + 1}`, crumbs: [['Quiz & Assessment', 'quiz'], [`Question ${run.at + 1} of ${run.items.length}`]], html: `<article class="topic quiz">
      <div class="qtop"><span>Question ${run.at + 1} of ${run.items.length}</span><span id="q-score">Score: ${pts} of ${scored.length}</span></div><div class="barm"><i style="width:${(run.at + (done ? 1 : 0)) / run.items.length * 100}%"></i></div>
      <div class="tags">${AV.levelTag(q.level)}<span class="tag">${esc(areaName(q.area))}</span><span class="tag">${KIND[q.kind]}</span></div>
      <h1 class="qh">${t(q.q)}</h1>
      ${task ? `<p>Do this in Eclipse. Then compare your result with this list.</p><ul class="dots">${q.check.map(c => `<li>${t(c)}</li>`).join('')}</ul><details class="fold"><summary>${icon('chevron')}<span>Show one solution</span></summary><div class="fold-b">${AV.codeBlock(q.code)}</div></details>
        <div class="row">${done ? '' : '<button class="btn primary" data-self="1">I solved it</button><button class="btn" data-self="0">Not yet</button>'}</div>${done ? `<div class="note ${it.ok ? 'rule' : 'info'}" id="q-fb" tabindex="-1">${icon(it.ok ? 'check' : 'info')}<div><p class="nt">${it.ok ? 'Well done.' : 'Saved for later.'}</p><p>${it.ok ? 'The challenge counts as solved.' : 'It stays in the list of questions to repeat.'} <a href="#/${q.link}">Read the lesson</a></p></div></div>` : ''}`
      : `<form id="q-form">${body(it)}<div class="row mid">${done ? '' : '<button class="btn primary" type="submit">Check answer</button>'}<span class="muted" id="q-msg" role="alert"></span></div></form>
        ${done ? `<div class="note ${it.ok ? 'rule' : 'warn'}" id="q-fb" tabindex="-1">${icon(it.ok ? 'check' : 'warn')}<div><p class="nt">${it.ok ? 'Correct.' : 'Not correct. The answer is: ' + t(answerText(q))}</p><p>${t(q.why)}</p><p><a href="#/${q.link}">Read the lesson</a></p></div></div>` : ''}`}
      <div class="row mid qnav">${run.at ? '<button class="btn" id="q-back">Back</button>' : ''}${done ? `<button class="btn primary" id="q-next">${last ? 'Show result' : 'Next question'}</button>` : `<button class="btn" id="q-skip">${last ? 'Finish without answer' : 'Skip'}</button>`}<a class="muted" href="#/quiz">End quiz</a></div></article>`,
      mount(root) {
        const settle = (pick, ok) => { it.pick = pick; it.ok = ok; AV.store.get('quiz')[q.id] = ok ? 1 : 0; AV.store.set('quiz', AV.store.get('quiz')); AV.render({ keep: true }); const f = $('#q-fb'); f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); };
        const move = d => { run.at += d; if (run.at >= run.items.length) { run.at = run.items.length - 1; run.done = true; } AV.render({ keep: true }); scrollTo(0, 0); const h = $('#view h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); };
        const f = $('#q-form', root);
        if (f) f.addEventListener('submit', e => {
          e.preventDefault(); if (it.ok !== null) return;
          if (q.kind === 'fill') { const v = $('#q-in', f).value.trim(); if (!v) { $('#q-msg', f).textContent = 'Type an answer first.'; return; } settle(v, q.accept.includes(v.toLowerCase().replace(/[.;]$/, ''))); return; }
          const c = $('input:checked', f); if (!c) { $('#q-msg', f).textContent = 'Choose an answer first.'; return; } settle(+c.value, +c.value === q.a);
        });
        $$('[data-self]', root).forEach(b => b.addEventListener('click', () => settle(b.dataset.self, b.dataset.self === '1')));
        const on = (id, fn) => { const b = $(id, root); if (b) b.addEventListener('click', fn); };
        on('#q-back', () => move(-1)); on('#q-next', () => move(1)); on('#q-skip', () => move(1));
      } };
  };
  const result = () => {
    const I = run.items, right = I.filter(x => x.ok).length, pct = Math.round(right / I.length * 100), wrong = I.filter(x => !x.ok), as = [...new Set(I.map(x => x.q.area))];
    return { title: 'Quiz result', crumbs: [['Quiz & Assessment', 'quiz'], ['Result']], html: `<article class="topic quiz">
      <header class="th"><h1>${right} of ${I.length} correct</h1><p class="lead">${pct} percent. ${pct === 100 ? 'Everything is right.' : pct >= 70 ? 'A good result. Look at the open questions once more.' : 'Read the lessons linked below, then try again.'}</p></header>
      ${AV.grid(['Topic', 'Correct', 'Questions'], as.map(a => { const x = I.filter(y => y.q.area === a); return [areaName(a), String(x.filter(y => y.ok).length), String(x.length)]; }), { num: [1, 2], caption: 'Result by topic' })}
      <h2>Your answers</h2><ol class="qres">${I.map(x => `<li class="${x.ok ? 'yes' : 'no'}">${icon(x.ok ? 'check' : 'close')}<div><p>${t(x.q.q)}</p><p class="muted">${x.ok ? 'Correct' : x.ok === null ? 'Skipped' : 'Wrong'}${x.ok || x.q.kind === 'task' ? '' : `. Answer: ${t(answerText(x.q))}`}. <a href="#/${x.q.link}">Lesson</a></p></div></li>`).join('')}</ol>
      <div class="row">${wrong.length ? `<button class="btn primary" id="q-rw">Repeat wrong and skipped (${wrong.length})</button>` : ''}<button class="btn" id="q-ra">${icon('reset')}Repeat all</button><a class="btn" href="#/quiz">Choose other questions</a></div></article>`,
      mount(root) { AV.announce(`${right} of ${I.length} correct`); if (wrong.length) $('#q-rw', root).addEventListener('click', () => start(shuffle(wrong.map(x => x.q)))); $('#q-ra', root).addEventListener('click', () => start(shuffle(I.map(x => x.q)))); } };
  };
  AV.pages.quiz = r => !r.parts[1] ? home() : r.parts[1] !== 'run' ? AV.pages.notfound(r) : !run ? { redirect: 'quiz' } : run.done ? result() : question();
  AV.resetQuiz = () => { run = null; };
})();
