/* Day 6 code examples. Every segment is [code, explanation]. Solutions of the solo task and of the exam task are not here on purpose. */
(() => {
  const C = AV.registerCode, D4 = AV.d4, D5 = AV.d5, D6 = AV.d6, S = AV.shop, m = S.money, { pad } = D4;
  const RUN = 'Activate with Ctrl+F3, then run with F9 (Run As, ABAP Application (Console)).';
  const F8 = 'Activate with Ctrl+F3, then press F8 for the data preview.';
  const cls = (name, what) => [
    [`CLASS ${name} DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.\nENDCLASS.`, `A class that ADT runs with F9. ${what}`], ['', ''],
    [`CLASS ${name} IMPLEMENTATION.\n  METHOD if_oo_adt_classrun~main.`, 'The code that runs starts here.']];
  const END = ['  ENDMETHOD.\nENDCLASS.', 'End of the method and of the class.'];
  const AUTH = ['@AccessControl.authorizationCheck: #NOT_REQUIRED', 'No access control in the training.'];

  /* ---------- 1. methods and exceptions ---------- */
  C('d6-exc', { title: 'Your own exception class', lang: 'abap', object: 'zcx_d6_price_00', topic: 'day6/methods', level: 'Intermediate', run: 'In ADT choose New, ABAP Class and enter the superclass `CX_STATIC_CHECK`. Replace the generated code and activate with Ctrl+F3.',
    intro: 'Names of exception classes start with `ZCX_`. This one only carries a text.',
    segs: [
      ['CLASS zcx_d6_price_00 DEFINITION PUBLIC', 'A global class, so that every program can catch it.'],
      ['  INHERITING FROM cx_static_check', '**This line makes it an exception class.** With this superclass the syntax check reminds the caller to handle the error.'],
      ['  FINAL CREATE PUBLIC.\n  PUBLIC SECTION.', ''],
      ['    METHODS if_message~get_text REDEFINITION.\nENDCLASS.', 'Every exception has the method `get_text`. Here we give it our own text.'], ['', ''],
      ['CLASS zcx_d6_price_00 IMPLEMENTATION.\n  METHOD if_message~get_text.', ''],
      ['    result = `The price must not be negative`.', '`result` is the returning parameter of `get_text`. In real projects the text comes from a message class, so that it can be translated.'], END] });
  C('d6-price', { title: 'The discount methods', lang: 'abap', object: 'zcl_d6_price_00', topic: 'day6/methods', level: 'Intermediate', run: 'Activate with Ctrl+F3. The class has no main method. The next class calls it.',
    intro: 'Two methods for the same calculation, so that you can compare `RETURNING` and `EXPORTING`.',
    segs: [
      ['CLASS zcl_d6_price_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    TYPES ty_amount TYPE p LENGTH 8 DECIMALS 2.', 'A type for amounts with two decimals.'], ['', ''],
      ['    METHODS discount\n      IMPORTING iv_price        TYPE ty_amount', '**IMPORTING:** the method receives this value. The prefix `iv_` means importing value.'],
      ['                iv_percent      TYPE i DEFAULT 10', 'With `DEFAULT` the caller may leave it out. Then the method uses 10.'],
      ['      RETURNING VALUE(rv_price) TYPE ty_amount', '**RETURNING:** exactly one result. It is always passed by value, so `VALUE( )` is a must.'],
      ['      RAISING   zcx_d6_price_00.', '**RAISING:** tells every caller that this error can happen.'], ['', ''],
      ['    METHODS split\n      IMPORTING iv_price    TYPE ty_amount\n                iv_percent  TYPE i DEFAULT 10', 'The same input.'],
      ['      EXPORTING ev_discount TYPE ty_amount\n                ev_to_pay   TYPE ty_amount', '**EXPORTING:** one or more results.'],
      ['      RAISING   zcx_d6_price_00.\nENDCLASS.', ''], ['', ''],
      ['CLASS zcl_d6_price_00 IMPLEMENTATION.\n  METHOD discount.', ''],
      ['    IF iv_price < 0.\n      RAISE EXCEPTION NEW zcx_d6_price_00( ).\n    ENDIF.', 'Check the input first. `RAISE EXCEPTION` leaves the method at once. The lines below do not run, and `rv_price` is not returned.'],
      ['    rv_price = iv_price * ( 100 - iv_percent ) / 100.\n  ENDMETHOD.', 'The normal case. The value of `rv_price` at the end of the method is the result.'], ['', ''],
      ['  METHOD split.', ''], ['    ev_to_pay   = discount( iv_price = iv_price iv_percent = iv_percent ).', 'One method calls the other. If `discount` raises the exception, `split` passes it on, because it declares it too.'],
      ['    ev_discount = iv_price - ev_to_pay.', 'The second result.'], END] });
  C('d6-pricerun', { title: 'Call with good and bad input', lang: 'abap', object: 'zcl_d6_pricerun_00', topic: 'day6/methods', level: 'Intermediate', run: RUN,
    segs: [...cls('zcl_d6_pricerun_00', 'It calls both methods.'),
      ['    DATA(calc) = NEW zcl_d6_price_00( ).', 'The methods are instance methods, so we need an object.'], ['', ''],
      ['    TRY.', 'Everything between `TRY` and `CATCH` is watched.'],
      ["        out->write( |20 percent off: { calc->discount( iv_price = '500.00' iv_percent = 20 ) }| ).", 'A method with `RETURNING` can stand inside an expression.'],
      ["        out->write( |10 percent off: { calc->discount( '500.00' ) }| ).", '`iv_percent` is left out, so the default counts. With only one value you do not have to write its name.'], ['', ''],
      ["        calc->split( EXPORTING iv_price    = '500.00'\n                               iv_percent  = 20\n                     IMPORTING ev_discount = DATA(discount)\n                               ev_to_pay   = DATA(to_pay) ).", 'With two results the call is its own statement. The words change sides: the caller **exports** what the method **imports**.'],
      ['        out->write( |Discount { discount }, to pay { to_pay }| ).', ''], ['', ''],
      ["        out->write( |{ calc->discount( '-50.00' ) }| ).", 'Bad input. The method raises the exception, and ABAP jumps to `CATCH`.'],
      ["        out->write( 'This line never runs' ).", 'It is skipped.'],
      ['      CATCH zcx_d6_price_00 INTO DATA(error).', 'Runs only if the exception was raised. `error` is the exception object.'],
      ['        out->write( |Error: { error->get_text( ) }| ).\n    ENDTRY.', 'Shows our own text.'], ['', ''],
      ["    out->write( 'The program goes on' ).", 'The error was handled, so the program does not stop.'], END],
    out: '20 percent off: 400.00\n10 percent off: 450.00\nDiscount 100.00, to pay 400.00\nError: The price must not be negative\nThe program goes on' });

  /* ---------- 2. parameters of an AMDP ---------- */
  C('d6-dates', { title: 'Give every order its own date', lang: 'abap', object: 'zcl_d6_dates_00', topic: 'day6/parameters', level: 'Fundamental', run: RUN + ' To get the old data back, run `ZCL_D3_FILL_00` again.',
    segs: [...cls('zcl_d6_dates_00', 'It changes the date of the six orders.'),
      ["    DATA days TYPE STANDARD TABLE OF zd3_order_00 WITH EMPTY KEY.", 'An internal table for the numbers and the new dates.'],
      [`    days = VALUE #(\n${Object.entries(D6.dates).map(([k, d]) => `      ( order_id = '${k}' order_date = '${d}' )`).join('\n')} ).`, 'One line for each order.'],
      ['    LOOP AT days INTO DATA(day).\n      UPDATE zd3_order_00\n        SET order_date = @day-order_date\n        WHERE order_id = @day-order_id.\n    ENDLOOP.', 'Changes only the date, nothing else.'],
      ["    COMMIT WORK.\n    out->write( 'Order dates are changed' ).", 'Makes the change permanent.'], END], out: 'Order dates are changed' });
  const sales = D6.sales(D6.from);
  C('d6-amdp', { title: 'The AMDP with a date parameter', lang: 'abap', object: 'zcl_d6_sales_00', topic: 'day6/parameters', level: 'Advanced', run: 'Activate with Ctrl+F3. The next class calls it.',
    intro: 'This is the class of Day 5 with two additions: a date goes in, and the number of orders comes out.',
    segs: [
      ['CLASS zcl_d6_sales_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_amdp_marker_hdb.', 'The marker interface, as before.'],
      ['    TYPES: BEGIN OF ty_sales,\n             customer_id TYPE zd3_order_00-customer_id,\n             orders      TYPE i,\n             total       TYPE p LENGTH 8 DECIMALS 2,\n           END OF ty_sales,\n           tt_sales TYPE STANDARD TABLE OF ty_sales WITH EMPTY KEY.', 'The row and the table of the result.'],
      ['    CLASS-METHODS get_sales\n      IMPORTING VALUE(iv_client) TYPE mandt', 'The client, as yesterday.'],
      ["                VALUE(iv_from)   TYPE d DEFAULT '20000101'", '**New.** Only orders from this day on. `DEFAULT` makes the parameter optional, so old callers still work. In an AMDP the default must be a literal or a constant.'],
      ['      EXPORTING VALUE(et_sales)  TYPE tt_sales', 'The rows.'],
      ['                VALUE(ev_orders) TYPE i', '**New.** A second result: the number of orders in total.'],
      ['      RAISING   cx_amdp_error.\nENDCLASS.', 'Without this line the caller cannot catch the error.'], ['', ''],
      ['CLASS zcl_d6_sales_00 IMPLEMENTATION.\n  METHOD get_sales BY DATABASE PROCEDURE\n                   FOR HDB LANGUAGE SQLSCRIPT\n                   OPTIONS READ-ONLY\n                   USING zd3_order_00.', 'From here on SQLScript.'],
      ["    lt_orders = SELECT customer_id, quantity, price\n                  FROM zd3_order_00\n                 WHERE client = :iv_client\n                   AND order_date >= :iv_from", '**The new condition.** A date of the type `d` arrives as text in the form YYYYMMDD. In this form `>=` compares dates correctly.'],
      ["                   AND order_status <> 'C';", 'No cancelled orders. The rows stay in a table variable, because we need them twice.'], ['', ''],
      ['    et_sales = SELECT customer_id,\n                      CAST( COUNT( * ) AS INTEGER ) AS orders,\n                      CAST( SUM( quantity * price ) AS DECIMAL( 15, 2 ) ) AS total\n                 FROM :lt_orders\n                GROUP BY customer_id\n                ORDER BY customer_id;', 'First result: a table. You assign a whole `SELECT`.'],
      ['    SELECT COUNT( * ) INTO ev_orders FROM :lt_orders;', 'Second result: a single value. You use `SELECT ... INTO`.'], END] });
  C('d6-amdprun', { title: 'Call it with and without the date', lang: 'abap', object: 'zcl_d6_salesrun_00', topic: 'day6/parameters', level: 'Intermediate', run: RUN,
    segs: [...cls('zcl_d6_salesrun_00', 'It calls the AMDP twice.'),
      ['    TRY.\n        zcl_d6_sales_00=>get_sales(\n          EXPORTING iv_client = sy-mandt', 'First call. The date is left out, so the default counts.'],
      ['          IMPORTING ev_orders = DATA(all_orders) ).', 'You may leave out results that you do not need.'],
      ['        out->write( |All orders: { all_orders }| ).', ''], ['', ''],
      [`        zcl_d6_sales_00=>get_sales(\n          EXPORTING iv_client = sy-mandt\n                    iv_from   = '${D6.from}'`, 'Second call with a date. Eight digits: year, month, day.'],
      ['          IMPORTING et_sales  = DATA(sales)\n                    ev_orders = DATA(orders) ).', 'Both results.'],
      ['        out->write( |Orders since 15 December: { orders }| ).\n        LOOP AT sales INTO DATA(row).\n          out->write( |{ row-customer_id }: { row-orders } orders, total { row-total }| ).\n        ENDLOOP.', 'Normal ABAP again.'],
      ['      CATCH cx_amdp_error INTO DATA(error).\n        out->write( error->get_text( ) ).\n    ENDTRY.', 'The next lesson shows what can arrive here.'], END],
    out: [`All orders: ${D4.sum(D6.sales(), r => r.orders)}`, `Orders since 15 December: ${D4.sum(sales, r => r.orders)}`, ...sales.map(r => `${r.id}: ${r.orders} orders, total ${m(r.amount)}`)].join('\n') });

  /* ---------- 3. error handling ---------- */
  C('d6-average', { title: 'An AMDP that reports its own error', lang: 'abap', object: 'zcl_d6_average_00', topic: 'day6/errors', level: 'Advanced', run: 'Activate with Ctrl+F3. The next class calls it.',
    intro: 'The average of an order. If there are no orders, a division by zero would follow. The method checks this and reports a clear error.',
    segs: [
      ['CLASS zcl_d6_average_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_amdp_marker_hdb.\n    TYPES ty_amount TYPE p LENGTH 8 DECIMALS 2.', ''],
      ['    CLASS-METHODS get_average\n      IMPORTING VALUE(iv_client)  TYPE mandt\n                VALUE(iv_from)    TYPE d\n      EXPORTING VALUE(ev_average) TYPE ty_amount\n      RAISING   cx_amdp_error.\nENDCLASS.', '`RAISING` may contain only exception classes of AMDP. Your own class `ZCX_D6_PRICE_00` is not allowed here.'], ['', ''],
      ['CLASS zcl_d6_average_00 IMPLEMENTATION.\n  METHOD get_average BY DATABASE PROCEDURE\n                     FOR HDB LANGUAGE SQLSCRIPT\n                     OPTIONS READ-ONLY\n                     USING zd3_order_00.', ''],
      ['    DECLARE lv_orders INTEGER;\n    DECLARE lv_total  DECIMAL( 15, 2 );', 'Two variables of SQLScript. They come first.'],
      ['    DECLARE no_orders CONDITION FOR SQL_ERROR_CODE 10001;', 'Gives our own error a name. Your own codes are between 10000 and 19999.'], ['', ''],
      ["    SELECT COUNT( * ), IFNULL( SUM( quantity * price ), 0 )\n      INTO lv_orders, lv_total\n      FROM zd3_order_00\n     WHERE client = :iv_client\n       AND order_date >= :iv_from\n       AND order_status <> 'C';", 'Counts and adds up in one step.'], ['', ''],
      ["    IF :lv_orders = 0 THEN\n      SIGNAL no_orders SET MESSAGE_TEXT = 'No orders since this date';\n    END IF;", '`SIGNAL` raises the error and ends the procedure, like `RAISE EXCEPTION` in ABAP.'],
      ['    ev_average = CAST( :lv_total / :lv_orders AS DECIMAL( 15, 2 ) );', 'Safe now, because the number is never zero here.'], END] });
  const act = D6.orders.filter(o => o.status !== 'C');
  C('d6-averagerun', { title: 'Catch the error in ABAP', lang: 'abap', object: 'zcl_d6_averagerun_00', topic: 'day6/errors', level: 'Intermediate', run: RUN,
    segs: [...cls('zcl_d6_averagerun_00', 'The second call fails on purpose.'),
      ["    DATA dates TYPE STANDARD TABLE OF d WITH EMPTY KEY.\n    dates = VALUE #( ( '20261201' ) ( '20991231' ) ).", 'A good date, and a date far in the future without any order.'],
      ['    LOOP AT dates INTO DATA(date).\n      TRY.', '`TRY` is inside the loop. After an error the loop goes on with the next date.'],
      ['          zcl_d6_average_00=>get_average(\n            EXPORTING iv_client  = sy-mandt\n                      iv_from    = date\n            IMPORTING ev_average = DATA(average) ).\n          out->write( |Average since { date }: { average }| ).', 'The normal case.'],
      ['        CATCH cx_amdp_execution_failed INTO DATA(failed).\n          out->write( |No result for { date }| ).\n          out->write( failed->get_text( ) ).', 'The special case first: the procedure started, but an error happened while it ran. The text contains the message of the database.'],
      ['        CATCH cx_amdp_error INTO DATA(error).\n          out->write( error->get_text( ) ).', 'The general case second. It catches every other AMDP error.'],
      ['      ENDTRY.\n    ENDLOOP.', ''], END],
    out: `Average since 20261201: ${m(D4.sum(act, S.amount) / act.length)}\nNo result for 20991231\n(message of the database with the text: No orders since this date)` });
  C('d6-handler', { title: 'Handle the error inside SQLScript', lang: 'sql', object: 'Body of an AMDP method', topic: 'day6/errors', level: 'Advanced', run: 'Use it in the body of an AMDP method with two more output parameters, `ev_code` of the type `i` and `ev_text` of the type `string`.',
    intro: 'Another way: the procedure does not fail. It returns a code and a text instead.',
    segs: [
      ['DECLARE EXIT HANDLER FOR SQLEXCEPTION', '**Exit handler.** It waits for any SQL error in this procedure. It stands after the variables and before the other statements.'],
      ['BEGIN\n  ev_average = 0;\n  ev_code    = ::SQL_ERROR_CODE;\n  ev_text    = ::SQL_ERROR_MESSAGE;\nEND;', 'The two values with the double colon describe the error. After the handler the procedure ends normally.'], ['', ''],
      ['ev_code = 0;', 'Zero means: no error.'],
      ["SELECT CAST( SUM( quantity * price ) / COUNT( * ) AS DECIMAL( 15, 2 ) )\n  INTO ev_average\n  FROM zd3_order_00\n WHERE client = :iv_client\n   AND order_status <> 'C';", 'If something goes wrong here, the handler takes over.']] });

  /* ---------- 4. consuming AMDP ---------- */
  C('d6-view', { title: 'A table function in a CDS view', lang: 'cds', object: 'ZD6_I_CUSTBOOKS_00', topic: 'day6/consume', level: 'Advanced', run: F8 + ' The table function of Day 5 and its class must be active.',
    intro: 'The source is the table function of Day 5. The view adds the city and gives readable names.',
    segs: [
      AUTH, ["@EndUserText.label: 'Customers with their books'", 'The label.'],
      ['define view entity ZD6_I_CUSTBOOKS_00\n  as select from ZD5_TF_CUSTBOOKS_00( p_client : $session.client ) as Sales', '**The table function stands where a table would stand.** In CDS you must fill the client parameter yourself. `$session.client` is the current client. Parameters use a colon here.'],
      ['    inner join   zd3_cust_00 as Cust\n      on Cust.customer_id = Sales.customer_id', 'You can join it like any other source. ABAP compares the client for you.'], ['{', ''],
      ['  key Sales.customer_id   as CustomerId,\n      Sales.customer_name as CustomerName,\n      Cust.city           as City,\n      Sales.total         as Total,\n      Sales.books         as Books', 'Good names for the users of the view.'], ['}', '']],
    out: { head: ['CustomerId', 'CustomerName', 'City', 'Total', 'Books'], rows: D5.custBooks().map(r => [r.id, r.name, r.city, m(r.amount), r.books]), num: [3] } });
  C('d6-tf', { title: 'A table function with a date', lang: 'cds', object: 'ZD6_TF_SALES_00', topic: 'day6/consume', level: 'Advanced', run: 'Activate it first. Then create the class.',
    segs: [
      AUTH, ["@EndUserText.label: 'Sales since a date'\n@ClientHandling.type: #CLIENT_DEPENDENT", 'The function returns data of one client.'],
      ['define table function ZD6_TF_SALES_00\n  with parameters\n    @Environment.systemField: #CLIENT\n    p_client : abap.clnt,', 'ABAP SQL fills this one. CDS does not.'],
      ['    p_from   : abap.dats', '**Our own parameter.** In CDS every parameter must be filled. There is no `OPTIONAL` and no `DEFAULT`.'],
      ['  returns {\n    client      : abap.clnt;\n    customer_id : abap.numc( 4 );\n    orders      : abap.int4;\n    total       : abap.dec( 15, 2 );\n  }', 'The client comes first, then the columns.'],
      ['  implemented by method\n    zcl_d6_tfsales_00=>get_data;', 'The method that delivers the rows.']] });
  C('d6-tfclass', { title: 'The method behind it', lang: 'abap', object: 'zcl_d6_tfsales_00', topic: 'day6/consume', level: 'Advanced', run: 'Activate with Ctrl+F3 after the table function is active.',
    segs: [
      ['CLASS zcl_d6_tfsales_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_amdp_marker_hdb.\n    CLASS-METHODS get_data\n      FOR TABLE FUNCTION zd6_tf_sales_00.\nENDCLASS.', 'No parameters in the class. They come from the table function.'], ['', ''],
      ['CLASS zcl_d6_tfsales_00 IMPLEMENTATION.\n  METHOD get_data BY DATABASE FUNCTION\n                  FOR HDB LANGUAGE SQLSCRIPT\n                  OPTIONS READ-ONLY\n                  USING zd3_order_00.', ''],
      ["    RETURN SELECT client,\n                  customer_id,\n                  CAST( COUNT( * ) AS INTEGER ) AS orders,\n                  CAST( SUM( quantity * price ) AS DECIMAL( 15, 2 ) ) AS total\n             FROM zd3_order_00\n            WHERE client = :p_client\n              AND order_date >= :p_from\n              AND order_status <> 'C'\n            GROUP BY client, customer_id;", 'Both parameters are used with a colon. The client is also a column of the result.'], END] });
  C('d6-tfview', { title: 'A view that passes the date on', lang: 'cds', object: 'ZD6_I_SALESFROM_00', topic: 'day6/consume', level: 'Advanced', run: F8 + ' ADT asks for the date.',
    segs: [
      AUTH, ["@EndUserText.label: 'Sales since a date'", 'The label.'],
      ['define view entity ZD6_I_SALESFROM_00\n  with parameters\n    p_from : abap.dats', 'The view has its own parameter.'],
      ['  as select from ZD6_TF_SALES_00( p_client : $session.client,\n                                  p_from   : $parameters.p_from ) as Sales', 'It hands the value over to the table function. `$parameters` reads a parameter of this view.'],
      ['    inner join   zd3_cust_00 as Cust\n      on Cust.customer_id = Sales.customer_id\n{\n  key Sales.customer_id  as CustomerId,\n      Cust.customer_name as CustomerName,\n      Sales.orders       as Orders,\n      Sales.total        as Total\n}', 'The name of the customer comes from the table.']],
    out: { title: `Data preview with the date ${D6.from}`, head: ['CustomerId', 'CustomerName', 'Orders', 'Total'], rows: sales.map(r => [r.id, r.name, String(r.orders), m(r.amount)]), num: [2, 3] } });
  C('d6-tfread', { title: 'Read the view in ABAP', lang: 'abap', object: 'zcl_d6_viewrun_00', topic: 'day6/consume', level: 'Intermediate', run: RUN, needsCds: true,
    segs: [...cls('zcl_d6_viewrun_00', 'It reads the view for one date.'),
      [`    DATA from TYPE d VALUE '${D6.from}'.`, 'The date that we want.'],
      ['    SELECT FROM zd6_i_salesfrom_00( p_from = @from )', 'ABAP SQL writes an equals sign and `@` in front of the variable. Nobody sees that SQLScript works behind the view.'],
      ['      FIELDS CustomerName, Orders, Total\n      ORDER BY Total DESCENDING\n      INTO TABLE @DATA(rows).', 'Sort here, because a view has no order.'],
      ['    LOOP AT rows INTO DATA(row).\n      out->write( |{ row-CustomerName WIDTH = 6 } { row-Orders } { row-Total }| ).\n    ENDLOOP.', ''], END],
    out: sales.slice().sort((a, b) => b.amount - a.amount).map(r => `${pad(r.name, 6)} ${r.orders} ${m(r.amount)}`).join('\n') });

  /* ---------- 5. hierarchy ---------- */
  const lvl = id => { const n = D4.tree.find(x => x.id === id); return n.parent ? lvl(n.parent) + 1 : 1; };
  const walk = p => D4.tree.filter(n => n.parent === p).sort((a, b) => a.id < b.id ? -1 : 1).flatMap(n => [n, ...walk(n.id)]);
  C('d6-tree', { title: 'A hierarchy query in an AMDP', lang: 'abap', object: 'zcl_d6_tree_00', topic: 'day6/hierarchy', level: 'Advanced', run: 'Activate with Ctrl+F3. It reads the table `ZD4_BOOKTREE_00` of Day 4.',
    segs: [
      ['CLASS zcl_d6_tree_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_amdp_marker_hdb.\n    TYPES: BEGIN OF ty_node,\n             tree_rank  TYPE i,\n             tree_level TYPE i,\n             node_name  TYPE zd4_booktree_00-node_name,\n           END OF ty_node,\n           tt_node TYPE STANDARD TABLE OF ty_node WITH EMPTY KEY.', 'Position in the tree, level and text.'],
      ['    CLASS-METHODS get_tree\n      IMPORTING VALUE(iv_client) TYPE mandt\n      EXPORTING VALUE(et_node)   TYPE tt_node\n      RAISING   cx_amdp_error.\nENDCLASS.', ''], ['', ''],
      ['CLASS zcl_d6_tree_00 IMPLEMENTATION.\n  METHOD get_tree BY DATABASE PROCEDURE\n                  FOR HDB LANGUAGE SQLSCRIPT\n                  OPTIONS READ-ONLY\n                  USING zd4_booktree_00.', ''],
      ['    et_node = SELECT CAST( hierarchy_rank AS INTEGER )  AS tree_rank,\n                     CAST( hierarchy_level AS INTEGER ) AS tree_level,\n                     node_name', '`hierarchy_rank` and `hierarchy_level` are not in the table. The hierarchy function calculates them.'],
      ['                FROM HIERARCHY(', 'The function that turns rows into a tree.'],
      ['                       SOURCE ( SELECT node_id, parent_id, node_name\n                                  FROM zd4_booktree_00\n                                 WHERE client = :iv_client )', '**The source.** The two columns must have the names `NODE_ID` and `PARENT_ID`. Use `AS` if yours are different.'],
      ["                       START WHERE parent_id = ''", '**The top.** Without this line the function looks for rows where the parent is null. An empty ABAP field is not null.'],
      ['                       SIBLING ORDER BY node_id )', 'The order of nodes with the same parent.'],
      ['               ORDER BY hierarchy_rank;', 'Shows the tree from top to bottom.'], END] });
  C('d6-treerun', { title: 'Print the tree', lang: 'abap', object: 'zcl_d6_treerun_00', topic: 'day6/hierarchy', level: 'Intermediate', run: RUN,
    segs: [...cls('zcl_d6_treerun_00', 'It prints the tree.'),
      ['    TRY.\n        zcl_d6_tree_00=>get_tree( EXPORTING iv_client = sy-mandt\n                                  IMPORTING et_node   = DATA(nodes) ).', ''],
      ['        LOOP AT nodes INTO DATA(node).\n          out->write( |{ repeat( val = `  ` occ = node-tree_level - 1 ) }{ node-node_name }| ).\n        ENDLOOP.', 'Two spaces for each level.'],
      ['      CATCH cx_amdp_error INTO DATA(error).\n        out->write( error->get_text( ) ).\n    ENDTRY.', ''], END],
    out: walk('').map(n => '  '.repeat(lvl(n.id) - 1) + n.name).join('\n') });

  C('d6-modeled', { title: 'Totals for each node of a modeled hierarchy', lang: 'sql', object: 'SQL console of SAP HANA', topic: 'day6/hierarchy', level: 'Advanced', run: 'A pattern to read. It needs a cube with star join in SAP HANA and a database user.',
    intro: 'The names of the view and of the columns are examples.',
    segs: [['SELECT "BookGroupNode",', 'The **node column**. SAP HANA creates it for the hierarchy when SQL access is on.'], ['       SUM( "AMOUNT" ) AS "AMOUNT"', 'The measure of the cube. The total of a node contains all nodes below it.'], ['  FROM "CV_BOOKSALES"', 'The calculation view, used like a table.'], [' GROUP BY "BookGroupNode";', 'One row for each node.']] });

  /* ---------- solo task: receipts of another year ---------- */
  C('d6-fill-fee', { title: 'Add receipts of the year 2025', lang: 'abap', object: 'zcl_d6_morefees_00', topic: 'day6/challenge', level: 'Fundamental', run: RUN + ' Run `ZCL_D5_FILLFEE_00` first.',
    segs: [...cls('zcl_d6_morefees_00', 'It adds five receipts to the table of Day 5.'),
      ['    DATA fees TYPE STANDARD TABLE OF zd5_fee_00 WITH EMPTY KEY.', ''],
      [`    fees = VALUE #(\n${D6.moreFees.map(f => `      ( receipt_id = '${f.id}' course_id = '${f.course}' student_name = '${f.student}' amount = '${m(f.amount)}' paid_on = '${f.date}' fee_status = '${f.status}' )`).join('\n')} ).`, 'Five receipts of 2025. One of them is still open.'],
      ['    MODIFY zd5_fee_00 FROM TABLE @fees.', '`MODIFY` inserts new rows and changes existing ones. So you can run the class twice.'],
      ["    COMMIT WORK.\n    out->write( 'Five receipts of 2025 are ready' ).", ''], END], out: 'Five receipts of 2025 are ready' });
})();
