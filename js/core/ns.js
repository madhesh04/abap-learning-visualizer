/* Global namespace. Classic scripts (no ES modules) so index.html also works from file://. */
window.AV = {
  code: {},        // id -> code example (see registerCode)
  topics: {},      // "module/topic" -> topic
  modules: [],     // ordered learning modules
  viz: {},         // name -> function (root, args)
  pages: {},       // route name -> function (params) -> { html, mount }
  annotations: [], types: [], errors: [], quiz: [], sources: {}
};

AV.$ = (sel, root) => (root || document).querySelector(sel);
AV.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
AV.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- saved preferences and progress ---------- */
AV.store = (() => {
  const KEY = 'abap-visualizer-v1';
  const fresh = () => ({ theme: null, textSize: 100, suffix: '00', done: {}, steps: {}, quiz: {}, last: null });
  let data = fresh();
  try { data = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage blocked: keep defaults */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } };
  return {
    get: k => data[k],
    set(k, v) { data[k] = v; save(); },
    toggle(bucket, id, on) { if (on) data[bucket][id] = 1; else delete data[bucket][id]; save(); },
    resetProgress() { data.done = {}; data.steps = {}; data.quiz = {}; data.last = null; delete data.day4; save();
      try { ['day4', 'day5', 'day6'].forEach(d => sessionStorage.removeItem(`abap-visualizer-${d}-timer`)); } catch (e) { /* ignore */ } }
  };
})();

/* ---------- student number: every _00 object name follows it ---------- */
AV.suffix = s => {
  const n = AV.store.get('suffix');
  return n === '00' ? s : String(s).replace(/\b((?:ZD[3-6]|Z(?:CL|CX|IF|X)_D[3-6])_[A-Z0-9_]*?)_00\b/gi, '$1_' + n);
};

/* ---------- inline text: `code`, **bold**, [label](#/route or https://...) ---------- */
AV.t = s => AV.esc(AV.suffix(s))
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((#\/[^)\s]+|https:\/\/[^)\s]+)\)/g, (m, l, h) =>
    `<a href="${h}"${h[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${l}</a>`);
AV.plain = s => AV.suffix(String(s)).replace(/[`*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/* ---------- registration helpers ---------- */
/* segs: [[code text, explanation], ...]. Each segment is one explained block of lines. */
AV.registerCode = (id, def) => { def.id = id; def.text = def.segs.map(s => s[0]).join('\n'); AV.code[id] = def; };
/* Lines for the main method only. The page shows these lines; Copy and "Full class" give the complete runnable class. */
AV.registerMain = (id, cls, def) => {
  const n = cls.toLowerCase();
  def.lang = 'abap'; def.object = cls;
  const body = def.segs;
  def.full = [[`CLASS ${n} DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.\nENDCLASS.`, 'The definition. The interface makes the class runnable with F9.'], ['', ''],
    [`CLASS ${n} IMPLEMENTATION.\n  METHOD if_oo_adt_classrun~main.`, 'The code that runs starts here.'], ...body, ['  ENDMETHOD.\nENDCLASS.', 'End of the method and of the class.']];
  def.segs = body.map(s => [s[0].replace(/^ {4}/gm, ''), s[1]]);   // shown without the indentation of the method
  AV.registerCode(id, def); def.text = def.full.map(s => s[0]).join('\n');
  def.run = def.run || `Create a class \`${cls}\`, paste the full class, activate with **Ctrl+F3** and run it with **F9**.`;
};
AV.registerModule = mod => {
  mod.topics = mod.topics || [];
  AV.modules.push(mod);
  mod.topics.forEach(t => { t.module = mod.id; t.key = mod.id + '/' + t.id; AV.topics[t.key] = t; });
};
AV.announce = msg => { const r = AV.$('#live'); if (r) { r.textContent = ''; setTimeout(() => { r.textContent = msg; }, 30); } };
