/* Calculation views: sample data, lessons and knowledge check. Interactive parts are in js/visualizers/calc.js. */
(() => {
  const B = AV.B;
  const HD = 'https://help.sap.com/doc/', GUIDE = HD + '227fc55c4fc44a43b43752d6b127bdf3/2.0.07/en-US/SAP_HANA_Modeling_Guide_for_SAP_HANA_XS_Advanced_Model_en.pdf';
  const CV = AV.cv = {};
  /* One row for each region, year and product. SOUTH is the only region with two rows in one year, so grouping becomes visible. */
  CV.sales = [['NORTH', 2025, 'Notebook', 24, 1200], ['NORTH', 2026, 'Notebook', 30, 1500], ['NORTH', 2026, 'Pen set', 40, 800], ['SOUTH', 2025, 'Notebook', 18, 900], ['SOUTH', 2026, 'Notebook', 22, 1100], ['SOUTH', 2026, 'Pen set', 30, 600], ['WEST', 2025, 'Pen set', 25, 500], ['WEST', 2026, 'Notebook', 40, 2000]]
    .map(([region, year, product, qty, revenue]) => ({ region, year, product, qty, revenue }));
  CV.y2025 = [['P1', 'Notebook'], ['P2', 'Pen set'], ['P3', 'Stapler']];
  CV.y2026 = [['P1', 'Notebook'], ['P2', 'Pen set'], ['P4', 'Marker set']];

  Object.assign(AV.sources, {
    cvGuide: ['SAP HANA Modeling Guide 2.0 SPS 07 (PDF): calculation views', GUIDE],
    cvHier: ['SAP HANA Hierarchy Developer Guide 2.0 SPS 07 (PDF)', HD + 'e4fc5d26a38c4dc28802a3b87cd5eb10/2.0.07/en-US/SAP_HANA_Hierarchy_Developer_Guide_en.pdf'],
    cvDev: ['SAP HANA Developer Guide for XS Advanced 2.0 SPS 07 (PDF): projects, HDI, Git', HD + '6165d52d8f534ea1a9c5aff17a672f64/2.0.07/en-US/SAP_HANA_Developer_Guide_for_SAP_HANA_XS_Advanced_Model_en.pdf'],
    cvMig: ['SAP HANA XS Advanced Migration Guide (PDF)', HD + '4b2182c05561496d83e2a32b7d22a625/2.0.06/en-US/SAP_HANA_XS_Advanced_Migration_Guide_en.pdf'],
    cvSet: ['CDS view entity, set operators', AV.docBase + 'abencds_set_operators.htm']
  });

  const no = B.html(`<p class="d4-run no"><b>Theory</b><span>${AV.t('You build calculation views in SAP Web IDE or SAP Business Application Studio, in a project for SAP HANA. The ABAP Development Tools in Eclipse do not create them. In ABAP you build CDS views instead, so each page also shows the CDS way.')}</span></p>`);

  const intro = {
    id: 'intro', title: 'Calculation views and their types', short: 'Introduction and view types', level: 'Intermediate', flags: ['SAP HANA only'],
    lead: 'A calculation view is a view that you draw instead of type. You connect boxes, and SAP HANA turns the drawing into a query.',
    goals: ['Explain what a calculation view is', 'Choose between cube, dimension and SQL access only', 'Name the parts that every calculation view has', 'Compare it with a CDS view'],
    kw: 'calculation view graphical model cube dimension sql access only data category semantics node attribute measure hdbcalculationview design features web ide hdi day 3',
    blocks: [
      no,
      B.h('What is a calculation view?'),
      B.p('A calculation view reads tables or other views, joins and calculates, and returns rows. It stores no data. That is the same idea as a CDS view. The difference is how you build it: you place **nodes** on a canvas and connect them from bottom to top. Each node does one job and passes its rows to the node above.'),
      B.viz('dayCvNodes', { simple: true }, 'Follow the rows from the tables to the result', 'Select a node. You see the rows that leave it.'),
      B.h('Two kinds of columns'),
      B.table(['', 'Attribute', 'Measure'], [['What it is', 'Describes something', 'A number that can be added up or averaged'], ['Examples', 'Customer, city, order date', 'Amount, quantity'], ['In a report', 'You group and filter by it', 'You see it as a total'], ['In CDS', 'A normal element', "An element with `@Aggregation.default: #SUM`"]], 'Attributes and measures'),
      B.h('The view types'),
      B.p('When you create the view you choose a **data category**. It decides who can use the view and which node is on top at the start.'),
      B.table(['Data category', 'What it is for', 'First top node', 'Measures?', 'Seen by reporting tools?'], [
        ['**Cube**', 'Reports with totals. Facts such as sales.', 'Aggregation', 'Yes, at least one', 'Yes'],
        ['**Dimension**', 'Master data such as customers. Used in lists and in star joins.', 'Projection', 'No, attributes only', 'Yes, as a list or inside a cube'],
        ['**SQL Access Only**', 'A helper view that other views or SQL statements read.', 'Projection', 'Optional', 'No']], 'Three data categories'),
      B.viz('dayCvType', {}, 'Which type do you need?', 'Read the situation and choose a type.'),
      B.note('info', 'A cube can have a star join', 'If the top node is a star join, the cube connects one fact with several dimension views. You find this under [CUBE with star join](#/learn/day4/theory?s=cube-with-star-join).'),
      B.h('Common design features'),
      B.p('These parts are the same in every calculation view, whatever its type.'),
      B.table(['Feature', 'What it does'], [
        ['**Nodes**', 'Boxes that do one job each, for example projection, join or aggregation. The next lesson shows them.'],
        ['**Mapping**', 'Here you choose which columns a node passes on. A column that you do not map is not available above.'],
        ['**Semantics node**', 'Always the highest node. Here you say which column is an attribute and which is a measure, and you give labels, units and currencies.'],
        ['**Hidden columns**', 'A column can be used inside the view and still be hidden from the user.'],
        ['**Client handling**', 'You choose the client column of each table, so that only rows of your client are read.'],
        ['**Reuse**', 'A finished view can be the source of another view, in several layers.'],
        ['**Build and data preview**', 'Save stores the design file. **Build** creates the view in the database. Only then can you preview its data.']], 'What all calculation views share'),
      B.note('tip', 'Only what you ask for is calculated', 'If a query does not ask for a column, SAP HANA leaves it out, and often the join behind it too. This is called pruning and makes large models fast. So use the right join type, because a wrong one can change the result when a join is left out.'),
      B.h('Create one: the steps'),
      B.steps(['In the project, open the folder `src` of the database module.', 'Right-click and choose **New, Calculation View**. Enter a name and the data category.', 'Drag nodes to the canvas and add the tables with the plus sign.', 'Map the columns that you need in each node.', 'Open the **Semantics** node and check attributes and measures.', 'Save and choose **Build**. Then choose **Data Preview**.']),
      B.h('Calculation view or CDS view?'),
      B.table(['', 'Calculation view', 'CDS view entity'], [['Built', 'With nodes on a canvas', 'With source code'], ['Tool', 'SAP Web IDE, SAP Business Application Studio', 'ABAP Development Tools'], ['File or object', '`.hdbcalculationview` in an HDI container', 'Data definition in the ABAP system'], ['Transport', 'With a multi-target application', 'With the ABAP transport system'], ['Client', 'You choose the client column', 'Handled by ABAP'], ['Access control', 'Analytic privileges of SAP HANA', 'CDS access control'], ['Good for', 'Models directly in SAP HANA, without ABAP', 'Everything in an ABAP system such as SAP S/4HANA']], 'The same idea in two worlds')
    ],
    exercise: { task: 'Take the view `ZD3_I_ORDER_00` of the Book Shop. Which data category would it have as a calculation view? Write down its attributes and its measures.', hint: 'It contains orders with an amount and a quantity. Can you add them up?' },
    related: ['calc/nodes', 'day4/analytical', 'cds/what'], sources: ['cvGuide']
  };

  const nodes = {
    id: 'nodes', title: 'Projection nodes and join nodes', short: 'Projection and join nodes', level: 'Intermediate', flags: ['SAP HANA only'],
    lead: 'Projection takes what you need from one source. Join puts two sources side by side. Most views start with these two.',
    goals: ['Use a projection to choose columns and filter rows', 'Choose the right join type', 'Say what aggregation and rank add', 'Write the same step in CDS'],
    kw: 'projection node join node aggregation rank star join inner left outer right full referential text join cardinality pipeline calculation view day 3',
    blocks: [
      no,
      B.h('Build a view from nodes'),
      B.p('The view below answers the question: what did each customer order? It uses the Book Shop tables. One extra order, 001999, belongs to a customer who does not exist, so that you can see what the join type does.'),
      B.viz('dayCvNodes', {}, 'Calculation view builder', 'Change the settings, then select a node to see its rows and the same step in CDS.'),
      B.h('Projection node'),
      B.list(['It has exactly **one** input.', 'You choose the **columns** that go on. Fewer columns means less data to move.', 'You can **filter** rows, so that the nodes above have less to do.', 'You can add **calculated columns**, for example quantity times price.']),
      B.note('rule', 'Filter early', 'Put the filter into the lowest projection that knows the column. Then the join and the totals work with fewer rows.'),
      B.h('Join node'),
      B.p('A join node has two or more inputs. You draw a line from a column on the left to a column on the right. This line is the join condition.'),
      B.table(['Join type', 'Which rows stay?', 'In CDS'], [
        ['**Inner**', 'Only rows with a match on both sides', '`inner join`'],
        ['**Left outer**', 'All rows of the left side. Missing values on the right are null.', '`left outer join`'],
        ['**Right outer**', 'All rows of the right side', '`right outer join`'],
        ['**Full outer**', 'All rows of both sides', 'Not available in a CDS view entity'],
        ['**Referential**', 'Like inner, but SAP HANA trusts that every row has a match. It skips the join if no column of the other table is asked for.', 'Similar to an association: no join if you do not use it'],
        ['**Text**', 'Brings the text in the language of the user from a text table', 'Association to a text view with `$session.system_language`']], 'Join types'),
      B.note('warn', 'Referential join needs clean data', 'If a customer is missing, a referential join can return different totals, depending on the columns that the user selects. Use it only if the data is really complete.'),
      B.p('You also enter the **cardinality**, for example n..1 from orders to customers. SAP HANA uses it to find a faster way. A wrong cardinality can give wrong results.'),
      B.h('The other nodes at a glance'),
      B.table(['Node', 'Inputs', 'Job', 'Lesson'], [
        ['Aggregation', '1', 'Groups rows and calculates totals', '[Aggregating data](#/learn/day4/theory)'],
        ['Union', '2 or more', 'Puts rows below each other', '[Data sets](#/learn/calc/sets)'],
        ['Intersect, Minus', 'exactly 2', 'Rows in both sources, or only in the first one', '[Data sets](#/learn/calc/sets)'],
        ['Rank', '1', 'Keeps the first rows of each group, for example the top 3', '[Rank nodes](#/learn/day4/theory?s=rank-nodes)'],
        ['Star join', '1 fact and dimension views', 'Connects a fact with its dimensions', '[Star join](#/learn/day4/theory?s=cube-with-star-join)'],
        ['Table function', 'parameters', 'Runs SQLScript when nodes are not enough', '[Table functions](#/learn/day5/tablefunction)']], 'More nodes'),
      B.h('Compare each node with CDS'),
      B.table(['Node', 'In a CDS view entity'], [['Projection, columns', 'The element list in `{ }`'], ['Projection, filter', '`where`'], ['Join', '`inner join`, `left outer join`, or an association'], ['Aggregation', '`sum( )` with `group by`'], ['Calculated column', 'An expression with `as`'], ['Restricted column', '`sum( case when ... then ... end )`'], ['Union, intersect, minus', '`union all`, `intersect`, `except`'], ['Rank', 'Not in the view. Use `ORDER BY` with `UP TO n ROWS` when you read it.'], ['Input parameter', '`with parameters`'], ['Semantics node', 'Annotations, such as `@Semantics` and `@EndUserText.label`']], 'Node and CDS')
    ],
    exercise: { task: 'In the builder, find the settings that show one row with a null customer name. Then explain why this row disappears with the other join type.', hint: 'Look at order 001999 in the join node.' },
    related: ['calc/sets', 'Joins in CDS|learn/advanced/joins', 'day4/joins'], sources: ['cvGuide']
  };

  const sets = {
    id: 'sets', title: 'Working with data sets: union, intersect, minus', short: 'Union, intersect, minus', level: 'Intermediate', flags: ['SAP HANA only'],
    lead: 'A join puts columns next to each other. These nodes work with whole rows from two lists that look the same.',
    goals: ['Combine two lists with a union node', 'Find rows that are in both lists', 'Find rows that are only in the first list', 'Use a constant column in a union'],
    kw: 'data set union node intersect minus except constant column mapping calculation view set operation day 3',
    blocks: [
      no,
      B.h('Try the three nodes'),
      B.p('You have two lists of products: products sold in 2025 and products sold in 2026.'),
      B.viz('dayCvSets', {}, 'Two lists, three answers', 'Choose a node and watch which rows come out.'),
      B.h('What you need to know'),
      B.table(['', 'Union', 'Intersect', 'Minus'], [['Question', 'What is in either list?', 'What is in both lists?', 'What is only in the first list?'], ['Number of inputs', 'Two or more', 'Exactly two', 'Exactly two'], ['Same columns needed?', 'You map them. A missing column can be filled with a constant.', 'Yes, same number and matching types', 'Yes, same number and matching types'], ['Does the order matter?', 'No', 'No', 'Yes'], ['In CDS', '`union all`', '`intersect`', '`except`']], 'Three nodes side by side'),
      B.note('tip', 'The constant column', 'After a union you no longer see where a row came from. So give each source a constant, for example 2025 and 2026 in a column YEAR. A query that asks only for 2026 then does not even read the other source.'),
      B.h('Union or join?'),
      B.list(['**Union** makes the list **longer**. The sources have the same kind of rows, for example online sales and shop sales.', '**Join** makes the rows **wider**. The sources describe different things, for example orders and customers.', 'To compare plan and actual numbers, a union with an aggregation above is often faster than a join.']),
      B.h('The same in CDS'),
      B.code('cv-union'),
      B.p('More about this: [union in CDS](#/learn/advanced/union).')
    ],
    exercise: { task: 'A college has a list of students who registered and a list of students who took the exam. Which node shows the students who registered but did not come? Which list must be first?', hint: 'The order of the two sources changes the answer.' },
    related: ['advanced/union', 'calc/columns'], sources: ['cvGuide', 'cvSet']
  };

  const columns = {
    id: 'columns', title: 'Calculated columns, restricted columns and filters', short: 'Calculated, restricted, filters', level: 'Intermediate', flags: ['SAP HANA only'],
    lead: 'A filter removes rows for everybody. A restricted column hides rows from one number only. Mixing them up is a classic mistake.',
    goals: ['Create a calculated column', 'Explain when to use a restricted column', 'Place a filter in the right node', 'Tell filter, variable and input parameter apart'],
    kw: 'calculated column restricted column filter expression filtering data measure case when variable input parameter having calculation view day 3',
    blocks: [
      no,
      B.h('See the difference'),
      B.viz('dayCvColumns', {}, 'Filter or restricted column?', 'Choose a year, then switch between the two ways. Watch the column REVENUE.'),
      B.h('Calculated column'),
      B.p('A new column with a formula. SAP HANA calculates it while it reads, nothing is stored. You can create it in any node.'),
      B.table(['Example', 'Formula', 'Kind'], [['Order amount', '`"QUANTITY" * "PRICE"`', 'Measure'], ['Full name', '`"FIRST_NAME" || \' \' || "LAST_NAME"`', 'Attribute'], ['Price per piece', '`"REVENUE" / "QTY"`, after the totals', 'Measure']], 'Examples in SQL'),
      B.note('warn', 'First the totals, then the division', 'An average price is total revenue divided by total quantity. If you divide in each row and then add up, the number is wrong. Put the formula in the aggregation node or above it.'),
      B.h('Restricted column'),
      B.p('A measure that counts only some rows, for example the revenue of 2026. You choose the measure and the values of an attribute. All other measures in the view stay complete, so you can compare both numbers side by side.'),
      B.list(['You can create it only in an **aggregation** or **star join** node.', 'It uses the aggregation of its base column, for example sum.']),
      B.h('Filtering data'),
      B.table(['Way', 'Who decides the value?', 'Where', 'Effect'], [
        ['Filter in a projection', 'The developer, fixed', 'Before the totals', 'Removes rows, like `WHERE`'],
        ['Filter in an aggregation', 'The developer, fixed', 'On the output of the node', 'Removes groups, like `HAVING`'],
        ['Restricted column', 'The developer, fixed', 'Inside one measure', 'Removes nothing. Only this measure is smaller.'],
        ['Variable', 'The user, at runtime', 'On an attribute of the finished view', 'Filters the result'],
        ['Input parameter', 'The user, at runtime', 'Wherever you use it in a formula or a filter', 'Changes the calculation itself']], 'Five ways to limit data'),
      B.p('Variables and input parameters have their own page: [variables and input parameters](#/learn/day4/theory?s=variables-and-input-parameters).'),
      B.h('The same in CDS'),
      B.code('cv-restricted')
    ],
    exercise: { task: 'A manager wants one row for each region with the revenue of 2025, the revenue of 2026, and the growth in percent. Which columns are restricted and which one is calculated?', hint: 'Two of the three numbers need only the rows of one year.' },
    related: ['advanced/calculated', 'advanced/case', 'day4/theory'], sources: ['cvGuide', 'd5cdscase']
  };

  const check = {
    id: 'check', title: 'Knowledge check: calculation views', short: '10 MCQs', level: 'Fundamental',
    lead: 'Ten short questions. After the last one you repeat only the questions that went wrong.',
    goals: ['Check what you remember', 'Correct your wrong answers'], kw: 'mcq quiz test calculation view questions',
    blocks: [B.viz('day4Quiz', { set: 'cvQuiz', done: 'calc/check' }, 'Ten questions'),
      B.note('info', 'Where is the rest?', 'Aggregation, star join, rank, variables, hierarchies, currency conversion and time-based dimensions are in the [theory lesson of Day 4](#/learn/day4/theory).')],
    related: ['calc/intro', 'day4/theory', 'quiz|quiz'], sources: ['cvGuide']
  };

  AV.registerCode('cv-union', { title: 'Two lists below each other', lang: 'cds', object: 'ZD6_I_SOLD_00', topic: 'calc/sets', level: 'Intermediate', run: 'Activate with Ctrl+F3, then press F8 for the data preview.',
    intro: 'Customers who ordered, and customers in the customer table, each with a text that says where the row comes from.',
    segs: [
      ["@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: 'Union with a constant column'", 'The usual annotations.'],
      ['@Metadata.ignorePropagatedAnnotations: true', 'Required as soon as a view entity uses `union`, `intersect` or `except`.'],
      ['define view entity ZD6_I_SOLD_00\n  as select from zd3_cust_00\n{', 'The first source.'],
      ["  key customer_id as CustomerId,\n  key 'MASTER'    as Source", 'The second column is the **constant**. It names the source of the row.'],
      ['}\nunion all\n  select distinct from zd3_order_00\n{', '`union all` keeps every row. Write `except` or `intersect` here for the other two nodes.'],
      ["  key customer_id as CustomerId,\n  key 'ORDERS'    as Source", 'Same number of columns, same names, matching types. Both texts have six characters.'], ['}', '']],
    out: { head: ['CustomerId', 'Source'], rows: [...AV.shop.customers.map(c => [c.id, 'MASTER']), ...AV.shop.customers.map(c => [c.id, 'ORDERS'])] } });
  const ct = s => AV.shop.customers.map(c => { const o = AV.shop.orders.filter(x => x.cust === c.id && x.status !== 'C'); const q = f => o.filter(f).reduce((n, x) => n + x.qty * x.price, 0); return [c.id, AV.shop.money(q(() => true)), o.some(x => x.status === 'N') ? AV.shop.money(q(x => x.status === 'N')) : null]; });
  AV.registerCode('cv-restricted', { title: 'A restricted measure in CDS', lang: 'cds', object: 'ZD6_I_NEWSALES_00', topic: 'calc/columns', level: 'Intermediate', run: 'Activate with Ctrl+F3, then press F8 for the data preview.',
    intro: 'One row for each customer: the total of all orders, and the total of the new orders only.',
    segs: [
      ["@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: 'Total and total of new orders'", 'The usual annotations.'],
      ['define view entity ZD6_I_NEWSALES_00\n  as select from zd3_order_00\n{\n  key customer_id as CustomerId,', 'One row for each customer.'],
      ['  sum( quantity * price ) as Total,', 'The complete measure.'],
      ["  sum( case when order_status = 'N'\n            then quantity * price\n       end ) as TotalNew", 'The **restricted** measure. Orders with another status give null, and `sum` skips null values.'],
      ["}\nwhere order_status <> 'C'\ngroup by customer_id", 'The **filter**. It works for both measures: cancelled orders are gone everywhere.']],
    out: { head: ['CustomerId', 'Total', 'TotalNew'], rows: ct(), num: [1, 2] } });

  AV.registerCode('cds-sqlview', { title: 'A SQL view in the database', lang: 'sql', object: 'SQL console of SAP HANA', topic: 'cds/sql-view', level: 'Intermediate', run: 'Runs only in a SQL console of SAP HANA with a database user. Read it and compare it with your CDS view.',
    intro: 'The customer list as a plain SQL view. Compare it with `ZD3_I_CUSTOMER_00`.',
    segs: [['CREATE VIEW customer_list AS', 'Creates the view at once. There is no activation and no data definition.'], ['  SELECT customer_id,\n         customer_name,\n         city\n    FROM zd3_cust_00', 'Columns and source, as in the CDS view. The column names stay technical.'], ["   WHERE client = '100';", 'You must filter the client yourself. In a CDS view entity ABAP does this.']] });

  AV.registerModule({ id: 'calc', title: 'Calculation Views', summary: 'Build a view from nodes in SAP HANA, and compare each step with CDS.', topics: [intro, nodes, sets, columns, check] });

  /* Ten original questions on easy level. */
  AV.cvQuiz = [
    { area: 'View types', link: 'calc/intro?s=the-view-types', q: 'You want a report with totals of sales. Which data category do you choose?', o: ['Dimension', 'Cube', 'SQL Access Only', 'Row store'], a: 1, why: ['A dimension has attributes only. It cannot show totals.', 'A cube has measures, and reporting tools can read it.', 'Reporting tools do not see a view of this category.', 'The row store is a way to store tables, not a type of view.'] },
    { area: 'View types', link: 'calc/intro?s=the-view-types', q: 'What does a view of the category Dimension contain?', o: ['Only measures', 'Only attributes', 'Stored copies of tables', 'ABAP methods'], a: 1, why: ['It is the other way round.', 'It describes master data such as customers, without numbers to add up.', 'No calculation view stores data.', 'ABAP methods are in ABAP classes.'] },
    { area: 'Design features', link: 'calc/intro?s=common-design-features', q: 'Which node is always at the top of a calculation view?', o: ['Semantics', 'Union', 'Minus', 'Rank'], a: 0, why: ['Here you set attributes, measures, labels and units.', 'You add a union only if you need it.', 'You add a minus node only if you need it.', 'You add a rank node only if you need it.'] },
    { area: 'Design features', link: 'calc/intro?s=two-kinds-of-columns', q: 'Which column is a measure?', o: ['City', 'Customer name', 'Amount', 'Order date'], a: 2, why: ['A city describes something. It is an attribute.', 'A name is an attribute.', 'You can add up amounts, so it is a measure.', 'You group or filter by a date. It is an attribute.'] },
    { area: 'Projection', link: 'calc/nodes?s=projection-node', q: 'What is the job of a projection node?', o: ['It joins two tables', 'It chooses columns and can filter rows of one source', 'It writes rows into a table', 'It ranks rows'], a: 1, why: ['That is the join node.', 'One input, fewer columns, and a filter if you want.', 'Views only read.', 'That is the rank node.'] },
    { area: 'Join', link: 'calc/nodes?s=join-node', q: 'Every order must stay in the result, also if the customer is missing. Orders are on the left. Which join type?', o: ['Inner', 'Left outer', 'Referential', 'Text'], a: 1, why: ['An inner join drops the order without a customer.', 'All rows of the left side stay. The missing name is null.', 'It works like an inner join and expects complete data.', 'A text join is for texts in different languages.'] },
    { area: 'Data sets', link: 'calc/sets', q: 'Which node shows products that were sold in 2025 but not in 2026?', o: ['Union', 'Intersect', 'Minus', 'Aggregation'], a: 2, why: ['A union shows the products of both years.', 'Intersect shows products that are in both years.', 'Put 2025 first and 2026 second.', 'An aggregation calculates totals.'] },
    { area: 'Data sets', link: 'calc/sets?s=what-you-need-to-know', q: 'Why do you add a constant column in a union node?', o: ['To show which source a row came from', 'To delete duplicates', 'To join both sources', 'To translate texts'], a: 0, why: ['For example YEAR = 2025 for the first source and 2026 for the second.', 'A constant does not delete anything.', 'A union has no join condition.', 'For this there is the text join.'] },
    { area: 'Columns', link: 'calc/columns?s=restricted-column', q: 'You want total revenue and revenue of 2026 in the same row. What do you use for the second number?', o: ['A filter in the projection', 'A restricted column', 'A minus node', 'A hidden column'], a: 1, why: ['The filter would remove the other years from the total too.', 'It limits only this one measure. The total stays complete.', 'Minus compares two lists.', 'Hiding a column changes no numbers.'] },
    { area: 'Columns', link: 'calc/columns?s=calculated-column', q: 'Amount is quantity times price. What kind of column is it?', o: ['Restricted column', 'Calculated column', 'Client column', 'Constant column'], a: 1, why: ['A restricted column limits the rows of a measure.', 'A formula on other columns, calculated at runtime.', 'The client column separates the data of the clients.', 'A constant has the same value in every row.'] }
  ];
})();
