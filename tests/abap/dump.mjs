// load the site data without a browser
import fs from 'fs'; import vm from 'vm'; import path from 'path';
export const load = dir => { const html = fs.readFileSync(path.join(dir,'index.html'),'utf8'); const files=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>/js\/data\//.test(f));
 const c={console}; c.window=c; c.localStorage={getItem:()=>null,setItem(){}}; c.sessionStorage=c.localStorage; c.document={querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}}; c.addEventListener=()=>{}; c.setTimeout=setTimeout; c.getSelection=()=>''; vm.createContext(c);
 for(const f of ['js/core/ns.js','js/core/icons.js','js/core/highlight.js','js/core/components.js',...files]) vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:f}); return c.AV; };
