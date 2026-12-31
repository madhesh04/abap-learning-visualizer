import fs from 'fs'; import {load} from './dump.mjs'; import {xml,tables} from './dbxml.mjs';
const AV=load('/home/user/abap-learning-visualizer'); fs.rmSync('w/src',{recursive:true,force:true}); fs.mkdirSync('w/src',{recursive:true});
const cx=n=>`<?xml version="1.0" encoding="utf-8"?><abapGit version="v1.0.0" serializer="LCL_OBJECT_CLAS" serializer_version="v1.0.0"><asx:abap xmlns:asx="http://www.sap.com/abapxml" version="1.0"><asx:values><VSEOCLASS><CLSNAME>${n.toUpperCase()}</CLSNAME><LANGU>E</LANGU><DESCRIPT>x</DESCRIPT><STATE>1</STATE><CLSCCINCL>X</CLSCCINCL><FIXPT>X</FIXPT><UNICODE>X</UNICODE></VSEOCLASS></asx:values></asx:abap></abapGit>`;
const plan=[]; let i=0;
const skipped=[]; // needs a real CDS feature, or an SQL expression type the emulator does not know
// quiz questions "What does this code write?": run the snippet and compare it with the right answer
for(const q of AV.quiz.filter(q=>q.out)) AV.code['quiz-'+q.id]={id:'quiz-'+q.id,lang:'abap',topic:'quiz',out:q.o[q.a],text:`CLASS zcl_q DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.\nENDCLASS.\nCLASS zcl_q IMPLEMENTATION.\n  METHOD if_oo_adt_classrun~main.\n${q.code.join('\n')}\n  ENDMETHOD.\nENDCLASS.`};
for(const c of Object.values(AV.code)){ if(c.lang!=='abap'||c.frag) continue; const m=c.text.match(/^CLASS (\w+) DEFINITION/i); if(!m) continue; if(/day4/.test(c.topic||'')) continue; if(c.needsCds===true||['adv-explain','d5-totals','d5-functions'].includes(c.id)||/BY DATABASE (FUNCTION|PROCEDURE)|cx_amdp_error/i.test(c.text)){skipped.push(c.id);continue;}
 const run=/if_oo_adt_classrun~main/.test(c.text)&&typeof c.out==='string'; let n=m[1].toLowerCase(), txt=c.text; txt=txt.replace(/INSERT (\w+) FROM TABLE @\( VALUE #\(\n([\s\S]*?) \) \)\./g,(x,t,r)=>`DATA t_${t} TYPE STANDARD TABLE OF ${t} WITH DEFAULT KEY.\n    t_${t} = VALUE #(\n${r} ).\n    INSERT ${t} FROM TABLE @t_${t}.`); // the emulator cannot infer the type of # here
  if(run){ const nn='zcl_t'+(++i); txt=txt.replaceAll(new RegExp('\\b'+n+'\\b','gi'),nn); n=nn; plan.push({id:c.id,cls:nn,out:c.out,db:c.db||''}); }
 fs.writeFileSync(`w/src/${n}.clas.abap`,txt+'\n'); fs.writeFileSync(`w/src/${n}.clas.xml`,cx(n)); }
for(const t of tables) fs.writeFileSync(`w/src/${t}.tabl.xml`,xml(t));
fs.writeFileSync('w/src/zcl_out.clas.abap',`CLASS zcl_out DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun_out.
    DATA text TYPE string.
ENDCLASS.
CLASS zcl_out IMPLEMENTATION.
  METHOD if_oo_adt_classrun_out~write.
    text = text && data && |\\n|.
  ENDMETHOD.
  METHOD if_oo_adt_classrun_out~get.
  ENDMETHOD.
ENDCLASS.
`); fs.writeFileSync('w/src/zcl_out.clas.xml',cx('zcl_out'));
fs.writeFileSync('w/src/zcl_main.clas.abap',`CLASS zcl_main DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    CLASS-METHODS run IMPORTING name TYPE string RETURNING VALUE(text) TYPE string.
ENDCLASS.
CLASS zcl_main IMPLEMENTATION.
  METHOD run.
    DATA o TYPE REF TO zcl_out.
    DATA r TYPE REF TO if_oo_adt_classrun.
    CREATE OBJECT o.
    CREATE OBJECT r TYPE (name).
    r->main( o ).
    text = o->text.
  ENDMETHOD.
ENDCLASS.
`); fs.writeFileSync('w/src/zcl_main.clas.xml',cx('zcl_main'));
fs.writeFileSync('w/plan.json',JSON.stringify({plan,shop:{c:AV.shop.customers,o:AV.shop.orders}}));
fs.writeFileSync('w/abap_transpile.json',JSON.stringify({input_folder:'src',output_folder:'output',libs:[{folder:'../open-abap-core',files:'/src/**/*.*'}],write_unit_tests:false,options:{ignoreSyntaxCheck:false,addFilenames:true,addCommonJS:true,unknownTypes:'runtimeError',setup:{filename:'../setup.mjs',preFunction:'setup'}}}));
console.log(plan.length,'examples, not run here:',skipped.join(', '));
