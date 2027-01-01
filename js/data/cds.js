/* Module 6: CDS fundamentals. The order view is built in five steps, which the Book Shop lab uses again. */
(() => {
  const B = AV.B, S = AV.shop, m = S.money, BL = ['', ''];
  const cds = (id, def) => AV.registerCode(id, Object.assign({ lang: 'cds', run: 'Activate with **Ctrl+F3**, then press **F8** for the data preview.' }, def));
  const LBL = txt => [`@EndUserText.label: '${txt}'`, 'A short description of the view.'], AUTH = ['@AccessControl.authorizationCheck: #NOT_REQUIRED', 'No access rule is needed for this view. Fine for practice data. See [the other values](#/annotations/accesscontrol-authorizationcheck).'];

  cds('cds-cust', { title: 'Customer view', object: 'ZD3_I_CUSTOMER_00', topic: 'cds/first-view', level: 'Fundamental', segs: [
    AUTH, LBL('Book Shop Customer View'), BL,
    ['define view entity ZD3_I_CUSTOMER_00', 'Creates a CDS view entity with this name. `I` stands for interface view, a common naming rule for reusable views.'],
    ['  as select from zd3_cust_00', 'The data source. The view stores nothing. It reads this table whenever somebody uses the view.'],
    ['{', 'Starts the element list, also called projection list: the columns of the view.'],
    ['  key customer_id   as CustomerId,', '`key` marks the element that identifies a row. `customer_id` is the table field, `CustomerId` is its new name (alias).'],
    ['      customer_name as CustomerName,', 'A normal element with an alias that is easier to read.'], ['      city          as City', 'The last element. No comma after it.'], ['}', 'Ends the element list. The client field is not listed: CDS handles the client for you.']],
    out: { head: ['CustomerId', 'CustomerName', 'City'], rows: S.customers.map(c => [c.id, c.name, c.city]) } });
  AV.registerMain('cds-read', 'ZCL_D3_READVIEW_00', { title: 'Read a CDS view in ABAP', topic: 'cds/first-view', level: 'Fundamental', db: true, needsCds: 'table', segs: [
    ['    SELECT CustomerId, CustomerName, City\n      FROM ZD3_I_CUSTOMER_00\n      WHERE City <> \'Mumbai\'\n      ORDER BY CustomerName\n      INTO TABLE @DATA(customers).', 'A view is read exactly like a table. The names are the aliases of the view. `ORDER BY` belongs here, in the reading program.'],
    ['    LOOP AT customers INTO DATA(customer).\n      out->write( |{ customer-CustomerId } { customer-CustomerName }, { customer-City }| ).\n    ENDLOOP.', 'Work with the rows as usual.']], out: '0001 Asha, Vadodara\n0002 Ravi, Chennai' });

  /* the order view, step by step */
  const H = ['OrderId', 'CustomerId'], all = S.orders, act = S.active(), nm = o => S.customer(o.cust).name, st = o => S.statusText[o.status];
  const HEAD = [AUTH, LBL('Book Shop orders'), BL, ['define view entity ZD3_I_ORDER_00', 'The order view.'], ['  as select from zd3_order_00 as Ord', 'Reads the order table. `Ord` is a short name for it, used in front of the fields. `Order` itself is not a good alias, because it is a reserved word in SQL.']];
  const ASSOC = ['  association [0..1] to ZD3_I_CUSTOMER_00 as _Customer\n    on $projection.CustomerId = _Customer.CustomerId', 'A relationship to the customer view. An order has at most one customer: `[0..1]`. `$projection.CustomerId` is the element of this view. The name starts with an underscore by convention.'];
  const F = [['{\n  key Ord.order_id    as OrderId,', 'The order number identifies a row.'], ['      Ord.customer_id as CustomerId,', 'Needed for the association, and useful for filters.']];
  const NAME = ['      _Customer.CustomerName,', 'A **path expression**: follow the association and take the name from there. The element is called `CustomerName`.'];
  const REST = [['      Ord.book_title  as BookTitle,', 'Title of the book.'], ['      Ord.quantity    as Quantity,', 'Number of copies.']], PRICE = c => ['      Ord.price       as Price' + c, 'Price of one copy.'];
  const AMT = c => ['      Ord.quantity * Ord.price as Amount' + c, 'A **calculated element**. The database multiplies the two fields for each row.'];
  const CASE = c => [`      case Ord.order_status\n        when 'N' then 'New'\n        when 'S' then 'Shipped'\n        when 'C' then 'Cancelled'\n        else 'Unknown'\n      end             as StatusText${c}`, 'Turns the letter into a word that users understand. `else` covers every other value.'];
  const EXP = ['      _Customer', '**Exposes** the association, so that users of this view can follow it too.'], END = ['}', 'Ends the element list.'];
  const T = 'cds/order-view', o1 = o => [o.id, o.cust, o.title, String(o.qty), m(o.price)];
  cds('ord-1', { title: 'Order view, step 1: the fields', object: 'ZD3_I_ORDER_00', topic: T, level: 'Fundamental', segs: [...HEAD, ...F, ...REST, PRICE(','), ['      Ord.order_status as OrderStatus', 'One letter: N, S or C.'], END],
    out: { head: [...H, 'BookTitle', 'Quantity', 'Price', 'OrderStatus'], rows: all.map(o => [...o1(o), o.status]), num: [3, 4] } });
  cds('ord-2', { title: 'Order view, step 2: the association', object: 'ZD3_I_ORDER_00', topic: 'associations/basics', level: 'Intermediate', segs: [...HEAD, ASSOC, ...F, NAME, ...REST, PRICE(','), ['      Ord.order_status as OrderStatus,', 'One letter: N, S or C.'], EXP, END],
    out: { head: [...H, 'CustomerName', 'BookTitle', 'Quantity', 'Price', 'OrderStatus'], rows: all.map(o => [o.id, o.cust, nm(o), o.title, String(o.qty), m(o.price), o.status]), num: [4, 5] } });
  cds('ord-3', { title: 'Order view, step 3: the amount', object: 'ZD3_I_ORDER_00', topic: 'advanced/calculated', level: 'Fundamental', segs: [...HEAD, ASSOC, ...F, NAME, ...REST, PRICE(','), AMT(','), ['      Ord.order_status as OrderStatus,', 'One letter: N, S or C.'], EXP, END],
    out: { head: [...H, 'CustomerName', 'BookTitle', 'Quantity', 'Price', 'Amount', 'OrderStatus'], rows: all.map(o => [o.id, o.cust, nm(o), o.title, String(o.qty), m(o.price), m(S.amount(o)), o.status]), num: [4, 5, 6] } });
  const full = rows => ({ head: [...H, 'CustomerName', 'BookTitle', 'Quantity', 'Price', 'Amount', 'StatusText'], rows: rows.map(o => [o.id, o.cust, nm(o), o.title, String(o.qty), m(o.price), m(S.amount(o)), st(o)]), num: [4, 5, 6] });
  cds('ord-4', { title: 'Order view, step 4: the status text', object: 'ZD3_I_ORDER_00', topic: 'advanced/case', level: 'Intermediate', segs: [...HEAD, ASSOC, ...F, NAME, ...REST, PRICE(','), AMT(','), CASE(','), EXP, END], out: full(all) });
  cds('ord-5', { title: 'Order view, final version', object: 'ZD3_I_ORDER_00', topic: T, level: 'Intermediate', segs: [HEAD[0], HEAD[1], ['@Metadata.allowExtensions: true', 'Allows a [metadata extension](#/learn/extensions/metadata) for this view later.'], ...HEAD.slice(2), ASSOC, ...F, NAME, ...REST, PRICE(','), AMT(','), CASE(','), EXP, END,
    ["where Ord.order_status <> 'C'", 'Leaves out cancelled orders. The database sends five rows instead of six.']], out: full(act) });

  cds('cds-distinct', { title: 'SELECT DISTINCT', object: 'ZD3_I_ORDERCUST_00', topic: 'cds/clauses', level: 'Intermediate', segs: [AUTH, LBL('Customers with orders'), BL, ['define view entity ZD3_I_ORDERCUST_00', 'A view that lists each customer with orders once.'],
    ['  as select distinct from zd3_order_00', '`distinct` removes rows that are equal in **all** elements of the list.'], ['{\n  key customer_id as CustomerId\n}', 'Only one element. With `order_id` in the list, no two rows would be equal and nothing would be removed.']],
    out: { head: ['CustomerId'], rows: [...new Set(all.map(o => o.cust))].sort().map(x => [x]) } });

  AV.registerModule({
    id: 'cds', title: 'CDS Fundamentals', summary: 'Describe data once in a view entity and use it everywhere.',
    topics: [
      { id: 'what', title: 'What is CDS, and why?', short: 'What and why', level: 'Fundamental', lead: 'CDS stands for Core Data Services. A CDS view is a named query that lives in the ABAP Dictionary and runs in SAP HANA.',
        goals: ['explain what a CDS view is', 'name four reasons to use CDS', 'describe the way from table to consumer'], kw: 'core data services pipeline code pushdown reuse data model',
        blocks: [
          B.viz('cdsPipeline', {}, 'Database table, CDS view entity, consumer', 'Select a field to follow it from the table to the program.'),
          B.h('Why CDS?'), B.list(['**Clear names.** `CustomerName` is easier to understand than a short technical field name.', '**One place for the logic.** Amounts, status texts and relationships are defined once. Every report and app uses the same rule.', '**Work is done in the database.** SAP HANA calculates and filters, and only the result travels to the program. This is called code pushdown.', '**More than SQL.** Annotations add labels, access rules and UI settings.', '**It is the base** for Fiori apps, analytics and RAP in S/4HANA.']),
          B.viz('pushdown', {}, 'Where is the work done?', 'The task: total sales for each customer. Change the number of orders.'),
          B.note('info', 'A view stores no rows', 'If a row in the table changes, the next read of the view shows the new value. There is nothing to refresh.')],
        related: ['cds/first-view', 'cds/vs', 'advanced/performance'], sources: ['ve', 'defve'] },
      { id: 'first-view', title: 'Your first view, line by line', short: 'First view', level: 'Fundamental', lead: 'Nine lines describe the customer list for every later lesson.',
        goals: ['explain every line of a simple view', 'create the view in Eclipse', 'read it in ABAP'], kw: 'ZD3_I_CUSTOMER_00 define view entity as select from data definition projection list alias key',
        blocks: [B.code('cds-cust'), B.h('Create it in Eclipse'), B.steps(['Right-click the package and choose **New, Other ABAP Repository Object, Core Data Services, Data Definition**.', 'Name: `ZD3_I_CUSTOMER_00`. Description: Book Shop Customer View. Referenced object: `ZD3_CUST_00`.', 'Choose the template **Define View Entity** and finish.', 'Compare the code with the example above. Press **Ctrl+F3** to activate.', 'Press **F8** to see three customers.']),
          B.p('The object you create is a **data definition**. It contains the source text of exactly one CDS entity.'),
          B.h('Use it in ABAP'), B.code('cds-read')],
        exercise: { task: 'Change the alias `City` to `HomeTown`, activate, and look at the preview. What has to change in the reading class?', hint: 'Every program that uses the old name `City` gets a syntax error. That is why names should be chosen carefully. Change it back afterwards.' }, related: ['cds/clauses', 'classes/fill'], sources: ['defve', 'cdsselect'] },
      { id: 'vs', title: 'CDS view, table, SELECT, old CDS view', short: 'Types, tables and views compared', level: 'Fundamental', lead: 'Three comparisons that come up in every course and every interview.',
        goals: ['tell a view from a table', 'say when a SELECT in ABAP is enough', 'explain why view entities replaced CDS DDIC-based views'], kw: 'comparison CDS view entity DDIC-based view define view sqlViewName traditional table ABAP SELECT',
        blocks: [
          B.h('CDS view or database table'), B.table(['', 'Database table', 'CDS view entity'], [['Stores rows', 'Yes', 'No, it reads them from its source'], ['Writing', '`INSERT`, `UPDATE`, `MODIFY`, `DELETE`', 'Not possible'], ['Can contain', 'Fields and keys', 'Calculations, joins, associations, filters, annotations'], ['Defined with', '`define table`', '`define view entity`']]),
          B.h('CDS view or SELECT in ABAP'), B.table(['', 'SELECT in a class', 'CDS view'], [['Used by', 'This one program', 'Every program, app and report'], ['Runs in', 'SAP HANA', 'SAP HANA'], ['Labels, access rules, UI settings', 'No', 'Yes'], ['Sorted result', '`ORDER BY`', 'Not in the view. Sort when you read it'], ['Good for', 'A single, special question', 'Data that is used more than once']]),
          B.h('CDS view or CDS view entity'), B.table(['', 'CDS DDIC-based view (old)', 'CDS view entity (new)'], [['Syntax', '`define view`', '`define view entity`'], ['Extra object in the Dictionary', 'Yes, a SQL view with its own name (`@AbapCatalog.sqlViewName`)', 'No'], ['Checks', 'Less strict', 'Stricter, for example for amounts and quantities'], ['Status', 'Still works, but outdated', 'Recommended since release 7.55']]),
          B.note('rule', 'For new objects', 'Always write `define view entity`. You will still read `define view` in older systems and books.')],
        related: ['cds/what', 'itabs/vs-db'], sources: ['ve', 'defve', 'clauses'] },
      { id: 'sql-view', title: 'CDS entities and SQL views', short: 'CDS entity or SQL view', level: 'Intermediate', lead: 'A CDS entity is known to ABAP. A SQL view is known only to the database. This one difference explains most of the others.',
        goals: ['say what a CDS entity is', 'name the kinds of CDS entities', 'compare a CDS view entity with a SQL view', 'explain why the old CDS view had two names'], kw: 'CDS entity SQL view CREATE VIEW DDIC-based view sqlViewName table function hierarchy custom abstract projection annotations association client comparison day 3',
        blocks: [
          B.viz('dayEntity', {}, 'Who knows the view?', 'Choose a kind of view. You see where it lives and who can use it.'),
          B.h('What is a CDS entity?'), B.p('A CDS entity is an object that you describe in a data definition and activate in the ABAP system. ABAP then knows its name, its elements, their types and all annotations. So you can write `TYPE zd3_i_order_00` in a class, just as with a table.'),
          B.table(['Kind of CDS entity', 'Starts with', 'Used for'], [['View entity', '`define view entity`', 'Almost everything. The normal case.'], ['Projection view', '`define view entity ... as projection on`', 'The part of a view that one app needs'], ['Table function', '`define table function`', 'Rows from SQLScript, see [table functions](#/learn/day5/tablefunction)'], ['Hierarchy', '`define hierarchy`', 'Trees, see [hierarchies](#/learn/day4/theory?s=hierarchies)'], ['Abstract entity', '`define abstract entity`', 'Only a structure, for example for parameters of an action'], ['Custom entity', '`define custom entity`', 'Rows come from an ABAP class']], 'Kinds of CDS entities'),
          B.h('What is a SQL view?'), B.p('A SQL view is created in the database with `CREATE VIEW`. It has a name, columns and a `SELECT`. It has no labels, no associations and no access rules of ABAP, and ABAP does not handle its client field.'),
          B.code('cds-sqlview'),
          B.h('Side by side'),
          B.table(['', 'SQL view in the database', 'CDS view entity'], [['Created with', '`CREATE VIEW` in a SQL console', '`define view entity` in ADT'], ['Lives in', 'The database only', 'ABAP system. Activation creates the SQL view in the database for you.'], ['Annotations and labels', 'No', 'Yes'], ['Associations', 'No, only joins', 'Yes'], ['Client', 'You filter it yourself', 'ABAP does it'], ['Access control', 'Database privileges', 'CDS access control'], ['Transport', 'Not with ABAP', 'ABAP transport'], ['Used in ABAP SQL', 'Not directly', 'Yes, like a table'], ['Sorting', 'Sort when you read it', 'Sort when you read it']], 'SQL view and CDS view entity'),
          B.h('Why did the old CDS view have two names?'), B.p('The old statement `define view` needs the annotation `@AbapCatalog.sqlViewName`. Activation then creates two objects: the CDS entity, and a view in the ABAP Dictionary with the second name, which has at most 16 characters. The view entity needs only one name. This is why SAP recommends it since release 7.55.'),
          B.note('warn', 'Do not read the second name', 'In old programs you may see a `SELECT` on the SQL view name. Use the name of the CDS entity instead. Only then access control and all other CDS features work.')],
        exercise: { task: 'Look at any old view in your system that starts with `define view`. Write down its two names. Which of the two do you use in a `SELECT`?', hint: 'One name stands in the annotation, the other one behind `define view`.' },
        related: ['cds/vs', 'day5/tablefunction', 'calc/intro'], sources: ['ve', 'defve'] },
      { id: 'clauses', title: 'SELECT list, keys, aliases, WHERE, DISTINCT', short: 'Clauses', level: 'Fundamental', lead: 'Build a view with the switches below and watch the code and the result change together.',
        goals: ['choose elements and give them names', 'filter rows', 'know what is not possible in a view entity'], kw: 'projection list alias key WHERE ORDER BY DISTINCT expression SELECT * literal',
        blocks: [
          B.viz('viewBuilder', {}, 'View builder', 'Switch elements and conditions on or off.'),
          B.table(['Part', 'Task', 'Rule'], [['`as select from`', 'Data source', 'A table or another CDS entity'], ['`{ ... }`', 'Element list', 'Elements are separated by commas. `*` is not possible, every element is named'], ['`key`', 'Marks the identifying elements', 'Key elements come first'], ['`as`', 'Gives an element a new name', 'Needed for every expression, because a calculation has no name of its own'], ['`where`', 'Filters rows', 'Written after the closing brace'], ['`distinct`', 'Removes equal rows', 'Written after `select`'], ['`group by`, `having`', 'Groups for totals', 'See [aggregation](#/learn/advanced/aggregation)']]),
          B.note('warn', 'ORDER BY is not possible in a CDS view entity', 'SAP leaves it out on purpose. When views are built on views, the order of an inner view would not be reliable. Sort in the program that reads the view: `SELECT ... FROM ZD3_I_ORDER_00 ORDER BY OrderId INTO TABLE ...`. In a Fiori list, the user or a UI annotation decides.'),
          B.h('Expressions'), B.p('An element can also be calculated: `quantity * price as Amount`, a fixed value `\'INR\' as Currency`, a function such as `concat( customer_name, city ) as NameCity`, or a `case`. The module [Advanced CDS](#/learn/advanced/calculated) shows them one by one.'),
          B.h('DISTINCT'), B.code('cds-distinct')],
        exercise: { task: 'Write a view `ZD3_I_CITY_00` that lists every city of the customer table once.', hint: 'Use `select distinct` and only the element `city`.' }, related: ['cds/order-view', 'advanced/filters'], sources: ['cdsselect', 'clauses', 'where'] },
      { id: 'order-view', title: 'The order view', short: 'Order view', level: 'Fundamental', lead: 'The most important view of the Book Shop. You start with the fields and add one feature in each of the next lessons.',
        goals: ['write the order view', 'use a table alias', 'see where the view is going'], kw: 'ZD3_I_ORDER_00 final version',
        blocks: [B.h('Step 1: the fields'), B.code('ord-1'),
          B.h('The next steps'), B.table(['Step', 'What is added', 'Lesson'], [['2', 'Customer name from the customer view', '[Associations](#/learn/associations/basics)'], ['3', 'Amount = quantity * price', '[Calculated fields](#/learn/advanced/calculated)'], ['4', 'New, Shipped, Cancelled instead of N, S, C', '[CASE](#/learn/advanced/case)'], ['5', 'Without cancelled orders', '[Filters](#/learn/advanced/filters)']]),
          B.fold('Show the final version', [B.code('ord-5')])],
        related: ['associations/basics', 'Practical Lab|lab'], sources: ['defve', 'cdsselect'] }
    ]
  });
})();
