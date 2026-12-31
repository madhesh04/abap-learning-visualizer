/* Day 5: sample data, calculations and documentation links shared by lessons, code examples and visualizers. */
(() => {
  const S = AV.shop, D = AV.docBase, D4 = AV.d4;
  const D5 = AV.d5 = {};

  /* Student task: courses and fee receipts. Status P paid, O open, R refunded. If open or refunded fees are counted, the first three change. */
  D5.courses = [['K01', 'Web Design'], ['K02', 'Data Analysis'], ['K03', 'Python Basics'], ['K04', 'Cloud Basics'], ['K05', 'SAP HANA Basics']].map(([id, title]) => ({ id, title }));
  D5.fees = [
    ['50001', 'K01', 'Asha', 5000, '20261201', 'P'], ['50002', 'K01', 'Ravi', 5000, '20261202', 'P'], ['50003', 'K02', 'Meena', 8000, '20261203', 'P'], ['50004', 'K02', 'Karthik', 8000, '20261203', 'O'],
    ['50005', 'K03', 'Divya', 4500, '20261205', 'P'], ['50006', 'K03', 'Asha', 4500, '20261207', 'P'], ['50007', 'K03', 'Farhan', 4500, '20261208', 'P'], ['50008', 'K04', 'Ravi', 9000, '20261210', 'O'],
    ['50009', 'K04', 'Neha', 3000, '20261211', 'P'], ['50010', 'K05', 'Karthik', 7500, '20261214', 'P'], ['50011', 'K05', 'Divya', 7500, '20261215', 'R']
  ].map(([id, course, student, amount, date, status]) => ({ id, course, student, amount, date, status }));
  D5.feeTotals = (f = x => x.status === 'P') => D5.courses.map(c => ({ ...c, total: D4.sum(D5.fees.filter(x => x.course === c.id && f(x)), x => x.amount) })).sort((a, b) => b.total - a.total);

  /* Exam: orders of a stationery shop with different dates. The status H has no text on purpose. */
  D5.items = [
    ['10001', 'Notebook A4', 25, 45, '20261201', 'D'], ['10002', 'Gel pen', 100, 12.5, '20261210', 'D'], ['10003', 'Stapler', 4, 180, '20261215', 'C'],
    ['10004', 'Calculator', 6, 650, '20261222', 'O'], ['10005', 'Marker set', 10, 99.9, '20261228', 'O'], ['10006', 'File folder', 40, 22.75, '20261231', 'H']
  ].map(([id, item, qty, price, date, status]) => ({ id, item, qty, price, date, status }));
  D5.itemText = { O: 'Open', D: 'Delivered', C: 'Cancelled' };

  /* Dates are YYYYMMDD strings, as in ABAP. */
  const utc = d => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)), back = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
  D5.days = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  D5.addDays = (d, n) => back(utc(d) + n * 864e5);
  D5.addMonths = (d, n) => { const m = +d.slice(0, 4) * 12 + +d.slice(4, 6) - 1 + n, y = Math.floor(m / 12), last = new Date(Date.UTC(y, m % 12 + 1, 0)).getUTCDate(); return back(Date.UTC(y, m % 12, Math.min(+d.slice(6), last))); };
  D5.validDate = d => /^\d{8}$/.test(d) && d.slice(0, 4) !== '0000' && back(utc(d)) === d;
  D5.today = () => { const n = new Date(); return `${n.getFullYear()}${String(n.getMonth() + 1).padStart(2, '0')}${String(n.getDate()).padStart(2, '0')}`; };
  /* The date that the examples use as today, so that every printed result can be checked. */
  D5.key = '20270105';

  /* One row per customer with a list of the books, as ZD5_TF_CUSTBOOKS_00 returns it. */
  D5.custBooks = () => D4.sales().map(r => ({ ...r, books: S.active().filter(o => o.cust === r.id).map(o => o.title).join(', ') }));

  Object.assign(AV.sources, {
    d5agg: ['ABAP SQL, aggregate functions', D + 'abensql_agg_func.htm'], d5case: ['ABAP SQL, CASE', D + 'abensql_searched_case.htm'], d5str: ['ABAP SQL, string functions', D + 'abensql_string_func.htm'], d5date: ['ABAP SQL, date functions', D + 'abensql_date_func.htm'],
    d5amdp: ['ABAP Managed Database Procedures', D + 'abenamdp.htm'], d5proc: ['AMDP procedure implementations', D + 'abenamdp_procedure_methods.htm'], d5func: ['AMDP function implementations', D + 'abenamdp_function_methods.htm'], d5client: ['AMDP, client handling', D + 'abenamdp_client_handling.htm'],
    d5method: ['METHOD, BY DATABASE PROCEDURE, FUNCTION', D + 'abapmethod_by_db_proc.htm'], d5sql: ['AMDP, SQLScript for SAP HANA', D + 'abenamdp_hdb_sqlscript.htm'], d5exc: ['AMDP, exception classes', D + 'abenamdp_exceptions.htm'], d5vs: ['AMDP compared with ABAP SQL', D + 'abenamdp_vs_abap_sql_abexa.htm'],
    d5tf: ['DEFINE TABLE FUNCTION', D + 'abencds_f1_define_table_function.htm'], d5tfclient: ['Client handling in CDS table functions', D + 'abencds_func_client_handling.htm'], d5cdsdate: ['CDS view entity, date functions', D + 'abencds_date_functions_v2.htm'], d5cdscase: ['CDS view entity, CASE', D + 'abencds_searched_case_expr_v2.htm'], d5session: ['CDS session variables', D + 'abencds_session_variable_v2.htm'],
    d5ref: ['SAP HANA SQLScript Reference 2.0 SPS 07 (PDF)', 'https://help.sap.com/doc/6254b3bb439c4f409a979dc407b49c9b/2.0.07/en-US/SAP_HANA_SQL_Script_Reference_en.pdf'],
    d5admin: ['SAP HANA Administration Guide 2.0 SPS 07 (PDF): column store, delta merge, import, smart data access', 'https://help.sap.com/doc/eb75509ab0fd1014a2c6ba9b6d252832/2.0.07/en-US/SAP_HANA_Administration_Guide_en.pdf'],
    d5cloud: ['SAP samples: AMDP in ABAP for Cloud Development', 'https://github.com/SAP-samples/abap-cheat-sheets/blob/main/12_AMDP.md']
  });
})();
