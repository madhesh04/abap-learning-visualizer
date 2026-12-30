/* Parses every ABAP and CDS example with abaplint (ABAP 7.58). It checks syntax only, not a real SAP system. */
import { load } from './abap/dump.mjs';
import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import path from 'path';
const { Registry, MemoryFile, Config, Version } = createRequire(import.meta.url)('@abaplint/core');
const AV = load(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
let bad = 0, n = 0; const skipped = [];
for (const c of Object.values(AV.code)) {
  if (c.frag) { skipped.push(c.id); continue; }
  const cds = c.lang === 'cds' || c.lang === 'mde' || c.lang === 'dcl'; let f;
  const m = c.text.match(/^\s*CLASS\s+(\w+)\s+DEFINITION/i), i = c.text.match(/^\s*INTERFACE\s+(\w+)/i);
  if (c.lang === 'abap') f = m ? m[1].toLowerCase() + '.clas.abap' : i ? i[1].toLowerCase() + '.intf.abap' : null;
  if (c.lang === 'cds') f = /define service/i.test(c.text) ? null : 'zx.ddls.asddls';
  if (c.lang === 'mde') f = 'zx.ddlx.asddlxs';
  if (c.lang === 'dcl') f = 'zx.dcls.asdcls';
  if (!f) { skipped.push(c.id); continue; }
  const conf = Config.getDefault(Version.v758).get(); conf.rules = { parser_error: true, cds_parser_error: true };
  const reg = new Registry(new Config(JSON.stringify(conf))); reg.addFile(new MemoryFile(f, c.text)); reg.parse();
  n++; const is = reg.findIssues();
  if (is.length) { bad++; is.forEach(x => console.log('FAIL', c.id, 'line', x.getStart().getRow(), x.getMessage())); }
}
console.log(`${n} examples parsed, ${bad} with errors. Not checked: ${skipped.join(', ')}`); process.exit(bad ? 1 : 0);
