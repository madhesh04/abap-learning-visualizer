import fs from 'fs'; import {SQLiteDatabaseClient} from '@abaplint/database-sqlite';
import {initializeABAP} from './output/init.mjs';
const log=console.log; await initializeABAP(); const abap=globalThis.abap;
const {plan,shop}=JSON.parse(fs.readFileSync('plan.json'));
const c=abap.context.databaseConnections["DEFAULT"]; let bad=0;

const L='';  // the emulator does not fill the client field, so the seed rows leave it empty too
const q=(s)=>c.execute(s);
const fill=async(mode)=>{ await c.rollback().catch(()=>{}); await q('DELETE FROM "zd3_cust_00"'); await q('DELETE FROM "zd3_order_00"'); if(mode==='empty') return;
 for(const x of shop.c) await q(`INSERT INTO "zd3_cust_00" VALUES ('${L}','${x.id}','${x.name.padEnd(40)}','${x.city.padEnd(30)}')`);
 for(const o of shop.o) await q(`INSERT INTO "zd3_order_00" VALUES ('${L}','${o.id}','${o.cust}','${o.title.padEnd(40)}',${o.qty},${o.price},'${o.date}','${o.status}')`);
 await q('DELETE FROM "zd3_i_customer_00"'); await q('DELETE FROM "zd3_i_order_00"');
 for(const x of shop.c) await q(`INSERT INTO "zd3_i_customer_00" VALUES ('${x.id}','${x.name.padEnd(40)}','${x.city.padEnd(30)}')`);
 for(const o of shop.o.filter(o=>o.status!=='C')) await q(`INSERT INTO "zd3_i_order_00" VALUES ('${o.id}','${shop.c.find(c=>c.id===o.cust).name.padEnd(40)}','${o.title.padEnd(40)}','${({N:'New',S:'Shipped'})[o.status].padEnd(9)}',${o.qty*o.price})`); };
for(const p of plan){ await fill(p.db); let t; try{ const r=await abap.Classes['ZCL_MAIN'].run({name:new abap.types.String().set(p.cls.toUpperCase())}); t=r.get().trimEnd(); }catch(e){ t='EXC '+(e.constructor?.name)+' '+(e.message||'')+(e.stack||'').split('\n').slice(0,4).join('|'); }
 const ok=t===p.out.trimEnd(); if(!ok) bad++; log(ok?'ok  ':'FAIL',p.id); if(!ok) log('--- got\n'+t+'\n--- want\n'+p.out);
 if(p.id==='fill'||p.id==='sql-luw'){ const r=await abap.Classes['ZCL_MAIN'].run({name:new abap.types.String().set(p.cls.toUpperCase())}); log('   second run:',r.get().trimEnd()); } }
log(bad,'failed of',plan.length); process.exit(bad?1:0);
