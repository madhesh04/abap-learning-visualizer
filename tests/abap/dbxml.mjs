const F={zd3_cust_00:[['CLIENT','X','CLNT',3,0],['CUSTOMER_ID','X','NUMC',4,0],['CUSTOMER_NAME','','CHAR',40,0],['CITY','','CHAR',30,0]],
zd3_order_00:[['CLIENT','X','CLNT',3,0],['ORDER_ID','X','NUMC',6,0],['CUSTOMER_ID','','NUMC',4,0],['BOOK_TITLE','','CHAR',40,0],['QUANTITY','','INT4',10,0],['PRICE','','DEC',9,2],['ORDER_DATE','','DATS',8,0],['ORDER_STATUS','','CHAR',1,0]],
zd5_course_00:[['CLIENT','X','CLNT',3,0],['COURSE_ID','X','CHAR',3,0],['COURSE_TITLE','','CHAR',40,0]],
zd5_fee_00:[['CLIENT','X','CLNT',3,0],['RECEIPT_ID','X','NUMC',5,0],['COURSE_ID','','CHAR',3,0],['STUDENT_NAME','','CHAR',40,0],['AMOUNT','','DEC',9,2],['PAID_ON','','DATS',8,0],['FEE_STATUS','','CHAR',1,0]],
zd5_itemord_00:[['CLIENT','X','CLNT',3,0],['ORDER_NO','X','NUMC',5,0],['ITEM','','CHAR',40,0],['QUANTITY','','INT4',10,0],['UNIT_PRICE','','DEC',9,2],['ORDER_DATE','','DATS',8,0],['ORDER_STATUS','','CHAR',1,0]],
// stand-ins for the two CDS views, filled with the rows the views return
zd3_i_customer_00:[['CUSTOMERID','X','NUMC',4,0],['CUSTOMERNAME','','CHAR',40,0],['CITY','','CHAR',30,0]],
zd3_i_order_00:[['ORDERID','X','NUMC',6,0],['CUSTOMERNAME','','CHAR',40,0],['BOOKTITLE','','CHAR',40,0],['STATUSTEXT','','CHAR',9,0],['AMOUNT','','DEC',19,2]]};
const ab={CLNT:'C',NUMC:'N',CHAR:'C',INT4:'X',DEC:'P',DATS:'D'};
export const tables=Object.keys(F);
export const xml=t=>`<?xml version="1.0" encoding="utf-8"?>
<abapGit version="v1.0.0" serializer="LCL_OBJECT_TABL" serializer_version="v1.0.0"><asx:abap xmlns:asx="http://www.sap.com/abapxml" version="1.0"><asx:values><DD02V><TABNAME>${t.toUpperCase()}</TABNAME><DDLANGUAGE>E</DDLANGUAGE><TABCLASS>TRANSP</TABCLASS>${F[t][0][0]==='CLIENT'?'<CLIDEP>X</CLIDEP>':''}<DDTEXT>x</DDTEXT><CONTFLAG>A</CONTFLAG></DD02V><DD03P_TABLE>${F[t].map(f=>`<DD03P><FIELDNAME>${f[0]}</FIELDNAME>${f[1]?'<KEYFLAG>X</KEYFLAG>':''}<ADMINFIELD>0</ADMINFIELD><INTTYPE>${ab[f[2]]}</INTTYPE><INTLEN>${String(f[3]).padStart(6,'0')}</INTLEN>${f[1]?'<NOTNULL>X</NOTNULL>':''}<DATATYPE>${f[2]}</DATATYPE><LENG>${String(f[3]).padStart(6,'0')}</LENG><DECIMALS>${String(f[4]).padStart(6,'0')}</DECIMALS><MASK>  ${f[2]}</MASK></DD03P>`).join('')}</DD03P_TABLE></asx:values></asx:abap></abapGit>`;
