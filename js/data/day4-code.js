/* Day 4: code examples. Every expected output is computed from AV.shop or AV.d4. */
(() => {
  const S = AV.shop, D4 = AV.d4, C = AV.registerCode, m = S.money, { pad, rpad } = D4;
  const sales = D4.sales(), cube = D4.cube();
  const byAmount = [...cube].sort((a, b) => b.amount - a.amount);
  const RUN = 'Activate with Ctrl+F3, then run with F9 (Run As, ABAP Application (Console)).';
  const F8 = 'Activate with Ctrl+F3, then press F8 for the data preview.';
  /* class frame: definition and method opening are the same everywhere */
  const cls = (name, what) => [
    [`CLASS ${name} DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.\nENDCLASS.`, `The definition of the class. The interface \`if_oo_adt_classrun\` lets ADT run it with F9. ${what}`],
    ['', ''],
    [`CLASS ${name} IMPLEMENTATION.\n  METHOD if_oo_adt_classrun~main.`, 'ADT calls the method `main`. The parameter `out` writes to the ABAP Console.']
  ];
  const END = ['  ENDMETHOD.\nENDCLASS.', 'End of the method and of the class.'];

  /* ---------- 1. joins ---------- */
  const chennai = S.customers.filter(c => c.city === 'Chennai');
  C('d4-select', { title: 'SELECT, WHERE and SELECT SINGLE', lang: 'abap', object: 'zcl_d4_select_00', topic: 'day4/joins', level: 'Fundamental', run: RUN,
    intro: 'One class with the three basic reads. Select a line to see what it does.',
    segs: [...cls('zcl_d4_select_00', 'It only reads, it changes nothing.'),
      ['    " 1. All rows, sorted', 'A comment. ABAP ignores the text after the double quote.'],
      ['    SELECT FROM zd3_cust_00', '`FROM` names the data source: the customer table.'],
      ['      FIELDS customer_id, customer_name, city', '`FIELDS` lists the columns. Name the columns you need instead of reading all with `*`.'],
      ['      ORDER BY customer_id', 'Without `ORDER BY` the order of the rows is not defined.'],
      ['      INTO TABLE @DATA(customers).', '`INTO TABLE` puts all rows into an internal table. `@DATA(...)` declares it here. The `@` marks an ABAP variable inside the SQL statement.'],
      ['    out->write( |All customers: { sy-dbcnt }| ).', '`sy-dbcnt` holds the number of rows that were read.'],
      ['', ''],
      ['    " 2. Only the rows that meet a condition', 'The second read filters on the database.'],
      ['    DATA(city) = CONV zd3_cust_00-city( \'Chennai\' ).', 'The value to search for, with the same type as the table field.'],
      ['    SELECT FROM zd3_cust_00\n      FIELDS customer_id, customer_name\n      WHERE city = @city', '`WHERE` keeps only the rows for which the condition is true. The database filters, so fewer rows travel to the program.'],
      ['      ORDER BY customer_id\n      INTO TABLE @DATA(in_city).', 'Sort and store the result.'],
      ['    LOOP AT in_city INTO DATA(row).\n      out->write( |In { city }: { row-customer_id } { row-customer_name }| ).\n    ENDLOOP.', 'Print one line per row.'],
      ['', ''],
      ['    " 3. Exactly one row', 'The third read uses the full key.'],
      ['    SELECT SINGLE FROM zd3_cust_00\n      FIELDS customer_name, city\n      WHERE customer_id = \'0003\'\n      INTO @DATA(one).', '`SELECT SINGLE` returns one row into a structure, not into a table. Give the complete key, so that only one row can match.'],
      ['    IF sy-subrc = 0.\n      out->write( |Customer 0003: { one-customer_name }, { one-city }| ).\n    ELSE.\n      out->write( \'Customer 0003 not found\' ).\n    ENDIF.', '`sy-subrc` is 0 when a row was found and 4 when no row was found. Always check it.'],
      END],
    out: [`All customers: ${S.customers.length}`, ...chennai.map(c => `In Chennai: ${c.id} ${c.name}`), `Customer 0003: ${S.customer('0003').name}, ${S.customer('0003').city}`].join('\n') });

  const all = [...S.orders, D4.demoOrder], line = o => { const c = S.customer(o.cust); return `${o.id}  ${pad(c ? c.name : '(initial)', 10)} ${o.title}`; };
  C('d4-joins', { title: 'Orders with customer names, both join types', lang: 'abap', object: 'zcl_d4_joins_00', topic: 'day4/joins', level: 'Intermediate', run: RUN, hidden: true,
    intro: 'The class adds one order with an unknown customer, reads with both joins, and then takes the extra order back.',
    segs: [...cls('zcl_d4_joins_00', 'The practice solution.'),
      ['    INSERT zd3_order_00 FROM @( VALUE #(\n      order_id = \'001999\' customer_id = \'0099\' book_title = \'Git Handbook\'\n      quantity = 1 price = \'250.00\' order_date = \'20261230\' order_status = \'N\' ) ).', 'Customer 0099 does not exist. Without such a row both joins would return the same rows. The client field is filled by ABAP SQL.'],
      ['', ''],
      ['    SELECT FROM zd3_order_00 AS ord', 'The order table is on the left. `ord` is a short alias name.'],
      ['      INNER JOIN zd3_cust_00 AS cust\n        ON cust~customer_id = ord~customer_id', 'The inner join keeps an order only when the `ON` condition finds a customer. In ABAP SQL a tilde separates alias and column.'],
      ['      FIELDS ord~order_id, cust~customer_name, ord~book_title\n      ORDER BY ord~order_id\n      INTO TABLE @DATA(inner_rows).', 'Columns from both tables, sorted by order.'],
      ['', ''],
      ['    SELECT FROM zd3_order_00 AS ord\n      LEFT OUTER JOIN zd3_cust_00 AS cust\n        ON cust~customer_id = ord~customer_id', 'The same join condition, but now every order stays in the result.'],
      ['      FIELDS ord~order_id, cust~customer_name, ord~book_title\n      ORDER BY ord~order_id\n      INTO TABLE @DATA(left_rows).', 'Order 001999 has no customer. On the database the name is null.'],
      ['    ROLLBACK WORK.', 'Takes the extra order back. The table is as it was before the run.'],
      ['', ''],
      ['    out->write( |INNER JOIN: { lines( inner_rows ) } rows| ).\n    LOOP AT inner_rows INTO DATA(i).\n      out->write( |{ i-order_id }  { i-customer_name WIDTH = 10 } { i-book_title }| ).\n    ENDLOOP.', 'Print the result of the inner join.'],
      ['    out->write( |LEFT OUTER JOIN: { lines( left_rows ) } rows| ).\n    LOOP AT left_rows INTO DATA(l).', 'Now the result of the left outer join.'],
      ['      DATA(name) = COND string( WHEN l-customer_name IS INITIAL\n                                THEN `(initial)` ELSE l-customer_name ).', 'An ABAP field cannot hold null. The missing name arrives as the initial value, here spaces.'],
      ['      out->write( |{ l-order_id }  { name WIDTH = 10 } { l-book_title }| ).\n    ENDLOOP.', 'Print one line per order.'],
      END],
    out: [`INNER JOIN: ${all.filter(o => S.customer(o.cust)).length} rows`, ...all.filter(o => S.customer(o.cust)).map(line), `LEFT OUTER JOIN: ${all.length} rows`, ...all.map(line)].join('\n') });

  /* ---------- 2. analytical model ---------- */
  C('d4-dim', { title: 'Customer dimension', lang: 'cds', object: 'ZD4_I_CUSTDIM_00', topic: 'day4/analytical', level: 'Intermediate', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED', '**Authorization.** No access control is needed for this view. If one exists later, it is used.'],
      ['@EndUserText.label: \'Customer dimension (Day 4)\'', '**Text.** A readable, translatable name for the view.'],
      ['@Metadata.ignorePropagatedAnnotations: true', 'Annotations of the source are not taken over. This view shows only its own.'],
      ['@Analytics.dataCategory: #DIMENSION', '**Analytical semantics.** Tells the analytical engine that this view describes something: who, what, where or when.'],
      ['@ObjectModel.representativeKey: \'CustomerId\'', '**Semantics.** The key element that stands for one customer. Other views point to it with a foreign key association.'],
      ['define view entity ZD4_I_CUSTDIM_00\n  as select from zd3_cust_00 as Cust', 'A CDS view entity on the customer table.'],
      ['{', ''],
      ['      @ObjectModel.text.element: [\'CustomerName\']\n  key Cust.customer_id   as CustomerId,', 'The key. The annotation links the ID to the element that holds its text, so a tool can show the name next to the ID.'],
      ['      @Semantics.text: true\n      Cust.customer_name as CustomerName,', 'Marks this element as a text, not as a value to group by on its own.'],
      ['      Cust.city          as City', 'An attribute of the customer. Reports can group and filter by it.'],
      ['}', '']],
    out: { head: ['CustomerId', 'CustomerName', 'City'], rows: S.customers.map(c => [c.id, c.name, c.city]) } });

  C('d4-cube', { title: 'Order cube', lang: 'cds', object: 'ZD4_I_ORDERCUBE_00', topic: 'day4/analytical', level: 'Advanced', run: F8 + ' The preview shows single rows. The analytical engine or a GROUP BY does the adding.',
    segs: [
      ['@AccessControl.authorizationCheck: #CHECK', '**Authorization.** ABAP SQL applies the access control of this view. ADT warns as long as none exists.'],
      ['@EndUserText.label: \'Order cube (Day 4)\'\n@Metadata.ignorePropagatedAnnotations: true', 'The label of the view, and no annotations from below.'],
      ['@Analytics.dataCategory: #CUBE', '**Analytical semantics.** This view holds the numbers and is linked to dimensions. An analytical query can only be built on a cube or a dimension.'],
      ['define view entity ZD4_I_ORDERCUBE_00\n  as select from zd3_order_00 as Ord', 'The fact table is the order table: one row for each order.'],
      ['  association of many to one ZD4_I_CUSTDIM_00 as _Customer\n    on $projection.CustomerId = _Customer.CustomerId', 'Many orders belong to one customer. The association is the link from the cube to its dimension.'],
      ['{', ''],
      ['  key Ord.order_id     as OrderId,', 'The key of the fact row.'],
      ['      @ObjectModel.foreignKey.association: \'_Customer\'\n      Ord.customer_id  as CustomerId,', '**Dimension field.** The annotation says: find the attributes and texts of this ID through `_Customer`.'],
      ['      _Customer.City   as City,', 'A dimension field from the customer dimension. It is repeated here so that access rules and reports can use it directly.'],
      ['      Ord.book_title   as BookTitle,\n      Ord.order_date   as OrderDate,\n      Ord.order_status as OrderStatus,', 'More **dimension fields**: what, when and in which state. They have no aggregation.'],
      ['      @Aggregation.default: #SUM\n      cast( 1 as abap.int4 ) as OrderCount,', '**Measure.** Each row counts as 1. Adding the ones gives the number of orders.'],
      ['      @Aggregation.default: #SUM\n      Ord.quantity     as Quantity,', '**Measure.** Without the annotation an integer would be treated as a dimension field, because its type allows both.'],
      ['      @Aggregation.default: #MAX\n      Ord.price        as Price,', '**Measure.** Adding prices makes no sense, so the highest price is shown. A decimal field can never be a dimension field, so give it a clear aggregation.'],
      ['      @Aggregation.default: #SUM\n      cast( Ord.quantity * Ord.price as abap.dec( 15, 2 ) ) as Amount,', '**Measure.** Quantity times price. The cast gives the sum enough digits. ADT can warn that a huge product would not fit. The Book Shop price has no currency on purpose.'],
      ['      _Customer', 'Exposes the association, so that queries can reach the customer name.'],
      ['}', ''],
      ['where Ord.order_status <> \'C\'', 'Cancelled orders do not count, as in `ZD3_I_ORDER_00`.']],
    out: { head: ['OrderId', 'CustomerId', 'City', 'BookTitle', 'OrderDate', 'OrderStatus', 'OrderCount', 'Quantity', 'Price', 'Amount'], rows: cube.map(r => [r.id, r.cust, r.city, r.title, D4.date(r.date), r.status, '1', String(r.qty), m(r.price), m(r.amount)]), num: [6, 7, 8, 9] } });

  C('d4-vh', { title: 'Customer value help', lang: 'cds', object: 'ZD4_VH_CUSTOMER_00', topic: 'day4/analytical', level: 'Intermediate', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Customer value help (Day 4)\'', 'No access control needed, and a label. The label can appear as the title of the value help.'],
      ['@ObjectModel.dataCategory: #VALUE_HELP', '**Semantics.** Says what the view is for: a list to pick values from.'],
      ['@Search.searchable: true', 'Switches on the search field for this view. At least one element must then be a default search element.'],
      ['define view entity ZD4_VH_CUSTOMER_00\n  as select from ZD3_I_CUSTOMER_00', 'Reuses the customer view from Day 3.'],
      ['{', ''],
      ['      @ObjectModel.text.element: [\'CustomerName\']\n  key CustomerId,', 'The value that is copied back into the field, with its text.'],
      ['      @Semantics.text: true\n      @Search.defaultSearchElement: true\n      @Search.fuzzinessThreshold: 0.8\n      CustomerName,', 'The search looks into this element. 0.8 also finds names with a small typing error.'],
      ['      @Search.defaultSearchElement: true\n      City', 'The search looks into the city as well.'],
      ['}', '']],
    out: { head: ['CustomerId', 'CustomerName', 'City'], rows: S.customers.map(c => [c.id, c.name, c.city]) } });

  const salesRows = sales.map(r => [r.id, r.name, r.city, String(r.orders), String(r.qty), m(r.amount)]);
  C('d4-cons', { title: 'Consumption view: sales per customer', lang: 'cds', object: 'ZD4_C_CUSTSALES_00', topic: 'day4/analytical', level: 'Advanced', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #CHECK', '**Authorization.** This view needs its own access control. The one of the cube is not taken over.'],
      ['@EndUserText.label: \'Sales per customer (Day 4)\'\n@Metadata.ignorePropagatedAnnotations: true', 'A label, and a clean start for the annotations.'],
      ['@UI.headerInfo: {\n  typeName: \'Customer\',\n  typeNamePlural: \'Customers\',\n  title: { type: #STANDARD, value: \'CustomerName\' }\n}', '**UI metadata.** The names a Fiori elements app shows above the table and on the detail page. It changes no data.'],
      ['define view entity ZD4_C_CUSTSALES_00\n  as select from ZD4_I_ORDERCUBE_00 as Sales', 'The view reads the cube, not the tables. The rules for amounts and cancelled orders are written only once.'],
      ['{', ''],
      ['      @EndUserText.label: \'Customer\'\n      @UI.selectionField: [{ position: 10 }]\n      @UI.lineItem: [{ position: 10, importance: #HIGH }]', '**UI metadata.** Column 10 of the table, and a filter field above it. Both take the text `Customer` from the label.'],
      ['      @Consumption.valueHelpDefinition: [{\n        entity: { name: \'ZD4_VH_CUSTOMER_00\', element: \'CustomerId\' } }]', '**Consumption.** Connects the filter field to the value help view.'],
      ['  key Sales.CustomerId,', 'One row for each customer. An OData entity needs a key.'],
      ['      @EndUserText.label: \'Name\'\n      @UI.lineItem: [{ position: 20 }]\n      Sales._Customer.CustomerName,', 'The name comes from the dimension through the association of the cube.'],
      ['      @EndUserText.label: \'City\'\n      @UI.selectionField: [{ position: 20 }]\n      @UI.lineItem: [{ position: 30 }]\n      Sales.City,', 'A second filter field and the third column.'],
      ['      @EndUserText.label: \'Orders\'\n      @UI.lineItem: [{ position: 40 }]\n      sum( Sales.OrderCount ) as OrderCount,', '`sum` adds the values of all rows of the group. An aggregate needs an alias name.'],
      ['      @EndUserText.label: \'Books sold\'\n      @UI.lineItem: [{ position: 50 }]\n      sum( Sales.Quantity )   as TotalQuantity,', 'The number of books in all orders of the customer.'],
      ['      @EndUserText.label: \'Total amount\'\n      @UI.lineItem: [{ position: 60, importance: #HIGH }]\n      sum( Sales.Amount )     as TotalAmount', 'The total amount. `#HIGH` keeps the column visible on small screens.'],
      ['}', ''],
      ['group by\n  Sales.CustomerId,\n  Sales._Customer.CustomerName,\n  Sales.City', 'Every element without an aggregate must be listed here.']],
    out: { head: ['CustomerId', 'CustomerName', 'City', 'OrderCount', 'TotalQuantity', 'TotalAmount'], rows: salesRows, num: [3, 4, 5] } });

  C('d4-query', { title: 'Analytical query on the cube', lang: 'cds', object: 'ZD4_Q_ORDERS_00', topic: 'day4/analytical', level: 'Advanced',
    run: 'Activate with Ctrl+F3. ABAP SQL cannot read this object. An analytical client reads it through a service binding of type InA.',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_ALLOWED', 'Required for this kind of view. The access control of the cube is used instead.'],
      ['@EndUserText.label: \'Order query (Day 4)\'', 'The label of the query.'],
      ['define transient view entity ZD4_Q_ORDERS_00', '`transient` means that no SQL view is created on the database. The name can have at most 28 characters.'],
      ['  provider contract analytical_query\n  as projection on ZD4_I_ORDERCUBE_00', 'The contract switches on the rules for analytical queries. The source must be a cube or a dimension view.'],
      ['{', ''],
      ['  @AnalyticsDetails.query.axis: #ROWS\n  CustomerId,', 'Customers start on the rows of the report.'],
      ['  @AnalyticsDetails.query.axis: #FREE\n  @Consumption.filter: { selectionType: #SINGLE, multipleSelections: false, mandatory: false }\n  City,', '`#FREE` means: available, but not shown at first. The filter annotation asks the user for one city before the query runs.'],
      ['  @AnalyticsDetails.query.axis: #FREE\n  BookTitle,', 'The user can drag the book title into the report.'],
      ['  @AnalyticsDetails.query.axis: #COLUMNS\n  Quantity,\n  @AnalyticsDetails.query.axis: #COLUMNS\n  Amount,', 'The measures stand in the columns. The engine adds them as the cube says.'],
      ['  @AnalyticsDetails.query.axis: #COLUMNS\n  case when OrderStatus = abap.char\'S\'\n       then Amount else null end as ShippedAmount', 'A restricted measure: only the amount of shipped orders. It has exactly one `when`, and only `null` is allowed after `else`.'],
      ['}', '']],
    out: { title: 'What an analytical client shows at first', head: ['CustomerId', 'Quantity', 'Amount', 'ShippedAmount'], rows: sales.map(r => { const s = cube.filter(x => x.cust === r.id && x.status === 'S'); return [r.id, String(r.qty), m(r.amount), s.length ? m(D4.sum(s, x => x.amount)) : null]; }), num: [1, 2, 3] } });

  C('d4-dcl', { title: 'Access control for the cube', lang: 'dcl', object: 'ZD4_I_ORDERCUBE_00', topic: 'day4/analytical', level: 'Advanced',
    run: 'In ADT: right-click the cube, New Access Control. Then press F8 on the cube to see the effect.',
    segs: [
      ['@EndUserText.label: \'Access to the order cube\'', 'A label for the role.'],
      ['@MappingRole: true', 'Required. The role is valid for every user. The condition below decides which rows each user gets.'],
      ['define role ZD4_I_ORDERCUBE_00 {\n  grant select on ZD4_I_ORDERCUBE_00', 'The role protects one CDS entity. It is common to give it the name of that entity.'],
      ['    where City = \'Chennai\';', 'A literal condition for the demonstration: only rows from Chennai are returned. Remove this `where` line, but keep the semicolon, to give full access again.'],
      ['}', '']],
    out: { title: 'What is left in the cube', head: ['OrderId', 'CustomerId', 'City', 'Amount'], rows: cube.filter(r => r.city === 'Chennai').map(r => [r.id, r.cust, r.city, m(r.amount)]), num: [3] } });
  C('d4-dcl2', { title: 'Access control for the consumption view', lang: 'dcl', object: 'ZD4_C_CUSTSALES_00', topic: 'day4/analytical', level: 'Advanced', run: 'In ADT: right-click the consumption view, New Access Control.',
    segs: [
      ['@EndUserText.label: \'Access to sales per customer\'\n@MappingRole: true', 'Label and mapping, as before.'],
      ['define role ZD4_C_CUSTSALES_00 {\n  grant select on ZD4_C_CUSTSALES_00', 'This view gets its own role.'],
      ['    where inheriting conditions from entity ZD4_I_ORDERCUBE_00;', 'Uses the conditions of the cube. The element `City` must exist in this view too, because the condition uses it.'],
      ['}', '']] });
  C('d4-pfcg', { title: 'Access rule with an authorization object', lang: 'dcl', object: 'Pattern, not runnable as it is', topic: 'day4/analytical', level: 'Advanced',
    run: 'Not runnable in the training system until an administrator creates the authorization object `ZD4_O_CITY` with the fields `ZD4_CITY` and `ACTVT`, and assigns it in transaction PFCG.',
    segs: [
      ['define role ZD4_I_ORDERCUBE_00 {\n  grant select on ZD4_I_ORDERCUBE_00', 'The same role as above, now as it is built in real projects.'],
      ['    where ( City ) = aspect pfcg_auth( ZD4_O_CITY, ZD4_CITY, ACTVT = \'03\' );', 'The user sees the cities that are listed in the own authorizations. Activity 03 means display.'],
      ['}', '']] });

  C('d4-service', { title: 'Service definition for OData', lang: 'cds', object: 'ZD4_UI_CUSTSALES_00', topic: 'day4/analytical', level: 'Intermediate',
    run: 'In ADT: right-click the consumption view, New Service Definition. Then create a service binding for it.',
    segs: [
      ['@EndUserText.label: \'Sales per customer service\'', 'The label of the service definition.'],
      ['define service ZD4_UI_CUSTSALES_00 {', 'A service definition is a list of the CDS entities that may leave the system. It does not name a protocol.'],
      ['  expose ZD4_C_CUSTSALES_00 as CustomerSales;', 'The view gets the outside name `CustomerSales`. OData uses it as the name of the entity set.'],
      ['  expose ZD4_VH_CUSTOMER_00 as Customers;', 'The value help must be reachable too.'],
      ['}', '']] });
  C('d4-service-ina', { title: 'Service definition for the analytical query', lang: 'cds', object: 'ZD4_QRY_ORDERS_00', topic: 'day4/analytical', level: 'Advanced',
    run: 'Then create a service binding of an InA type. The types on offer depend on the release and on the system setup.',
    segs: [
      ['define service ZD4_QRY_ORDERS_00\n  provider contracts ina {', 'The optional contract `ina` checks that only analytical queries are exposed. InA is the protocol of the analytical engine. It is not OData.'],
      ['  expose ZD4_Q_ORDERS_00;', 'The query of this lesson.'],
      ['}', '']] });

  const repSorted = [...sales].sort((a, b) => b.amount - a.amount);
  C('d4-report', { title: 'Read the cube and the consumption view in ABAP', lang: 'abap', object: 'zcl_d4_report_00', topic: 'day4/analytical', level: 'Intermediate', run: RUN + ' The output below is for full access.',
    segs: [...cls('zcl_d4_report_00', 'It proves that the views work before any service exists.'),
      ['    SELECT FROM zd4_c_custsales_00\n      FIELDS CustomerName, OrderCount, TotalQuantity, TotalAmount', 'The consumption view already contains the sums.'],
      ['      ORDER BY TotalAmount DESCENDING\n      INTO TABLE @DATA(sales).', 'Sorting belongs here. A CDS view entity has no `ORDER BY`.'],
      ['    LOOP AT sales INTO DATA(s).\n      out->write( |{ s-CustomerName WIDTH = 8 } orders { s-OrderCount } books { s-TotalQuantity } amount { s-TotalAmount }| ).\n    ENDLOOP.', 'One line for each customer.'],
      ['', ''],
      ['    SELECT FROM zd4_i_ordercube_00\n      FIELDS OrderStatus,\n             SUM( Amount ) AS total\n      GROUP BY OrderStatus', 'ABAP SQL ignores `@Aggregation.default`. When you read a cube with ABAP SQL, you write the aggregation yourself.'],
      ['      ORDER BY OrderStatus\n      INTO TABLE @DATA(by_status).\n    LOOP AT by_status INTO DATA(b).\n      out->write( |Status { b-OrderStatus }: { b-total }| ).\n    ENDLOOP.', 'The same cube, grouped by another dimension.'],
      END],
    out: [...repSorted.map(r => `${pad(r.name, 8)} orders ${r.orders} books ${r.qty} amount ${m(r.amount)}`), ...D4.group(cube, r => r.status).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, r]) => `Status ${k}: ${m(D4.sum(r, x => x.amount))}`)].join('\n') });

  /* ---------- 3. challenge ---------- */
  const tab = (id, title, object, topic, fields, extra) => C(id, Object.assign({ title, lang: 'ddl', object, topic, level: 'Fundamental', run: 'In ADT: New, Database Table. Paste, then activate with Ctrl+F3.',
    segs: [
      [`@EndUserText.label : '${title}'`, 'The short text of the table.'],
      ['@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE\n@AbapCatalog.tableCategory : #TRANSPARENT\n@AbapCatalog.deliveryClass : #A\n@AbapCatalog.dataMaintenance : #RESTRICTED', 'The usual settings for an application table.'],
      [`define table ${object.toLowerCase()} {\n`, 'The name of the table.'].map(x => x.replace(/\n$/, '')),
      ['  key client     : abap.clnt not null;', 'The client. ABAP SQL fills and checks it for you.'],
      ...fields, ['}', '']] }, extra || {}));
  tab('d4-t-course', 'Courses (Day 4)', 'ZD4_COURSE_00', 'day4/challenge', [
    ['  key course_id  : abap.char(4) not null;', 'The key of a course, for example C001.'],
    ['  course_title   : abap.char(40);', 'The title that users read.'], ['  credits        : abap.int4;', 'A number per course.']]);
  tab('d4-t-enrol', 'Enrolments (Day 4)', 'ZD4_ENROL_00', 'day4/challenge', [
    ['  key enrol_id   : abap.char(4) not null;', 'The key of one enrolment.'], ['  course_id      : abap.char(4);', 'Points to the course. Many enrolments can have the same course.'],
    ['  student_name   : abap.char(40);', 'Who enrolled.'], ['  enrol_date     : abap.dats;', 'When.'], ['  enrol_status   : abap.char(1);', '`A` is active, `D` is dropped.']]);
  const ins = (table, rows) => `    DELETE FROM ${table}.\n    INSERT ${table} FROM TABLE @( VALUE #(\n${rows.map(r => '      ( ' + r + ' )').join('\n')} ) ).`;
  const fill = (id, object, topic, parts, extra) => C(id, Object.assign({ title: 'Fill the sample tables', lang: 'abap', object, topic, level: 'Fundamental', run: RUN,
    segs: [...cls(object, 'It writes the sample rows of this lesson.'), ...parts.map(([t, rows]) => [ins(t, rows), `Empties \`${t.toUpperCase()}\` first, so that you can run the class again without duplicate keys. Then it inserts ${rows.length} rows.`]),
      ['    COMMIT WORK.', 'Makes the changes permanent.'], ['    out->write( \'Sample data is ready\' ).', 'A short message, so that you see it worked.'], END], out: 'Sample data is ready' }, extra || {}));
  fill('d4-fill-course', 'zcl_d4_fillcrs_00', 'day4/challenge', [
    ['zd4_course_00', D4.courses.map(c => `course_id = '${c.id}' course_title = '${c.title}' credits = ${c.credits}`)],
    ['zd4_enrol_00', D4.enrolments.map(e => `enrol_id = '${e.id}' course_id = '${e.course}' student_name = '${e.student}' enrol_date = '${e.date}' enrol_status = '${e.status}'`)]]);

  const rep = D4.enrolReport(), H = { hidden: true, topic: 'day4/challenge', level: 'Advanced', run: F8 };
  C('d4-s-vh', { ...H, title: 'Solution 1: course value help', lang: 'cds', object: 'ZD4_VH_COURSE_00',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Course value help\'', 'No access control in the training, and a label.'],
      ['@ObjectModel.dataCategory: #VALUE_HELP\n@Search.searchable: true', 'A list to pick from, with a search field.'],
      ['define view entity ZD4_VH_COURSE_00\n  as select from zd4_course_00', 'All courses, also those without enrolments.'], ['{', ''],
      ['      @ObjectModel.text.element: [\'CourseTitle\']\n  key course_id    as CourseId,', 'The value that goes into the filter.'],
      ['      @Semantics.text: true\n      @Search.defaultSearchElement: true\n      course_title as CourseTitle', 'The text the user searches for.'], ['}', '']],
    out: { head: ['CourseId', 'CourseTitle'], rows: D4.courses.map(c => [c.id, c.title]) } });
  C('d4-s-enrol', { ...H, title: 'Solution 2: enrolment view', lang: 'cds', object: 'ZD4_I_ENROLMENT_00',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Enrolment\'', 'The basic view on the enrolment table.'],
      ['define view entity ZD4_I_ENROLMENT_00\n  as select from zd4_enrol_00', 'One row for each enrolment.'], ['{', ''],
      ['  key enrol_id     as EnrolmentId,\n      course_id    as CourseId,\n      student_name as StudentName,\n      enrol_date   as EnrolDate,\n      enrol_status as Status,', 'Readable names for the fields.'],
      ['      case enrol_status when \'A\' then 1 else 0 end as IsActive', 'A helper that is 1 for an active enrolment. Adding the ones counts the active enrolments.'], ['}', '']],
    out: { head: ['EnrolmentId', 'CourseId', 'StudentName', 'EnrolDate', 'Status', 'IsActive'], rows: D4.enrolments.map(e => [e.id, e.course, e.student, D4.date(e.date), e.status, e.status === 'A' ? '1' : '0']), num: [5] } });
  C('d4-s-report', { ...H, title: 'Solution 3: enrolment report per course', lang: 'cds', object: 'ZD4_C_ENROLREPORT_00',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Enrolment report\'', 'The report view.'],
      ['@UI.headerInfo: {\n  typeName: \'Course\',\n  typeNamePlural: \'Courses\'\n}', 'Names for a Fiori elements app.'],
      ['define view entity ZD4_C_ENROLREPORT_00\n  as select from zd4_course_00 as Course', 'Start with the courses, so that a course without enrolments stays in the report.'],
      ['    left outer join ZD4_I_ENROLMENT_00 as Enrol\n      on Enrol.CourseId = Course.course_id', 'A left outer join keeps every course. An inner join would lose C004.'], ['{', ''],
      ['      @EndUserText.label: \'Course\'\n      @UI.selectionField: [{ position: 10 }]\n      @UI.lineItem: [{ position: 10 }]\n      @Consumption.valueHelpDefinition: [{\n        entity: { name: \'ZD4_VH_COURSE_00\', element: \'CourseId\' } }]\n  key Course.course_id    as CourseId,', 'Filter, column and value help for the course.'],
      ['      @EndUserText.label: \'Title\'\n      @UI.lineItem: [{ position: 20 }]\n      Course.course_title as CourseTitle,', 'The course title.'],
      ['      @EndUserText.label: \'Enrolments\'\n      @UI.lineItem: [{ position: 30 }]\n      count( distinct Enrol.EnrolmentId ) as EnrolmentCount,', '`count( distinct ... )` ignores null, so a course without enrolments gets 0. `count( * )` would return 1 for it.'],
      ['      @EndUserText.label: \'Active\'\n      @UI.lineItem: [{ position: 40 }]\n      sum( coalesce( cast( Enrol.IsActive as abap.int4 ), 0 ) ) as ActiveCount,', 'Adds the ones. `coalesce` replaces the null of the course without enrolments by 0. The cast to `int4` keeps the sum from running out of digits.'],
      ['      @EndUserText.label: \'Last enrolment\'\n      @UI.lineItem: [{ position: 50 }]\n      max( Enrol.EnrolDate ) as LastEnrolment', 'The latest date. It is null when there is no enrolment.'], ['}', ''],
      ['group by\n  Course.course_id,\n  Course.course_title', 'One row for each course.']],
    out: { head: ['CourseId', 'CourseTitle', 'EnrolmentCount', 'ActiveCount', 'LastEnrolment'], rows: rep.map(r => [r.id, r.title, String(r.count), String(r.active), r.last ? D4.date(r.last) : null]), num: [2, 3] } });
  C('d4-s-class', { ...H, title: 'Solution 4: test the report', lang: 'abap', object: 'zcl_d4_enrol_00', run: RUN,
    segs: [...cls('zcl_d4_enrol_00', 'A test class for the report.'),
      ['    SELECT FROM zd4_c_enrolreport_00\n      FIELDS CourseId, CourseTitle, EnrolmentCount, ActiveCount\n      ORDER BY EnrolmentCount DESCENDING, CourseId\n      INTO TABLE @DATA(courses).', 'Reads the report. The sorting is done here.'],
      ['    LOOP AT courses INTO DATA(c).\n      out->write( |{ c-CourseId } { c-CourseTitle WIDTH = 20 } { c-EnrolmentCount } enrolled, { c-ActiveCount } active| ).\n    ENDLOOP.', 'One line for each course.'], END],
    out: [...rep].sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1)).map(r => `${r.id} ${pad(r.title, 20)} ${r.count} enrolled, ${r.active} active`).join('\n') });
  C('d4-s-service', { ...H, title: 'Optional: expose the report', lang: 'cds', object: 'ZD4_UI_ENROL_00', run: 'Add a service binding (OData V4 - UI) to try it in the preview.',
    segs: [['define service ZD4_UI_ENROL_00 {', 'Without this object and a service binding there is no OData service.'], ['  expose ZD4_C_ENROLREPORT_00 as EnrolmentReport;\n  expose ZD4_VH_COURSE_00 as Courses;', 'The report and its value help.'], ['}', '']] });

  /* ---------- 4. exam ---------- */
  tab('d4-t-pub', 'Publishers (Day 4)', 'ZD4_PUB_00', 'day4/exam', [
    ['  key publisher_id : abap.char(3) not null;', 'The key of a publisher, for example P01.'], ['  publisher_name   : abap.char(40);', 'The name.'], ['  city             : abap.char(30);', 'Where the publisher is.']]);
  tab('d4-t-book', 'Books (Day 4)', 'ZD4_BOOK_00', 'day4/exam', [
    ['  key book_id    : abap.char(4) not null;', 'The key of a book, for example B001.'], ['  title          : abap.char(40);', 'The title.'], ['  price          : abap.dec(9,2);', 'A plain decimal without a currency, as in the Book Shop.'], ['  publisher_id   : abap.char(3);', 'Points to the publisher. This is the field for the ON condition.']]);
  fill('d4-fill-book', 'zcl_d4_fillbook_00', 'day4/exam', [
    ['zd4_pub_00', D4.publishers.map(p => `publisher_id = '${p.id}' publisher_name = '${p.name}' city = '${p.city}'`)],
    ['zd4_book_00', D4.books.map(b => `book_id = '${b.id}' title = '${b.title}' price = '${m(b.price)}' publisher_id = '${b.pub}'`)]]);
  const E = { hidden: true, topic: 'day4/exam', level: 'Intermediate' };
  C('d4-e-pub', { ...E, title: 'Reference 1: publisher view', lang: 'cds', object: 'ZD4_I_PUBLISHER_00', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Publisher\'', 'Two common annotations in front of the view.'],
      ['define view entity ZD4_I_PUBLISHER_00\n  as select from zd4_pub_00', 'The target of the association. The table itself would also be allowed, but a view gives readable names.'], ['{', ''],
      ['  key publisher_id   as PublisherId,\n      publisher_name as PublisherName,\n      city           as City', 'The key and two attributes.'], ['}', '']],
    out: { head: ['PublisherId', 'PublisherName', 'City'], rows: D4.publishers.map(p => [p.id, p.name, p.city]) } });
  C('d4-e-book', { ...E, title: 'Reference 2: books with publisher', lang: 'cds', object: 'ZD4_I_BOOK_00', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Book with publisher\'', 'The annotations of the view.'],
      ['define view entity ZD4_I_BOOK_00\n  as select from zd4_book_00', 'The books are the source of the association.'],
      ['  association of many to one ZD4_I_PUBLISHER_00 as _Publisher', 'Many books can have the same publisher. Each book has at most one. The short form `association [0..1] to` is also valid.'],
      ['    on $projection.PublisherId = _Publisher.PublisherId', 'The ON condition. `$projection` means an element of this view.'], ['{', ''],
      ['  key book_id      as BookId,\n      title        as Title,\n      price        as Price,', 'Elements from the book table.'],
      ['      publisher_id as PublisherId,', 'This element must be in the list, because the exposed association uses it.'],
      ['      _Publisher.PublisherName,', 'A path expression. Here the database performs a left outer join.'],
      ['      _Publisher', 'Exposes the association, so that others can follow it.'], ['}', '']],
    out: { head: ['BookId', 'Title', 'Price', 'PublisherId', 'PublisherName'], rows: D4.books.map(b => [b.id, b.title, m(b.price), b.pub, D4.publisher(b.pub) ? D4.publisher(b.pub).name : null]), num: [2] } });
  C('d4-e-class', { ...E, title: 'Reference 3: read the view in a class', lang: 'abap', object: 'zcl_d4_books_00', run: RUN,
    segs: [...cls('zcl_d4_books_00', 'The class of the exam task.'),
      ['    SELECT FROM zd4_i_book_00\n      FIELDS BookId, Title, Price, PublisherName,', 'Elements of the view.'],
      ['             \\_Publisher-City AS PublisherCity', 'ABAP SQL follows the exposed association with a backslash and a hyphen. This is a left outer join too.'],
      ['      ORDER BY BookId\n      INTO TABLE @DATA(books).', 'Sort and store the rows.'],
      ['    IF sy-subrc <> 0.\n      out->write( \'No books found. Run the fill class first.\' ).\n      RETURN.\n    ENDIF.', 'A helpful message when the table is empty.'],
      ['    LOOP AT books INTO DATA(book).\n      DATA(publisher) = COND string(\n        WHEN book-PublisherName IS INITIAL THEN `(no publisher)`\n        ELSE |{ book-PublisherName }, { book-PublisherCity }| ).', 'The missing publisher arrives as an initial value, not as null.'],
      ['      out->write( |{ book-BookId } { book-Title WIDTH = 15 } { book-Price WIDTH = 7 ALIGN = RIGHT }  { publisher }| ).\n    ENDLOOP.', 'One formatted line for each book.'], END],
    out: D4.books.map(b => { const p = D4.publisher(b.pub); return `${b.id} ${pad(b.title, 15)} ${rpad(m(b.price), 7)}  ${p ? `${p.name}, ${p.city}` : '(no publisher)'}`; }).join('\n') });

  /* ---------- 5. theory ---------- */
  const T = 'day4/theory';
  C('d4-levels', { title: 'Totals and subtotals in one read', lang: 'abap', object: 'ABAP SQL snippet', topic: T, level: 'Advanced', run: 'Put the statement into the `main` method of a class.',
    segs: [
      ['SELECT FROM zd4_i_ordercube_00\n  FIELDS City,\n         CustomerId,\n         SUM( Amount ) AS total', 'Reads the cube with two grouping columns and one sum.'],
      ['  GROUP BY GROUPING SETS ( ( City, CustomerId ), ( City ), ( ) )', 'Three groupings at once: each customer, each city, and the grand total.'],
      ['  ORDER BY City, CustomerId\n  INTO TABLE @DATA(totals).', 'In the subtotal rows the unused columns are null on the database. In ABAP they are initial.']] });

  const top = byAmount.slice(0, 3);
  C('d4-topn', { title: 'The three largest orders', lang: 'abap', object: 'zcl_d4_rank_00', topic: T, level: 'Advanced', run: RUN,
    segs: [...cls('zcl_d4_rank_00', 'It shows two ways to a ranking.'),
      ['    SELECT FROM zd4_i_ordercube_00\n      FIELDS OrderId, BookTitle, Amount\n      ORDER BY Amount DESCENDING, OrderId\n      INTO TABLE @DATA(top3)\n      UP TO 3 ROWS.', 'The short way to a top 3: sort and stop after three rows. The second sort field makes the result clear when two amounts are equal.'],
      ['    LOOP AT top3 INTO DATA(t).\n      out->write( |{ t-OrderId } { t-BookTitle WIDTH = 15 } { t-Amount }| ).\n    ENDLOOP.', 'Print the three rows.'], ['', ''],
      ['    WITH +ranked AS (\n      SELECT FROM zd4_i_ordercube_00', '`WITH` names a partial result, so that the next statement can filter on the rank.'],
      ['        FIELDS CustomerId, BookTitle, Amount,\n               RANK( ) OVER( PARTITION BY CustomerId\n                             ORDER BY Amount DESCENDING ) AS position )', '`RANK` gives 1 to the largest amount. `PARTITION BY` starts again with 1 for each customer.'],
      ['      SELECT FROM +ranked\n        FIELDS CustomerId, BookTitle, Amount\n        WHERE position = 1\n        ORDER BY CustomerId\n        INTO TABLE @DATA(best).', 'A window function is not allowed in `WHERE`. That is why the filter stands in the second step.'],
      ['    LOOP AT best INTO DATA(b).\n      out->write( |Best of { b-CustomerId }: { b-BookTitle } { b-Amount }| ).\n    ENDLOOP.', 'The largest order of each customer.'], END],
    out: [...top.map(r => `${r.id} ${pad(r.title, 15)} ${m(r.amount)}`), ...D4.group(cube, r => r.cust).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, r]) => { const b = [...r].sort((x, y) => y.amount - x.amount)[0]; return `Best of ${k}: ${b.title} ${m(b.amount)}`; })].join('\n') });

  C('d4-param', { title: 'View with an input parameter', lang: 'cds', object: 'ZD4_I_ORDERDISC_00', topic: T, level: 'Intermediate', run: F8 + ' ADT asks for the value of the parameter.',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Orders with discount (Day 4)\'', 'The usual annotations.'],
      ['define view entity ZD4_I_ORDERDISC_00\n  with parameters\n    p_discount : abap.int4', 'The caller must pass a value. If you want to expose such a view in a service, type the parameter with a data element. A built-in type is not allowed there.'],
      ['  as select from ZD4_I_ORDERCUBE_00', 'The source is the cube of this lesson.'], ['{', ''],
      ['  key OrderId,\n      CustomerId,\n      City,\n      Amount,', 'Elements of the cube.'],
      ['      cast( Amount * ( 100 - $parameters.p_discount ) / 100\n            as abap.dec( 15, 2 ) ) as NetAmount', 'The parameter is used inside the calculation. A filter from outside could not do that.'], ['}', '']],
    out: { title: 'Expected data preview for p_discount = 10', head: ['OrderId', 'CustomerId', 'City', 'Amount', 'NetAmount'], rows: cube.map(r => [r.id, r.cust, r.city, m(r.amount), m(r.amount * 0.9)]), num: [3, 4] } });
  C('d4-paramcall', { title: 'Parameter in brackets, filter in WHERE', lang: 'abap', object: 'ABAP SQL snippet', topic: T, level: 'Intermediate', run: 'Put the statement into the `main` method of a class.',
    segs: [
      ['DATA(discount) = 10.', 'The value for the parameter.'],
      ['SELECT FROM zd4_i_orderdisc_00( p_discount = @discount )', 'Input parameter: passed in brackets after the name of the view. It is required.'],
      ['  FIELDS OrderId, City, NetAmount', 'The columns to read.'],
      ['  WHERE City = \'Mumbai\'', 'Filter: optional, and it works on a column of the result. This is what a variable does in a calculation view.'],
      ['  ORDER BY OrderId\n  INTO TABLE @DATA(net_orders).', 'Sort and store.']] });

  tab('d4-t-tree', 'Book tree (Day 4)', 'ZD4_BOOKTREE_00', T, [
    ['  key node_id    : abap.char(10) not null;', 'The key of a node.'], ['  parent_id      : abap.char(10);', 'The node above. It is empty for the top node.'], ['  node_name      : abap.char(40);', 'The text.']]);
  C('d4-node', { title: 'Source view of the hierarchy', lang: 'cds', object: 'ZD4_I_BOOKNODE_00', topic: T, level: 'Advanced', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Book tree node (Day 4)\'', 'The usual annotations.'],
      ['define view entity ZD4_I_BOOKNODE_00\n  as select from zd4_booktree_00', 'One row for each node.'],
      ['  association of many to one ZD4_I_BOOKNODE_00 as _Parent\n    on $projection.ParentId = _Parent.NodeId', 'A self-association: the view points to itself. The parent of this row is the row whose `NodeId` equals my `ParentId`.'], ['{', ''],
      ['  key node_id   as NodeId,\n      parent_id as ParentId,\n      node_name as NodeName,', 'The names `node_id` and `parent_id` are reserved for hierarchy attributes, so the elements get other names.'],
      ['      _Parent', 'The hierarchy needs the exposed association.'], ['}', '']],
    out: { head: ['NodeId', 'ParentId', 'NodeName'], rows: D4.tree.map(n => [n.id, n.parent, n.name]) } });
  const lvl = id => { const n = D4.tree.find(x => x.id === id); return n.parent ? lvl(n.parent) + 1 : 1; };
  const walk = p => D4.tree.filter(n => n.parent === p).sort((a, b) => a.id < b.id ? -1 : 1).flatMap(n => [n, ...walk(n.id)]);
  C('d4-hier', { title: 'Parent-child hierarchy', lang: 'cds', object: 'ZD4_H_BOOKTREE_00', topic: T, level: 'Advanced', run: 'Activate with Ctrl+F3 and read it with the class below.',
    segs: [
      ['define hierarchy ZD4_H_BOOKTREE_00\n  as parent child hierarchy(', 'A CDS hierarchy is an own kind of CDS entity.'],
      ['    source ZD4_I_BOOKNODE_00\n    child to parent association _Parent', 'The view with the nodes, and the association that leads from a child to its parent.'],
      ['    start where ParentId is initial', 'The top nodes are the rows without a parent.'],
      ['    siblings order by NodeId ascending', 'The order of nodes with the same parent. This part is required.'],
      ['  )', ''], ['{', ''], ['  NodeId,\n  ParentId,\n  NodeName,', 'Elements from the source view.'],
      ['  $node.hierarchy_level as NodeLevel', 'A hierarchy attribute, calculated by the database. The top node has level 1.'], ['}', '']],
    out: { title: 'Rows in hierarchy order', head: ['NodeId', 'ParentId', 'NodeName', 'NodeLevel'], rows: walk('').map(n => [n.id, n.parent, n.name, String(lvl(n.id))]), num: [3] } });
  C('d4-hiersel', { title: 'Read the hierarchy', lang: 'abap', object: 'zcl_d4_tree_00', topic: T, level: 'Advanced', run: RUN,
    segs: [...cls('zcl_d4_tree_00', 'It prints the tree.'),
      ['    SELECT FROM zd4_h_booktree_00\n      FIELDS NodeName, NodeLevel, hierarchy_rank', 'The column `hierarchy_rank` is always there, although the hierarchy does not list it.'],
      ['      ORDER BY hierarchy_rank\n      INTO TABLE @DATA(nodes).', 'Sorting by the rank gives the order of the tree.'],
      ['    LOOP AT nodes INTO DATA(node).\n      out->write( |{ repeat( val = `  ` occ = node-NodeLevel - 1 ) }{ node-NodeName }| ).\n    ENDLOOP.', 'Two spaces for each level make the tree visible.'], END],
    out: walk('').map(n => '  '.repeat(lvl(n.id) - 1) + n.name).join('\n') });

  C('d4-curr', { title: 'Currency conversion in CDS', lang: 'cds', object: 'ZD4_I_SALESCURR_00', topic: T, level: 'Advanced', run: F8 + ' A converted amount appears only if the system has exchange rates (transaction OB08). Otherwise it is null.',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Order amounts converted (Day 4)\'', 'The usual annotations.'],
      ['define view entity ZD4_I_SALESCURR_00\n  with parameters\n    p_currency  : abap.cuky( 5 ),\n    @Environment.systemField: #SYSTEM_DATE\n    p_rate_date : abap.dats', 'The target currency and the date of the exchange rate. When ABAP SQL passes no date, the annotation fills in `sy-datum`.'],
      ['  as select from ZD4_I_ORDERCUBE_00', 'The source is the cube.'], ['{', ''],
      ['  key OrderId,', 'One row for each order.'],
      ['      cast( \'INR\' as abap.cuky( 5 ) ) as ShopCurrency,', 'Our price has no currency. For this example we **assume** rupees.'],
      ['      @Semantics.amount.currencyCode: \'ShopCurrency\'\n      cast( Amount as abap.curr( 15, 2 ) ) as ShopAmount,', 'An amount must have the type `curr` and must name the element with its currency.'],
      ['      $parameters.p_currency as TargetCurrency,', 'The currency of the converted amount.'],
      ['      @Semantics.amount.currencyCode: \'TargetCurrency\'\n      currency_conversion(\n        amount             => cast( Amount as abap.curr( 15, 2 ) ),\n        source_currency    => cast( \'INR\' as abap.cuky( 5 ) ),\n        target_currency    => $parameters.p_currency,\n        exchange_rate_date => $parameters.p_rate_date,', 'The four required inputs: what, from, to, and the rate of which day.'],
      ['        error_handling     => \'SET_TO_NULL\'\n      ) as ConvertedAmount', 'Without this setting a missing exchange rate stops the whole read with an error.'], ['}', '']] });
  C('d4-currcall', { title: 'Read converted amounts', lang: 'abap', object: 'ABAP SQL snippet', topic: T, level: 'Advanced', run: 'Put the statement into the `main` method of a class.',
    segs: [
      ['SELECT FROM zd4_i_salescurr_00( p_currency = \'EUR\' )', 'Only the currency is passed. The rate date is `sy-datum` because of the annotation.'],
      ['  FIELDS OrderId, ShopAmount, ConvertedAmount, TargetCurrency\n  ORDER BY OrderId\n  INTO TABLE @DATA(converted).', 'A null amount arrives as 0.00 in ABAP. Do not mistake it for a free book.']] });

  C('d4-calendar', { title: 'Time fields from a date', lang: 'cds', object: 'ZD4_I_ORDERTIME_00', topic: T, level: 'Intermediate', run: F8,
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Orders with calendar fields (Day 4)\'\ndefine view entity ZD4_I_ORDERTIME_00\n  as select from ZD4_I_ORDERCUBE_00', 'A view on the cube.'], ['{', ''],
      ['  key OrderId,\n      OrderDate,', 'The full date is the finest time level here.'],
      ['      @Semantics.calendar.year: true\n      cast( substring( OrderDate, 1, 4 ) as abap.numc( 4 ) ) as OrderYear,', 'The first four characters of a DATS field are the year. The annotation tells analytical tools what the element means.'],
      ['      @Semantics.calendar.yearMonth: true\n      cast( substring( OrderDate, 1, 6 ) as abap.numc( 6 ) ) as OrderYearMonth,', 'Year and month together, so that December 2026 and December 2027 stay apart.'],
      ['      Amount', 'The measure to group.'], ['}', '']],
    out: { head: ['OrderId', 'OrderDate', 'OrderYear', 'OrderYearMonth', 'Amount'], rows: cube.map(r => [r.id, D4.date(r.date), r.date.slice(0, 4), r.date.slice(0, 6), m(r.amount)]), num: [4] } });
  tab('d4-t-hist', 'Customer city over time (Day 4)', 'ZD4_CUSTHIST_00', T, [
    ['  key customer_id : zd3_e_custid_00 not null;', 'The customer, with the data element from Day 1.'], ['  key valid_to    : abap.dats not null;', 'Last day on which the row is valid. It is part of the key, so one customer can have several rows.'], ['  valid_from      : abap.dats;', 'First day on which the row is valid.'], ['  city            : abap.char(30);', 'The attribute that changes over time.']]);
  C('d4-hist', { title: 'Time-dependent dimension', lang: 'cds', object: 'ZD4_I_CUSTCITY_00', topic: T, level: 'Advanced', run: F8 + ' ADT asks for the key date.',
    segs: [
      ['@AccessControl.authorizationCheck: #NOT_REQUIRED\n@EndUserText.label: \'Customer city on a key date (Day 4)\'', 'The usual annotations.'],
      ['define view entity ZD4_I_CUSTCITY_00\n  with parameters\n    @Environment.systemField: #SYSTEM_DATE\n    p_key_date : abap.dats', 'The key date. ABAP SQL fills in today when you do not pass a value.'],
      ['  as select from zd4_custhist_00', 'The table with the validity periods.'], ['{', ''],
      ['  key customer_id as CustomerId,', 'One row for each customer, because only one period can match.'],
      ['      @Semantics.businessDate.from: true\n      valid_from  as ValidFrom,\n      @Semantics.businessDate.to: true\n      valid_to    as ValidTo,', 'Tells analytical tools which elements hold the validity period.'],
      ['      city        as City', 'The city that was correct on the key date.'], ['}', ''],
      ['where valid_from <= $parameters.p_key_date\n  and valid_to   >= $parameters.p_key_date', 'Keeps the row whose period contains the key date.']],
    out: { title: 'Expected data preview for p_key_date = 20260115', head: ['CustomerId', 'ValidFrom', 'ValidTo', 'City'], rows: D4.history.filter(h => h.from <= '20260115' && h.to >= '20260115').map(h => [h.id, D4.date(h.from), D4.date(h.to), h.city]) } });
  fill('d4-fill-theory', 'zcl_d4_filldemo_00', T, [
    ['zd4_booktree_00', D4.tree.map(n => `node_id = '${n.id}'${n.parent ? ` parent_id = '${n.parent}'` : ''} node_name = '${n.name}'`)],
    ['zd4_custhist_00', D4.history.map(h => `customer_id = '${h.id}' valid_to = '${h.to}' valid_from = '${h.from}' city = '${h.city}'`)]]);
})();
