/* Day 4: sample data, small calculations and SAP documentation links shared by lessons, code examples and visualizers. */
(() => {
  const S = AV.shop, D = AV.docBase;
  const D4 = AV.d4 = {};
  /* Extra rows for the join playground. They are not part of the Book Shop data. */
  D4.demoCustomer = { id: '0004', name: 'Divya', city: 'Pune', demo: true };
  D4.demoOrder = { id: '001999', cust: '0099', title: 'Git Handbook', qty: 1, price: 250, status: 'N', date: '20261230', demo: true };

  /* Exam: books take their titles and prices from the Book Shop orders. P09 has no publisher row on purpose. */
  D4.publishers = [['P01', 'Lotus Press', 'Chennai'], ['P02', 'Harbour Books', 'Mumbai'], ['P03', 'Northside Media', 'Delhi']].map(([id, name, city]) => ({ id, name, city }));
  const pub = ['P01', 'P02', 'P02', 'P03', 'P01', 'P09'];
  D4.books = S.orders.map((o, i) => ({ id: 'B00' + (i + 1), title: o.title, price: o.price, pub: pub[i] }));
  D4.publisher = id => D4.publishers.find(p => p.id === id) || null;

  /* Challenge: courses and enrolments. The last course has no enrolment on purpose. */
  D4.courses = [['C001', 'ABAP Fundamentals', 4], ['C002', 'CDS Views', 3], ['C003', 'RAP Introduction', 3], ['C004', 'SAP Fiori Basics', 2]].map(([id, title, credits]) => ({ id, title, credits }));
  D4.enrolments = [
    ['E001', 'C001', 'Asha', '20260901', 'A'], ['E002', 'C001', 'Ravi', '20260902', 'A'], ['E003', 'C001', 'Meena', '20260902', 'D'], ['E004', 'C001', 'Divya', '20260905', 'A'],
    ['E005', 'C002', 'Asha', '20260910', 'A'], ['E006', 'C002', 'Karthik', '20260911', 'D'], ['E007', 'C002', 'Ravi', '20260914', 'A'], ['E008', 'C003', 'Meena', '20260920', 'A']
  ].map(([id, course, student, date, status]) => ({ id, course, student, date, status }));
  D4.enrolReport = () => D4.courses.map(c => {
    const e = D4.enrolments.filter(x => x.course === c.id);
    return { ...c, count: e.length, active: e.filter(x => x.status === 'A').length, last: e.length ? e.map(x => x.date).sort().pop() : null };
  });

  /* Theory: book tree (parent-child) and a customer who moved (time-dependent). */
  const inTree = { ABAP: ['ABAP Basics', 'ABAP Advanced'], DATA: ['CDS Made Easy', 'SQL Guide', 'HANA Story'], UX: ['Fiori Design'] };
  D4.tree = [['ALL', '', 'All books'], ['DEV', 'ALL', 'Development'], ['ABAP', 'DEV', 'ABAP language'], ['DATA', 'DEV', 'Data and CDS'], ['UX', 'ALL', 'User experience']].map(([id, parent, name]) => ({ id, parent, name, titles: inTree[id] || [] }));
  D4.history = [['0001', '20200101', '99991231', 'Vadodara'], ['0002', '20200101', '20260331', 'Pune'], ['0002', '20260401', '99991231', 'Chennai'], ['0003', '20200101', '99991231', 'Mumbai']].map(([id, from, to, city]) => ({ id, from, to, city }));

  /* The rows of the order cube: active orders joined to their customer. */
  D4.cube = () => S.active().map(o => { const c = S.customer(o.cust); return { ...o, name: c.name, city: c.city, amount: S.amount(o) }; });
  D4.sum = (rows, f) => rows.reduce((n, r) => n + f(r), 0);
  D4.group = (rows, f) => { const m = new Map(); rows.forEach(r => { const k = f(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); return [...m.entries()]; };
  /* One row per customer, as ZD4_C_CUSTSALES_00 returns it. */
  D4.sales = () => D4.group(D4.cube(), r => r.cust).map(([id, r]) => ({ id, name: r[0].name, city: r[0].city, orders: r.length, qty: D4.sum(r, x => x.qty), amount: D4.sum(r, x => x.amount) })).sort((a, b) => a.id < b.id ? -1 : 1);
  D4.date = d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
  D4.pad = (s, n) => String(s).padEnd(n);
  D4.rpad = (s, n) => String(s).padStart(n);

  /* What the student types or ticks on the Day 4 pages is kept with the other saved data of the site. */
  const saved = () => Object.assign({ text: {}, ticks: {}, hints: 0 }, AV.store.get('day4') || {});
  D4.saved = saved;
  D4.save = (k, v) => { const d = saved(); d[k] = v; AV.store.set('day4', d); };

  Object.assign(AV.sources, {
    d4join: ['ABAP SQL, JOIN', D + 'abapselect_join.htm'], d4single: ['ABAP SQL, SELECT SINGLE', D + 'abapselect_single.htm'], d4where: ['ABAP SQL, WHERE', D + 'abapwhere.htm'], d4null: ['ABAP SQL, assignment rules (null becomes initial)', D + 'abenselect_into_conversion.htm'],
    d4apv: ['CDS projection view, analytical queries', D + 'abencds_analytical_query_apv.htm'], d4apvdef: ['DEFINE TRANSIENT VIEW ENTITY', D + 'abencds_define_view_as_analytical.htm'], d4measure: ['Measures and dimensions', D + 'abencds_measure_dimension_apv.htm'], d4apvelem: ['Analytical query, elements', D + 'abencds_element_apv.htm'],
    d4service: ['DEFINE SERVICE', D + 'abensrvd_define_service.htm'], d4binding: ['Service bindings', D + 'abencds_service_bindings.htm'], d4access: ['CDS access control', D + 'abencds_access_control.htm'], d4inherit: ['DEFINE ROLE, inherited conditions', D + 'abencds_f1_cond_inherit.htm'],
    d4window: ['ABAP SQL, window expressions', D + 'abapselect_over.htm'], d4winfunc: ['ABAP SQL, RANK and other window functions', D + 'abensql_win_func.htm'], d4with: ['ABAP SQL, WITH', D + 'abapwith.htm'], d4groupby: ['ABAP SQL, GROUP BY', D + 'abapgroupby_clause.htm'],
    d4hier: ['DEFINE HIERARCHY', D + 'abencds_f1_define_hierarchy.htm'], d4hieratt: ['Hierarchy attributes', D + 'abencds_hierarchy_attributes.htm'], d4hiersel: ['ABAP SQL, hierarchy as data source', D + 'abenselect_hierarchy.htm'], d4hiernav: ['ABAP SQL, hierarchy navigators', D + 'abenselect_hierarchy_navigators.htm'],
    d4curr: ['CDS unit and currency conversion', D + 'abencds_conv_func_unit_curr_v2.htm'], d4paramanno: ['CDS parameter annotations', D + 'abencds_f1_parameter_annotations.htm'], d4parampass: ['CDS parameter passing', D + 'abencds_select_parameters_v2.htm'], d4sqlpath: ['ABAP SQL, path expressions', D + 'abenabap_sql_path.htm'],
    d4cubes: ['SAP Learning: working with cube views', 'https://learning.sap.com/courses/developing-analytical-models-with-cds-based-analytical-projection-views/working-with-cube-views']
  });
})();
