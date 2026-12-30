/* Practical lab: overview (#/lab), one page per step (#/lab/<step>), error list (#/lab/errors). */
(() => {
  const { $, t, esc, icon } = AV, isDone = s => !!AV.store.get('steps')[s.id];
  const errItem = (e, open) => `<details class="fold" ${open ? 'open' : ''}><summary>${icon('chevron')}<span>${t(e.title)}</span></summary><div class="fold-b" id="s-${e.id}" tabindex="-1"><p><strong>Why:</strong> ${t(e.cause)}</p><p><strong>What to do:</strong> ${t(e.fix)}</p></div></details>`;
  const overview = () => {
    const L = AV.labSteps, n = L.filter(isDone).length, next = L.find(s => !isDone(s));
    return { title: 'Practical Lab', crumbs: [['Practical Lab']], html: `<article class="topic wide">
      <header class="th"><h1>Practical Lab: Book Shop</h1><p class="lead">Build a small order system in Eclipse, from the first domain to a finished report. Each step has the code, the expected result and help for common errors.</p></header>
      <div class="row mid">${next ? `<a class="btn primary" href="#/lab/${next.id}">${n ? 'Continue with step ' + (L.indexOf(next) + 1) : 'Start with step 1'}</a>` : `<a class="btn primary" href="#/quiz">All steps done. Take the quiz</a>`}<a class="btn" href="#/lab/errors">Common errors</a><span class="muted">${n} of ${L.length} steps done</span></div>
      <ol class="labl">${L.map((s, i) => `<li><a href="#/lab/${s.id}" class="${s.layer}${isDone(s) ? ' ok' : ''}"><span class="n">${isDone(s) ? icon('check') : i + 1}</span><span class="b"><b>${t(s.title)}</b><small>${t(s.goal)}</small></span><span class="o"><i>${s.type}</i><code>${esc(AV.suffix(s.object))}</code></span>${isDone(s) ? '<span class="sr">done</span>' : ''}</a></li>`).join('')}</ol>
      ${AV.blocks([AV.B.note('info', 'Before you start', 'You need Eclipse with the ABAP Development Tools, a project connected to your training system, and a package you may write to. The code follows ABAP release 7.58, the release of SAP S/4HANA 2023.')])}</article>` };
  };
  const errors = r => ({ title: 'Common errors', crumbs: [['Practical Lab', 'lab'], ['Common errors']], html: `<article class="topic"><header class="th"><h1>Common errors and how to fix them</h1><p class="lead">Open the line that matches your problem. The exact words in Eclipse can differ.</p></header>
    ${AV.errors.map(e => errItem(e, r.q.get('s') === e.id)).join('')}
    ${AV.blocks([AV.B.h('If nothing helps'), AV.B.steps(['Read the first message in the **Problems** view. Later messages are often caused by the first one.', 'Press **Ctrl+F2** to check the syntax without activating.', 'Compare your code with the example, line by line. The copy button gives you a clean version.', 'Activate everything that is still inactive with **Ctrl+Shift+F3**.'])])}</article>` });
  AV.pages.lab = r => {
    const id = r.parts[1]; if (!id) return overview(); if (id === 'errors') return errors(r);
    const L = AV.labSteps, i = L.findIndex(s => s.id === id), s = L[i]; if (!s) return AV.pages.notfound(r);
    const prev = L[i - 1], next = L[i + 1], errs = s.errors.map(x => AV.errors.find(e => e.id === x));
    return { title: `Step ${i + 1}: ${s.title}`, crumbs: [['Practical Lab', 'lab'], [`Step ${i + 1}`]], html: `<div class="learn"><article class="topic">
      <header class="th"><h1>Step ${i + 1}: ${t(s.title)}</h1><div class="tags">${AV.levelTag(s.level)}<span class="tag">${s.type}</span><span class="tag"><code>${esc(AV.suffix(s.object))}</code></span></div><p class="lead">${t(s.goal)}</p></header>
      ${AV.blocks(s.blocks)}
      ${AV.blocks([AV.B.note('rule', 'Check your result', s.check)])}
      <h2>If something goes wrong</h2>${errs.map(e => errItem(e)).join('')}<p><a href="#/lab/errors">All common errors</a></p>
      <footer class="tf"><button class="btn ${isDone(s) ? 'done' : 'primary'}" id="mark" aria-pressed="${isDone(s)}">${icon('check')}<span>${isDone(s) ? 'Step done. Click to undo' : 'Mark this step as done'}</span></button>
        <div class="related"><h2>Read the lesson</h2><ul><li><a href="#/learn/${s.learn}">${t(AV.topics[s.learn].title)}</a></li></ul></div>
        <nav class="pn" aria-label="Previous and next step">${prev ? `<a href="#/lab/${prev.id}"><small>Step ${i}</small>${t(prev.title)}</a>` : '<span></span>'}${next ? `<a class="n" href="#/lab/${next.id}"><small>Step ${i + 2}</small>${t(next.title)}</a>` : '<a class="n" href="#/quiz"><small>Next</small>Quiz and assessment</a>'}</nav></footer></article>
      <aside class="rail" aria-label="Project steps"><p>Book Shop project</p><ol>${L.map((x, j) => `<li><a href="#/lab/${x.id}"${x === s ? ' aria-current="page"' : ''}><i class="dot${isDone(x) ? ' on' : ''}">${isDone(x) ? icon('check') : ''}</i><span>${j + 1}. ${t(x.title)}</span>${isDone(x) ? '<span class="sr">done</span>' : ''}</a></li>`).join('')}</ol></aside></div>`,
      mount(root) { $('#mark', root).addEventListener('click', () => { const on = !isDone(s); AV.store.toggle('steps', s.id, on); AV.announce(on ? 'Step marked as done' : 'Step marked as not done'); AV.render({ keep: true }); $('#mark').focus({ preventScroll: true }); });
        const cur = $('.rail [aria-current]', root); if (cur && innerWidth < 1100) cur.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
  };
})();
