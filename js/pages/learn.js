/* Learning module page: one topic at a time, topic list on the side. */
(() => {
  const { $, t, icon, esc } = AV;
  AV.pages.learn = r => {
    const m = AV.modules.find(x => x.id === r.parts[1]);
    if (!m) return AV.pages.notfound(r);
    const tp = r.parts[2] ? AV.topics[m.id + '/' + r.parts[2]] : m.topics[0];
    if (!tp) return AV.pages.notfound(r);
    if (!r.parts[2]) return { redirect: 'learn/' + tp.key };
    const i = m.topics.indexOf(tp), done = AV.store.get('done');
    const all = AV.modules.flatMap(x => x.topics), at = all.indexOf(tp), prev = all[at - 1], next = all[at + 1];
    const ex = tp.exercise;
    return {
      title: tp.title, crumbs: [[m.title, 'learn/' + m.id], [tp.title]],
      html: `<div class="learn">
        <article class="topic">
          <header class="th"><h1>${t(tp.title)}</h1><div class="tags">${AV.levelTag(tp.level)}${AV.flagTags(tp.flags)}</div>
          ${tp.lead ? `<p class="lead">${t(tp.lead)}</p>` : ''}</header>
          ${tp.goals ? `<section class="goals"><h2>After this topic you can</h2><ul>${tp.goals.map(g => `<li>${icon('check')}<span>${t(g)}</span></li>`).join('')}</ul></section>` : ''}
          ${AV.blocks(tp.blocks)}
          ${ex ? `<section class="exercise"><h2 id="s-practice" tabindex="-1">${icon('lab')}Practice in Eclipse</h2>${(Array.isArray(ex.task) ? ex.task : [ex.task]).map(x => `<p>${t(x)}</p>`).join('')}
            ${ex.hint ? `<details class="fold"><summary>${icon('chevron')}<span>Show a hint</span></summary><div class="fold-b"><p>${t(ex.hint)}</p></div></details>` : ''}
            ${ex.solution ? `<details class="fold"><summary>${icon('chevron')}<span>Show one solution</span></summary><div class="fold-b">${AV.blocks(ex.solution)}</div></details>` : ''}</section>` : ''}
          <footer class="tf">
            <button class="btn ${done[tp.key] ? 'done' : 'primary'}" id="mark" aria-pressed="${!!done[tp.key]}">${icon('check')}<span>${done[tp.key] ? 'Done. Click to undo' : 'Mark this topic as done'}</span></button>
            ${tp.related ? `<div class="related"><h2>Related topics</h2><ul>${tp.related.map(k => link(k)).join('')}</ul></div>` : ''}
            ${tp.sources ? `<div class="sources"><h2>SAP documentation</h2><ul>${tp.sources.map(s => AV.sourceLink(s)).join('')}</ul></div>` : ''}
            <nav class="pn" aria-label="Previous and next topic">${prev ? `<a href="#/learn/${prev.key}"><small>Previous</small>${t(prev.title)}</a>` : '<span></span>'}${next ? `<a class="n" href="#/learn/${next.key}"><small>Next</small>${t(next.title)}</a>` : `<a class="n" href="#/lab"><small>Next</small>Practical Lab</a>`}</nav>
          </footer>
        </article>
        <aside class="rail" aria-label="Topics in this module"><p>${esc(m.title)}</p><ol>${m.topics.map(x => `<li><a href="#/learn/${x.key}"${x === tp ? ' aria-current="page"' : ''}><i class="dot${done[x.key] ? ' on' : ''}">${done[x.key] ? icon('check') : ''}</i><span>${t(x.short || x.title)}</span>${done[x.key] ? '<span class="sr">done</span>' : ''}</a></li>`).join('')}</ol></aside>
      </div>`,
      mount(root) {
        $('#mark', root).addEventListener('click', () => {
          const on = !AV.store.get('done')[tp.key];
          AV.store.toggle('done', tp.key, on); AV.announce(on ? 'Topic marked as done' : 'Topic marked as not done');
          AV.render({ keep: true }); $('#mark').focus({ preventScroll: true });
        });
        const cur = $('.rail [aria-current]', root); if (cur && innerWidth < 1100) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
      }
    };
  };
  const link = k => {
    if (AV.topics[k]) return `<li><a href="#/learn/${k}">${t(AV.topics[k].title)}</a></li>`;
    const [l, h] = k.split('|'); return `<li><a href="#/${h}">${t(l)}</a></li>`;
  };
  AV.sourceLink = id => { const s = AV.sources[id]; return s ? `<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>` : ''; };
  AV.pages.notfound = () => ({ title: 'Page not found', html: '<article class="topic"><h1>Page not found</h1><p class="lead">This address does not match a page. Use the menu, or <a href="#/dashboard">go to the dashboard</a>.</p></article>' });
})();
