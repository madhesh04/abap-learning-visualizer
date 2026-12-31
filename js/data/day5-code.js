/* Day 5: code examples. Every expected output is computed from AV.shop or AV.d5. */
(() => {
  const S = AV.shop, D4 = AV.d4, D5 = AV.d5, C = AV.registerCode, m = S.money, { pad } = D4;
  const sales = D4.sales(), act = S.active();
  const RUN = 'Activate with Ctrl+F3, then run with F9 (Run As, ABAP Application (Console)).';
  const DB = 'Runs only in a SQL console that is connected directly to SAP HANA, and it needs a database user. The SQL console of ADT accepts ABAP SQL only. Without a database user, read this example and write the same logic in an AMDP method.';
  const cls = (name, what) => [
    [`CLASS ${name} DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.\nENDCLASS.`, `A class that ADT runs with F9. ${what}`], ['', ''],
    [`CLASS ${name} IMPLEMENTATION.\n  METHOD if_oo_adt_classrun~main.`, 'The code that runs starts here.']];
  const END = ['  ENDMETHOD.\nENDCLASS.', 'End of the method and of the class.'];

  /* ---------- 1. SELECT ---------- */
  const big = sales.filter(r => r.amount > 1000), avg = id => { const p = act.filter(o => o.cust === id); return m(D4.sum(p, o => o.price) / p.length); };
  C('d5-totals', { title: 'The finished SELECT with totals', lang: 'abap', object: 'zcl_d5_totals_00', topic: 'day5/select', level: 'Intermediate', run: RUN,
    intro: 'The statement after all six steps, in a class that you can run.',
    segs: [...cls('zcl_d5_totals_00', 'It only reads.'),
      ['    SELECT FROM zd3_order_00', 'The source: one row for each order.'],
      ['      FIELDS customer_id,', 'The column of the group. It may stand alone because it is in `GROUP BY`.'],
      ['             COUNT( * ) AS orders,', 'The number of rows in each group.'],
      ['             SUM( quantity ) AS books,', 'Adds up one column.'],
      ['             SUM( quantity * price ) AS total,', 'First multiplies in each row, then adds up.'],
      ['             AVG( price AS DEC( 9, 2 ) ) AS average_price,', 'The average of a column, returned with two decimals. `AVG` accepts only a column, not a calculation.'],
      ["             SUM( CASE WHEN order_status = 'S' THEN 1 ELSE 0 END ) AS shipped", 'Counts only some rows: a shipped order gives 1, every other order gives 0.'],
      ["      WHERE order_status <> 'C'", 'Removes single rows before the groups are built.'],
      ['      GROUP BY customer_id', 'One result row for each customer.'],
      ['      HAVING SUM( quantity * price ) > 1000', 'Removes whole groups after the totals are known.'],
      ['      ORDER BY customer_id\n      INTO TABLE @DATA(result).', 'Sort and store.'], ['', ''],
      ['    LOOP AT result INTO DATA(row).\n      out->write( |{ row-customer_id }: { row-orders } orders, { row-books } books, total { row-total }| ).\n      out->write( |      average price { row-average_price }, shipped { row-shipped }| ).\n    ENDLOOP.', 'Prints two lines for each customer.'], END],
    out: big.flatMap(r => [`${r.id}: ${r.orders} orders, ${r.qty} books, total ${m(r.amount)}`, `      average price ${avg(r.id)}, shipped ${act.filter(o => o.cust === r.id && o.status === 'S').length}`]).join('\n') });

  C('d5-functions', { title: 'Text and date functions in one SELECT', lang: 'abap', object: 'zcl_d5_functions_00', topic: 'day5/select', level: 'Intermediate', run: RUN + ' The days depend on the day on which you run it.',
    segs: [...cls('zcl_d5_functions_00', 'It only reads.'),
      ['    DATA(today) = cl_abap_context_info=>get_system_date( ).', 'The date of today. This class is also allowed in ABAP for Cloud Development.'],
      ['    SELECT FROM zd3_order_00', 'One result row for each order. There is no group here.'],
      ["      FIELDS CONCAT_WITH_SPACE( 'Order', order_id, 1 ) AS label,", 'Puts two texts together with one space between them.'],
      ['             UPPER( book_title ) AS title,', 'All letters in upper case.'],
      ['             LENGTH( book_title ) AS title_length,', 'The number of characters. Spaces at the end do not count.'],
      ["             CASE order_status WHEN 'N' THEN 'New'\n                               WHEN 'S' THEN 'Shipped'\n                               ELSE 'Cancelled' END AS status_text,", 'Turns a code into a text. The first match wins, `ELSE` takes the rest.'],
      ['             DATS_ADD_DAYS( order_date, 14 ) AS pay_until,', 'The date two weeks later.'],
      ['             DATS_DAYS_BETWEEN( order_date, @today ) AS days_old', 'Days from the first date to the second one. Later date second gives a positive number.'],
      ['      ORDER BY order_id\n      INTO TABLE @DATA(orders).', 'Sort and store.'], ['', ''],
      ['    LOOP AT orders INTO DATA(row).\n      out->write( |{ row-label } { row-title WIDTH = 14 } { row-title_length WIDTH = 3 } { row-status_text WIDTH = 10 } { row-pay_until } { row-days_old }| ).\n    ENDLOOP.', 'One line for each order.'], END],
    out: { title: `Console, if you run it on ${D4.date(D5.key)}`, head: ['label', 'title', 'title_length', 'status_text', 'pay_until', 'days_old'], rows: S.orders.map(o => [`Order ${o.id}`, o.title.toUpperCase(), String(o.title.length), S.statusText[o.status], D5.addDays(o.date, 14), String(D5.days(o.date, D5.key))]), num: [2, 5] } });

  /* ---------- 2. SQLScript ---------- */
  C('d5-block', { title: 'Table variables in SQLScript', lang: 'sql', object: 'SQLScript block', topic: 'day5/sqlscript', level: 'Intermediate', run: DB,
    segs: [
      ['DO BEGIN', 'An anonymous block. It runs once and is not saved as an object.'],
      ['  DECLARE lv_minimum DECIMAL( 15, 2 ) = 1000;', 'A scalar variable holds one value. `DECLARE` names it and gives its type.'], ['', ''],
      ["  lt_sales = SELECT customer_id,\n                    SUM( quantity * price ) AS total\n               FROM zd3_order_00\n              WHERE client = '100'\n                AND order_status <> 'C'\n              GROUP BY customer_id;", 'The result goes into the table variable `lt_sales`. You do not declare it, its columns come from the `SELECT`. The client must be filtered by hand.'], ['', ''],
      ['  lt_big = SELECT customer_id, total\n             FROM :lt_sales\n            WHERE total >= :lv_minimum;', 'Reads the first result. A colon in front of a name means: use the value of this variable.'], ['', ''],
      ['  SELECT * FROM :lt_big ORDER BY total DESC;', 'A `SELECT` without a variable on the left shows its rows as the result of the block.'],
      ['END;', 'End of the block. In SQLScript every statement ends with a semicolon.']],
    out: { title: 'Result', head: ['CUSTOMER_ID', 'TOTAL'], rows: [...sales].filter(r => r.amount >= 1000).sort((a, b) => b.amount - a.amount).map(r => [r.id, m(r.amount)]), num: [1] } });
  C('d5-loop', { title: 'Variables, IF and FOR in SQLScript', lang: 'sql', object: 'SQLScript block', topic: 'day5/sqlscript', level: 'Intermediate', run: DB,
    segs: [
      ['DO BEGIN', 'Start of the block.'],
      ['  DECLARE lv_price DECIMAL( 9, 2 ) = 300;\n  DECLARE lv_round INTEGER;', 'Two scalar variables. The first one starts with a value.'], ['', ''],
      ['  FOR i IN 1..5 DO', 'Repeats the lines up to `END FOR`. At most five rounds. `i` is the number of the round.'],
      ['    lv_price = :lv_price * 0.9;\n    lv_round = :i;', 'Ten percent less, and the number of the round is kept. No colon on the left, because the variables are changed there.'],
      ['    IF :lv_price < 250 THEN\n      BREAK;\n    END IF;', 'Leaves the loop as soon as the price is below 250.'],
      ['  END FOR;', 'End of the loop.'], ['', ''],
      ['  SELECT :lv_round AS rounds, :lv_price AS price FROM dummy;', '`DUMMY` is a table with exactly one row. It is useful to show variables.'], ['END;', '']],
    out: { title: 'Result', head: ['ROUNDS', 'PRICE'], rows: [['2', '243.00']], num: [0, 1] } });

  /* ---------- 3. procedures and functions ---------- */
  const T = { topic: 'day5/procedures', lang: 'sql', level: 'Intermediate', run: DB };
  C('d5-proc', { ...T, title: 'A procedure that returns a table', object: 'GET_SALES',
    segs: [
      ['CREATE PROCEDURE get_sales (', 'Saves a procedure in the database.'],
      ['    IN  iv_client NVARCHAR( 3 ),', '`IN`: a value goes in.'],
      ['    OUT et_sales  TABLE ( customer_id NVARCHAR( 4 ),\n                          total       DECIMAL( 15, 2 ) ) )', '`OUT`: a table comes out. A procedure can have several of them.'],
      ['  LANGUAGE SQLSCRIPT\n  READS SQL DATA AS', 'The language, and the promise that the procedure only reads.'],
      ['BEGIN', ''],
      ["  et_sales = SELECT customer_id,\n                    CAST( SUM( quantity * price ) AS DECIMAL( 15, 2 ) ) AS total\n               FROM zd3_order_00\n              WHERE client = :iv_client\n                AND order_status <> 'C'\n              GROUP BY customer_id;", 'Assigning the `SELECT` to the output parameter returns the rows. `CAST` gives the column exactly the declared type.'],
      ['END;', ''], ['', ''],
      ["CALL get_sales( '100', ? );", 'The call is an own statement. The question mark stands for the output table.']],
    out: { title: 'Result of the call', head: ['CUSTOMER_ID', 'TOTAL'], rows: sales.map(r => [r.id, m(r.amount)]), num: [1] } });
  C('d5-scalar', { ...T, title: 'A scalar function', object: 'NET_PRICE',
    segs: [
      ['CREATE FUNCTION net_price ( iv_price   DECIMAL( 9, 2 ),\n                             iv_percent INTEGER )', 'A function has only input parameters.'],
      ['  RETURNS rv_net DECIMAL( 9, 2 )', 'It returns one value.'],
      ['  LANGUAGE SQLSCRIPT AS\nBEGIN', ''],
      ['  rv_net = :iv_price * ( 100 - :iv_percent ) / 100;', 'Assign the result to the name after `RETURNS`.'], ['END;', ''], ['', ''],
      ["SELECT book_title, price, net_price( price, 10 ) AS net\n  FROM zd3_order_00\n WHERE client = '100';", 'The function works inside the statement, once for each row.']],
    out: { title: 'Result', head: ['BOOK_TITLE', 'PRICE', 'NET'], rows: S.orders.map(o => [o.title, m(o.price), m(o.price * .9)]), num: [1, 2] } });
  C('d5-table', { ...T, title: 'A table function', object: 'ORDERS_OF',
    segs: [
      ['CREATE FUNCTION orders_of ( iv_client   NVARCHAR( 3 ),\n                             iv_customer NVARCHAR( 4 ) )', 'Input parameters only.'],
      ['  RETURNS TABLE ( order_id NVARCHAR( 6 ),\n                  amount   DECIMAL( 15, 2 ) )', 'It returns rows. You must list the columns.'],
      ['  LANGUAGE SQLSCRIPT AS\nBEGIN', ''],
      ['  RETURN SELECT order_id,\n                CAST( quantity * price AS DECIMAL( 15, 2 ) ) AS amount\n           FROM zd3_order_00\n          WHERE client = :iv_client\n            AND customer_id = :iv_customer;', '`RETURN` hands over the rows.'], ['END;', ''], ['', ''],
      ["SELECT * FROM orders_of( '100', '0001' ) ORDER BY order_id;", 'You use it after `FROM`, like a table with parameters.']],
    out: { title: 'Result', head: ['ORDER_ID', 'AMOUNT'], rows: S.orders.filter(o => o.cust === '0001').map(o => [o.id, m(S.amount(o))]), num: [1] } });

  /* ---------- 4. AMDP ---------- */
  C('d5-amdp', { title: 'AMDP class: sales per customer', lang: 'abap', object: 'zcl_d5_sales_00', topic: 'day5/amdp', level: 'Advanced', run: 'Write it in ADT, because AMDP classes cannot be edited in SE24 or SE80. Activate with Ctrl+F3. The class has no main method, so F9 does not run it. The next class calls it.',
    intro: 'One class, one method. The definition is ABAP, the body of the method is SQLScript.',
    segs: [
      ['CLASS zcl_d5_sales_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.', 'A normal global class. AMDP does not work in local classes.'],
      ['    INTERFACES if_amdp_marker_hdb.', '**Marker interface.** It has no methods. It only tells ABAP that this class can contain methods for the SAP HANA database.'],
      ['    TYPES: BEGIN OF ty_sales,\n             customer_id TYPE zd3_order_00-customer_id,\n             orders      TYPE i,\n             total       TYPE p LENGTH 8 DECIMALS 2,\n           END OF ty_sales,\n           tt_sales TYPE STANDARD TABLE OF ty_sales WITH EMPTY KEY.', 'The structure of one result row, and a table of such rows. Only simple fields are allowed in the row.'],
      ['    CLASS-METHODS get_sales', 'A static method, so the caller needs no object.'],
      ['      IMPORTING VALUE(iv_client) TYPE mandt', '**The client** goes in as a parameter. `VALUE( )` means pass by value. It is a must, because the data travels to the database. The name `client` is reserved, so we use `iv_client`.'],
      ['      EXPORTING VALUE(et_sales)  TYPE tt_sales', 'The result comes back with `EXPORTING`. An AMDP procedure cannot have a `RETURNING` parameter.'],
      ['      RAISING   cx_amdp_error.', 'Lets the caller catch an error of the database.'],
      ['ENDCLASS.', ''], ['', ''],
      ['CLASS zcl_d5_sales_00 IMPLEMENTATION.', ''],
      ['  METHOD get_sales BY DATABASE PROCEDURE', '**This makes it an AMDP method.** The body becomes a database procedure.'],
      ['                   FOR HDB LANGUAGE SQLSCRIPT', 'For the SAP HANA database, written in SQLScript.'],
      ['                   OPTIONS READ-ONLY', 'The method only reads. ABAP for Cloud Development requires this.'],
      ['                   USING zd3_order_00.', 'Every table, view or AMDP method that the body uses must be listed here. The period ends the ABAP part.'],
      ['    et_sales = SELECT customer_id,', '**SQLScript starts here.** The result goes to the output parameter.'],
      ['                      CAST( COUNT( * ) AS INTEGER ) AS orders,\n                      CAST( SUM( quantity * price ) AS DECIMAL( 15, 2 ) ) AS total', 'Same order of columns as in `ty_sales`. `CAST` gives them the types that ABAP expects.'],
      ['                 FROM zd3_order_00', 'The table from `USING`.'],
      ['                WHERE client = :iv_client', '**Never forget this line.** ABAP SQL filters the client for you. SQLScript does not. The colon reads the value of the parameter.'],
      ["                  AND order_status <> 'C'\n                GROUP BY customer_id\n                ORDER BY customer_id;", 'No cancelled orders, one row for each customer. A semicolon ends the statement, not a period.'],
      ['  ENDMETHOD.\nENDCLASS.', 'Back in ABAP.']] });
  C('d5-call', { title: 'Call the AMDP from a class', lang: 'abap', object: 'zcl_d5_salesrun_00', topic: 'day5/amdp', level: 'Intermediate', run: RUN,
    segs: [...cls('zcl_d5_salesrun_00', 'It calls the AMDP and prints the rows.'),
      ['    TRY.', 'The call can fail in the database, so we prepare for an exception.'],
      ['        zcl_d5_sales_00=>get_sales(', 'It looks like the call of any static method. The caller does not see that SAP HANA does the work.'],
      ['          EXPORTING iv_client = sy-mandt', '`sy-mandt` is the client you are logged on to.'],
      ['          IMPORTING et_sales  = DATA(sales) ).', 'The rows arrive in the internal table `sales`.'], ['', ''],
      ['        LOOP AT sales INTO DATA(row).\n          out->write( |{ row-customer_id }: { row-orders } orders, total { row-total }| ).\n        ENDLOOP.', 'From here on it is normal ABAP.'], ['', ''],
      ['      CATCH cx_amdp_error INTO DATA(error).\n        out->write( error->get_text( ) ).\n    ENDTRY.', 'Shows the message of the database if something goes wrong.'], END],
    out: sales.map(r => `${r.id}: ${r.orders} orders, total ${m(r.amount)}`).join('\n') });
  C('d5-script', { title: 'AMDP with table variables and IF', lang: 'abap', object: 'zcl_d5_bigcust_00', topic: 'day5/amdp', level: 'Advanced', run: 'Activate with Ctrl+F3. Call it like the first class, for example with `iv_client = sy-mandt` and `iv_minimum = 1000`.',
    intro: 'The SQLScript block from the lesson before, now inside a method. This is how you practise SQLScript without a database user.',
    segs: [
      ['CLASS zcl_d5_bigcust_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_amdp_marker_hdb.\n    TYPES ty_amount TYPE p LENGTH 8 DECIMALS 2.', 'The marker interface and a type for amounts.'],
      ['    TYPES: BEGIN OF ty_big,\n             customer_id TYPE zd3_order_00-customer_id,\n             total       TYPE ty_amount,\n           END OF ty_big,\n           tt_big TYPE STANDARD TABLE OF ty_big WITH EMPTY KEY.', 'The row and the table of the result.'],
      ['    CLASS-METHODS get_big_customers\n      IMPORTING VALUE(iv_client)  TYPE mandt\n                VALUE(iv_minimum) TYPE ty_amount\n      EXPORTING VALUE(et_big)     TYPE tt_big\n      RAISING   cx_amdp_error.\nENDCLASS.', 'Client and minimum go in, rows come out.'], ['', ''],
      ['CLASS zcl_d5_bigcust_00 IMPLEMENTATION.\n  METHOD get_big_customers BY DATABASE PROCEDURE\n                           FOR HDB LANGUAGE SQLSCRIPT\n                           OPTIONS READ-ONLY\n                           USING zd3_order_00.', 'The switch from ABAP to SQLScript.'],
      ["    lt_sales = SELECT customer_id,\n                      CAST( SUM( quantity * price ) AS DECIMAL( 15, 2 ) ) AS total\n                 FROM zd3_order_00\n                WHERE client = :iv_client\n                  AND order_status <> 'C'\n                GROUP BY customer_id;", 'Step 1: all totals into a table variable.'], ['', ''],
      ['    IF :iv_minimum > 0 THEN', 'Step 2: a decision. SQLScript writes `THEN` and `END IF`.'],
      ['      et_big = SELECT customer_id, total\n                 FROM :lt_sales\n                WHERE total >= :iv_minimum;', 'Reads the table variable with a colon in front.'],
      ['    ELSE\n      et_big = SELECT customer_id, total FROM :lt_sales;\n    END IF;', 'Without a minimum all customers are returned.'], END] });

  /* ---------- 5. CDS table function ---------- */
  C('d5-tf', { title: 'CDS table function', lang: 'cds', object: 'ZD5_TF_CUSTBOOKS_00', topic: 'day5/tablefunction', level: 'Advanced', run: 'Create it as a data definition and activate it with Ctrl+F3. ADT warns that the method does not exist yet. You can preview the data only after the class is active too.',
    segs: [
      ["@EndUserText.label: 'Customers with their books'\n@AccessControl.authorizationCheck: #NOT_REQUIRED", 'A label, and no access control in the training.'],
      ['@ClientHandling.type: #CLIENT_DEPENDENT', 'The function returns data of one client. This is also the default.'],
      ['define table function ZD5_TF_CUSTBOOKS_00', 'A CDS entity without a `select`. The rows come from a method.'],
      ['  with parameters\n    @Environment.systemField: #CLIENT\n    p_client : abap.clnt', 'ABAP SQL fills this parameter with the current client by itself.'],
      ['  returns {\n    client        : abap.clnt;', 'In a client-dependent function the first column must be the client. A `SELECT` on the function does not show it.'],
      ['    customer_id   : abap.numc( 4 );\n    customer_name : abap.char( 40 );\n    total         : abap.dec( 15, 2 );\n    books         : abap.char( 200 );\n  }', 'The other columns. Here you use semicolons.'],
      ['  implemented by method\n    zcl_d5_custbooks_00=>get_data;', 'The class and the method that deliver the rows.']],
    out: { title: 'Data preview after both objects are active', head: ['CUSTOMER_ID', 'CUSTOMER_NAME', 'TOTAL', 'BOOKS'], rows: D5.custBooks().map(r => [r.id, r.name, m(r.amount), r.books]), num: [2] } });
  C('d5-tfclass', { title: 'The AMDP method of the table function', lang: 'abap', object: 'zcl_d5_custbooks_00', topic: 'day5/tablefunction', level: 'Advanced', run: 'Create it after the table function is active. Then activate the class with Ctrl+F3.',
    segs: [
      ['CLASS zcl_d5_custbooks_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_amdp_marker_hdb.', 'The same marker interface as before.'],
      ['    CLASS-METHODS get_data\n      FOR TABLE FUNCTION zd5_tf_custbooks_00.\nENDCLASS.', 'No parameters here. They come from the table function. The method must be static and public.'], ['', ''],
      ['CLASS zcl_d5_custbooks_00 IMPLEMENTATION.\n  METHOD get_data BY DATABASE FUNCTION', '`FUNCTION` instead of `PROCEDURE`.'],
      ['                  FOR HDB LANGUAGE SQLSCRIPT\n                  OPTIONS READ-ONLY\n                  USING zd3_order_00 zd3_cust_00.', 'A function may only read. Two tables this time, separated by a space.'],
      ['    RETURN SELECT o.client,\n                  c.customer_id,\n                  c.customer_name,', 'A function hands over its rows with `RETURN`. The columns have the same order as in the table function.'],
      ['                  CAST( SUM( o.quantity * o.price ) AS DECIMAL( 15, 2 ) ) AS total,', 'The total of the customer.'],
      ["                  CAST( STRING_AGG( o.book_title, ', ' ORDER BY o.order_id )\n                        AS NVARCHAR( 200 ) ) AS books", '`STRING_AGG` joins the titles of a group into one text. The aggregate functions of a CDS view entity do not include it. This is why we use a table function here.'],
      ['             FROM zd3_order_00 AS o\n             INNER JOIN zd3_cust_00 AS c\n                ON c.client = o.client\n               AND c.customer_id = o.customer_id', 'The client belongs into the join condition too. SQLScript uses a period between alias and column.'],
      ["            WHERE o.client = :p_client\n              AND o.order_status <> 'C'\n            GROUP BY o.client, c.customer_id, c.customer_name;", 'The parameter `p_client` comes from the table function.'], END] });
  C('d5-tfcall', { title: 'Read the table function with ABAP SQL', lang: 'abap', object: 'zcl_d5_booksrun_00', topic: 'day5/tablefunction', level: 'Intermediate', run: RUN, needsCds: true,
    segs: [...cls('zcl_d5_booksrun_00', 'It reads the table function.'),
      ['    SELECT FROM zd5_tf_custbooks_00', 'Looks like a table. No client parameter, ABAP SQL fills it.'],
      ['      FIELDS customer_id, customer_name, total, books\n      ORDER BY customer_id\n      INTO TABLE @DATA(customers).', 'Choose columns, sort, and use `WHERE` or a join as with any view.'],
      ['    LOOP AT customers INTO DATA(row).\n      out->write( |{ row-customer_id } { row-customer_name WIDTH = 6 } { row-total WIDTH = 8 }  { row-books }| ).\n    ENDLOOP.', 'One line for each customer.'], END],
    out: D5.custBooks().map(r => `${r.id} ${pad(r.name, 6)} ${pad(m(r.amount), 8)}  ${r.books}`).join('\n') });

  /* ---------- tables and fill classes for the two tasks ---------- */
  const tab = (id, title, object, topic, fields) => C(id, { title, lang: 'ddl', object, topic, level: 'Fundamental', run: 'In ADT: New, Database Table. Paste, then activate with Ctrl+F3.',
    segs: [[`@EndUserText.label : '${title}'`, 'The short text of the table.'],
      ['@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE\n@AbapCatalog.tableCategory : #TRANSPARENT\n@AbapCatalog.deliveryClass : #A\n@AbapCatalog.dataMaintenance : #RESTRICTED', 'The usual settings for an application table.'],
      [`define table ${object.toLowerCase()} {`, 'The name of the table.'], ['  key client     : abap.clnt not null;', 'The client. ABAP SQL fills it for you. In SQLScript you must filter it yourself.'], ...fields, ['}', '']] });
  tab('d5-t-course', 'Short courses (Day 5)', 'ZD5_COURSE_00', 'day5/challenge', [['  key course_id  : abap.char(3) not null;', 'The key of a course, for example K01.'], ['  course_title   : abap.char(40);', 'The title of the course.']]);
  tab('d5-t-fee', 'Course fees (Day 5)', 'ZD5_FEE_00', 'day5/challenge', [['  key receipt_id : abap.numc(5) not null;', 'The number of the receipt.'], ['  course_id      : abap.char(3);', 'Points to the course.'], ['  student_name   : abap.char(40);', 'Who pays.'], ['  amount         : abap.dec(9,2);', 'The fee.'], ['  paid_on        : abap.dats;', 'The date of the receipt.'], ['  fee_status     : abap.char(1);', '`P` paid, `O` open, `R` refunded.']]);
  tab('d5-t-item', 'Stationery orders (Day 5)', 'ZD5_ITEMORD_00', 'day5/exam', [['  key order_no   : abap.numc(5) not null;', 'The order number.'], ['  item           : abap.char(40);', 'What was ordered.'], ['  quantity       : abap.int4;', 'How many pieces.'], ['  unit_price     : abap.dec(9,2);', 'The price of one piece.'], ['  order_date     : abap.dats;', 'The date of the order.'], ['  order_status   : abap.char(1);', '`O` open, `D` delivered, `C` cancelled.']]);
  const ins = (table, rows) => `    DELETE FROM ${table}.\n    INSERT ${table} FROM TABLE @( VALUE #(\n${rows.map(r => '      ( ' + r + ' )').join('\n')} ) ).`;
  const fill = (id, object, topic, parts) => C(id, { title: 'Fill the sample tables', lang: 'abap', object, topic, level: 'Fundamental', run: RUN,
    segs: [...cls(object, 'It writes the sample rows.'), ...parts.map(([t, rows]) => [ins(t, rows), `Empties \`${t.toUpperCase()}\` first, so that you can run the class again. Then it inserts ${rows.length} rows.`]),
      ['    COMMIT WORK.', 'Makes the changes permanent.'], ["    out->write( 'Sample data is ready' ).", 'A short message.'], END], out: 'Sample data is ready' });
  fill('d5-fill-fee', 'zcl_d5_fillfee_00', 'day5/challenge', [
    ['zd5_course_00', D5.courses.map(c => `course_id = '${c.id}' course_title = '${c.title}'`)],
    ['zd5_fee_00', D5.fees.map(f => `receipt_id = '${f.id}' course_id = '${f.course}' student_name = '${f.student}' amount = '${m(f.amount)}' paid_on = '${f.date}' fee_status = '${f.status}'`)]]);
  fill('d5-fill-item', 'zcl_d5_fillitem_00', 'day5/exam', [
    ['zd5_itemord_00', D5.items.map(o => `order_no = '${o.id}' item = '${o.item}' quantity = ${o.qty} unit_price = '${m(o.price)}' order_date = '${o.date}' order_status = '${o.status}'`)]]);
})();
