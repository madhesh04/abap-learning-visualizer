/* Code Explorer: choose a topic, choose an example, click a line. */
(() => {
  const { $, t, esc } = AV;
  const groups = () => AV.modules.map(m => ({ m, list: Object.values(AV.code).filter(c => !c.hidden && c.topic && c.topic.split('/')[0] === m.id) })).filter(g => g.list.length);
  AV.pages.reference = r => {
    const G = groups(), id = r.parts[1], c = id ? AV.code[id] : G[0].list[0];
    if (!c || c.hidden) return AV.pages.notfound(r); if (!id) return { redirect: 'reference/' + c.id };
    const g = G.find(x => x.list.includes(c)), i = g.list.indexOf(c), tp = AV.topics[c.topic], before = g.list[i - 1], after = g.list[i + 1];
    return { title: c.title, crumbs: [['Code Reference', 'reference'], [c.title]], html: `<article class="topic wide cx">
      <header class="th"><h1>Code Reference</h1><p class="lead">Choose an example and click any line to read what it does.</p></header>
      <div class="row"><label class="field"><span>Topic</span><select class="input" id="cx-t">${G.map(x => `<option value="${x.list[0].id}"${x === g ? ' selected' : ''}>${esc(x.m.title)}</option>`).join('')}</select></label>
        <label class="field cx-e"><span>Example</span><select class="input" id="cx-e">${g.list.map(x => `<option value="${x.id}"${x === c ? ' selected' : ''}>${esc(AV.plain(x.title))}</option>`).join('')}</select></label>
        <span class="row"><button class="btn" id="cx-p" ${before ? '' : 'disabled'}>Previous</button><button class="btn" id="cx-n" ${after ? '' : 'disabled'}>Next</button></span></div>
      <h2>${t(c.title)}</h2><div class="tags">${AV.levelTag(c.level || 'Fundamental')}</div>
      ${AV.codeBlock(c.id, { explorer: true })}
      ${tp ? `<p>Read the lesson: <a href="#/learn/${c.topic}">${t(tp.title)}</a></p>` : ''}
      ${AV.blocks([AV.B.note('info', 'This page does not run code', 'ABAP and CDS run only in an SAP system. Copy the example, create the object in Eclipse with the name shown above the code, activate it with **Ctrl+F3**, then use **F9** for a class or **F8** for a table or view. The output shown here is the expected result with the Book Shop sample data.')])}</article>`,
      mount(root) {
        const go = (x, f) => { location.hash = '#/reference/' + x; setTimeout(() => { const e = $(f); if (e) e.focus({ preventScroll: true }); }, 0); };
        $('#cx-t', root).addEventListener('change', e => go(e.target.value, '#cx-t')); $('#cx-e', root).addEventListener('change', e => go(e.target.value, '#cx-e'));
        $('#cx-p', root).addEventListener('click', () => before && go(before.id, '#cx-p')); $('#cx-n', root).addEventListener('click', () => after && go(after.id, '#cx-n'));
      } };
  };
})();
