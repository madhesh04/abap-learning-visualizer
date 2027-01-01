/* Day 6: sample data and documentation links shared by lessons, code examples and visualizers. */
(() => {
  const S = AV.shop, D = AV.docBase, D4 = AV.d4, D5 = AV.d5, D6 = AV.d6 = {};

  /* The Book Shop orders all have the same date. For the date parameter every order gets its own one. */
  D6.dates = { '001001': '20261205', '001002': '20261212', '001003': '20261220', '001004': '20261222', '001005': '20261228', '001006': '20261230' };
  D6.orders = S.orders.map(o => ({ ...o, date: D6.dates[o.id] }));
  D6.from = '20261215';
  D6.sales = (from = '00000000') => S.customers.map(c => { const r = D6.orders.filter(o => o.cust === c.id && o.status !== 'C' && o.date >= from); return { id: c.id, name: c.name, orders: r.length, amount: D4.sum(r, S.amount) }; }).filter(c => c.orders);

  /* Student task: fee receipts of another year. The receipts of 2026 are the ones of Day 5. */
  D6.moreFees = [['50101', 'K01', 'Neha', 4500, '20250110', 'P'], ['50102', 'K03', 'Ravi', 4000, '20250615', 'P'], ['50103', 'K03', 'Divya', 4000, '20250616', 'P'], ['50104', 'K05', 'Asha', 7000, '20250820', 'P'], ['50105', 'K02', 'Farhan', 7500, '20251102', 'O']]
    .map(([id, course, student, amount, date, status]) => ({ id, course, student, amount, date, status }));
  D6.feesOf = year => D5.courses.map(c => { const r = [...D5.fees, ...D6.moreFees].filter(f => f.course === c.id && f.status === 'P' && f.date.slice(0, 4) === year); return { ...c, n: r.length, total: D4.sum(r, f => f.amount) }; }).filter(c => c.n);

  /* Exam: book loans. The last two return dates are wrong. */
  D6.loans = [['20261201', '20261215', '20261210'], ['20261201', '20261215', '20261215'], ['20261201', '20261215', '20261220'], ['20261201', '20261215', '20261125'], ['20261201', '20261215', '00000000']];
  D6.fine = ([b, due, ret]) => ret < b ? null : Math.max(0, D5.days(due, ret)) * 5;

  Object.assign(AV.sources, {
    d6meth: ['METHODS, parameters', D + 'abapmethods_general.htm'], d6func: ['METHODS, RETURNING', D + 'abapmethods_functional.htm'], d6raise: ['RAISE EXCEPTION', D + 'abapraise_exception_class.htm'], d6try: ['CATCH', D + 'abapcatch_try.htm'], d6cat: ['Exception categories', D + 'abenexception_categories.htm'],
    d6amdpm: ['AMDP methods, rules for parameters', D + 'abenamdp_methods.htm'], d6anno: ['CDS, annotations for parameters', D + 'abencds_f1_parameter_annotations.htm'], d6param: ['CDS view entity, parameters', D + 'abencds_parameter_list_v2.htm']
  });
})();
