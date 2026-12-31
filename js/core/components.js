/* Content blocks. Lessons are data; these functions turn each block into HTML. */
(() => {
  const { esc, t, icon } = AV;
  const B = AV.B = {
    p: text => ({ k: 'p', text }),
    h: (text, id) => ({ k: 'h', text, id: id || AV.slug(text) }),
    list: items => ({ k: 'list', items }),
    steps: items => ({ k: 'steps', items }),
    table: (head, rows, caption) => ({ k: 'table', head, rows, caption }),
    note: (kind, title, text) => ({ k: 'note', kind, title, text }), // info | warn | rule
    code: (id, opts) => ({ k: 'code', id, opts: opts || {} }),
    viz: (name, args, title, hint) => ({ k: 'viz', name, args, title, hint }),
    fold: (title, blocks, open) => ({ k: 'fold', title, blocks, open }),
    html: html => ({ k: 'html', html })
  };
  AV.slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* Data grid used for every result table. opts: caption, mark(row,i) -> class, num: [column indexes] */
  AV.grid = (head, rows, opts = {}) => {
    const num = new Set(opts.num || []);
    return `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(AV.plain(opts.caption || 'Table'))}"><table class="${opts.data ? 'data' : ''}">${opts.caption ? `<caption>${t(opts.caption)}</caption>` : ''}
      <thead><tr>${head.map((h, i) => `<th scope="col"${num.has(i) ? ' class="num"' : ''}>${t(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.length ? rows.map((r, i) => `<tr class="${opts.mark ? opts.mark(r, i) || '' : ''}">${r.map((c, j) => c === null
      ? `<td class="null${num.has(j) ? ' num' : ''}">null</td>` : `<td${num.has(j) ? ' class="num"' : ''}>${t(c)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${head.length}" class="empty">No rows</td></tr>`}</tbody></table></div>`;
  };

  const LANG = { abap: 'ABAP', cds: 'CDS', ddl: 'Dictionary DDL', dcl: 'CDS access control', mde: 'Metadata extension', sql: 'SQLScript' };
  const segsOf = fig => { const d = AV.code[fig.dataset.code]; return fig.dataset.full ? d.full : d.segs; };
  const codeLines = (def, segs) => {
    const lines = AV.highlightLines(AV.suffix(segs.map(s => s[0]).join('\n')), def.lang === 'abap' || def.lang === 'sql' ? def.lang : 'cds');
    let n = 0;
    return segs.map((s, si) => {
      const count = s[0].split('\n').length;
      const html = lines.slice(n, n + count).map((l, i) => `<span class="ln" data-seg="${si}"><span class="no" aria-hidden="true">${n + i + 1}</span><span class="tx">${l || ' '}</span></span>`).join('');
      n += count;
      const first = s[0].split('\n').find(x => x.trim()) || 'blank line';
      return s[1] ? `<span class="seg" role="option" aria-selected="false" tabindex="-1" data-seg="${si}" aria-label="${esc(first.trim())}">${html}</span>` : `<span class="seg quiet">${html}</span>`;
    }).join('');
  };
  /* Editor-style block. Click a line, or use the arrow keys, to read what it does. */
  AV.codeBlock = (id, opts = {}) => {
    const d = AV.code[id];
    if (!d) return `<p class="note warn">Missing example: ${esc(id)}</p>`;
    const explained = d.segs.some(s => s[1]);
    return `<figure class="code" data-code="${id}">
      <figcaption><span class="langtag l-${d.lang}">${LANG[d.lang]}</span><span class="fname">${esc(AV.suffix(d.object || d.title))}</span>
        <span class="grow"></span>
        ${d.full ? `<button class="btn ghost sm" data-act="full" aria-pressed="false">Full class</button>` : ''}
        ${opts.explorer ? `<button class="btn ghost sm" data-act="reset-code">${icon('reset')}Reset</button>` : ''}
        <button class="btn ghost sm" data-act="copy">${icon('copy')}<span>${d.full ? 'Copy class' : 'Copy'}</span></button></figcaption>
      <div class="codegrid${explained ? ' has-exp' : ''}">
        <pre class="src" ${explained ? 'role="listbox" tabindex="0"' : 'tabindex="0"'} aria-label="${esc(AV.plain(d.title))}${explained ? '. Use the arrow keys to move between explained lines.' : ''}">${codeLines(d, d.segs)}</pre>
        ${explained ? `<div class="exp" aria-live="polite">${expDefault(d)}</div>` : ''}
      </div>
      ${d.run && !opts.bare ? `<div class="runhint">${icon('play')}<span>${t(d.run)}</span></div>` : ''}
      ${d.out && !opts.bare ? AV.output(d.out) : ''}
    </figure>`;
  };
  const expDefault = d => `<p class="exp-h">Line by line</p><p>${t(d.intro || 'Select a line to see what it does.')}</p><p class="muted">Click a line, or focus the code and use the up and down arrow keys.</p>`;
  AV.output = o => typeof o === 'string'
    ? `<div class="out"><p class="out-h">Expected output</p><pre tabindex="0">${esc(AV.suffix(o))}</pre></div>`
    : `<div class="out"><p class="out-h">${t(o.title || 'Expected data preview (F8)')}</p>${AV.grid(o.head, o.rows, { num: o.num, data: true, caption: o.caption })}</div>`;

  const R = {
    p: b => `<p>${t(b.text)}</p>`,
    h: b => `<h2 id="s-${b.id}" tabindex="-1">${t(b.text)}</h2>`,
    list: b => `<ul class="dots">${b.items.map(i => `<li>${t(i)}</li>`).join('')}</ul>`,
    steps: b => `<ol class="steps">${b.items.map(i => `<li>${t(i)}</li>`).join('')}</ol>`,
    table: b => AV.grid(b.head, b.rows, { caption: b.caption }),
    note: b => `<aside class="note ${b.kind}">${icon(b.kind === 'warn' ? 'warn' : 'info')}<div>${b.title ? `<p class="nt">${t(b.title)}</p>` : ''}<p>${t(b.text)}</p></div></aside>`,
    code: b => AV.codeBlock(b.id, b.opts),
    viz: b => `<section class="viz" aria-label="${esc(AV.plain(b.title || 'Interactive diagram'))}"><header><h3>${t(b.title || 'Try it')}</h3>${b.hint ? `<p>${t(b.hint)}</p>` : ''}</header><div class="viz-body" data-viz="${b.name}" data-args="${esc(JSON.stringify(b.args || {}))}"></div></section>`,
    fold: b => `<details class="fold"${b.open ? ' open' : ''}><summary>${icon('chevron')}<span>${t(b.title)}</span></summary><div class="fold-b">${AV.blocks(b.blocks)}</div></details>`,
    html: b => b.html
  };
  AV.blocks = list => list.map(b => R[b.k](b)).join('\n');

  AV.levelTag = l => `<span class="tag lv-${l.toLowerCase()}">${l}</span>`;
  AV.flagTags = f => (f || []).map(x => `<span class="tag flag">${esc(x)}</span>`).join('');

  /* Every data-viz placeholder is mounted after the page HTML is in the document. */
  AV.mountViz = root => AV.$$('[data-viz]', root).forEach(el => {
    const fn = AV.viz[el.dataset.viz];
    if (!fn) { el.textContent = 'Missing visualizer: ' + el.dataset.viz; return; }
    fn(el, JSON.parse(el.dataset.args || '{}'));
  });
  /* Segmented control. onPick receives the option value. */
  AV.segmented = (label, options, value, name) => `<div class="segc" role="radiogroup" aria-label="${esc(label)}" data-seg-name="${name || ''}">${options.map(o => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return `<button type="button" role="radio" aria-checked="${v === value}" tabindex="${v === value ? 0 : -1}" data-v="${esc(v)}">${t(l)}</button>`;
  }).join('')}</div>`;
  AV.onSegmented = (root, name, cb) => {
    const g = AV.$(`[data-seg-name="${name}"]`, root); if (!g) return;
    const btns = AV.$$('button', g);
    const pick = b => { btns.forEach(x => { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); cb(b.dataset.v); };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); const n = btns[(i + d + btns.length) % btns.length]; n.focus(); pick(n);
      });
    });
  };

  /* ---------- behaviour shared by all code blocks ---------- */
  AV.selectSeg = (fig, i) => {
    const d = AV.code[fig.dataset.code], exp = AV.$('.exp', fig); if (!exp) return;
    const segs = AV.$$('.seg[role]', fig);
    segs.forEach(s => s.setAttribute('aria-selected', s.dataset.seg === String(i)));
    if (i === null) { exp.innerHTML = expDefault(d); return; }
    const s = segsOf(fig)[i], first = s[0].split('\n').filter(x => x.trim());
    exp.innerHTML = `<p class="exp-h">${first.length > 1 ? 'These lines' : 'This line'}</p><p>${t(s[1])}</p>`;
  };
  document.addEventListener('click', e => {
    const seg = e.target.closest('.code .seg[role]');
    if (seg && !String(getSelection())) AV.selectSeg(seg.closest('.code'), seg.dataset.seg);
    const b = e.target.closest('[data-act="copy"]');
    if (b) copy(AV.suffix(AV.code[b.closest('.code').dataset.code].text), b);
    const fl = e.target.closest('[data-act="full"]');
    if (fl) {
      const f = fl.closest('.code'), d = AV.code[f.dataset.code], on = !f.dataset.full; if (on) f.dataset.full = '1'; else delete f.dataset.full;
      fl.setAttribute('aria-pressed', on); fl.textContent = on ? 'Main lines only' : 'Full class'; AV.$('.src', f).innerHTML = codeLines(d, segsOf(f)); AV.selectSeg(f, null);
    }
    const r = e.target.closest('[data-act="reset-code"]');
    if (r) { const f = r.closest('.code'); AV.selectSeg(f, null); AV.$('.src', f).scrollTo(0, 0); AV.announce('Example reset'); }
  });
  document.addEventListener('keydown', e => {
    const src = e.target.closest && e.target.closest('.code .src[role="listbox"]'); if (!src) return;
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d && e.key !== 'Escape' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const fig = src.closest('.code'), segs = AV.$$('.seg[role]', fig);
    if (e.key === 'Escape') { AV.selectSeg(fig, null); return; }
    const cur = segs.findIndex(s => s.getAttribute('aria-selected') === 'true');
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? segs.length - 1 : Math.max(0, Math.min(segs.length - 1, cur + d));
    AV.selectSeg(fig, segs[n].dataset.seg); segs[n].scrollIntoView({ block: 'nearest' });
  });
  async function copy(text, btn) {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (err) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); btn.focus();
    }
    const l = AV.$('span', btn), was = l.dataset.was || l.textContent; l.dataset.was = was; l.textContent = ok ? 'Copied' : 'Press Ctrl+C'; btn.classList.toggle('ok', ok);
    AV.announce(ok ? 'Code copied' : 'Copy failed');
    setTimeout(() => { l.textContent = was; btn.classList.remove('ok'); }, 1600);
  }
  AV.copyText = copy;
})();
