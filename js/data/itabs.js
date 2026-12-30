/* Module 5: internal tables. Every operation has a runnable example; tests/abap-run.mjs checks the outputs. */
(() => {
  const B = AV.B, CLS = 'ZCL_D3_ITAB_00', V = 'itabs/fill', R = 'itabs/read', C = 'itabs/change';
  const TYPE = ['    TYPES: BEGIN OF ty_order,\n             id    TYPE i,\n             title TYPE string,\n             qty   TYPE i,\n           END OF ty_order.', 'The structure of one row. A real program can use a table name here, for example `zd3_order_00`.'];
  const TAB = ['    DATA orders TYPE STANDARD TABLE OF ty_order WITH EMPTY KEY.', 'An empty internal table for rows of this structure.'];
  const FILL = ['    orders = VALUE #(\n      ( id = 1 title = `ABAP Basics`   qty = 3 )\n      ( id = 2 title = `CDS Made Easy` qty = 2 )\n      ( id = 3 title = `SQL Guide`     qty = 3 ) ).', 'Three rows to work with.'];
  const LOOP = ['    LOOP AT orders INTO DATA(line).\n      out->write( |{ line-id } { line-title } { line-qty }| ).\n    ENDLOOP.', 'Writes every row to the console, so that you can see the result.'];
  const BL = ['', ''];
  const ex = (id, title, topic, level, segs, out, intro) => AV.registerMain('itab-' + id, CLS, { title, topic, level, segs, out, intro });
  const ROWS = [[1, 'ABAP Basics', 3], [2, 'CDS Made Easy', 2], [3, 'SQL Guide', 3]];

  ex('data', 'Declare an internal table', 'itabs/what', 'Fundamental', [TYPE,
    ['    DATA orders TYPE STANDARD TABLE OF ty_order WITH EMPTY KEY.', '`DATA` creates the variable `orders`. It is a table in memory and has no rows yet.'],
    ['    DATA order TYPE ty_order.', 'A variable for one single row, called a work area.'], BL,
    ['    out->write( |Rows in orders: { lines( orders ) }| ).', '`lines( )` counts the rows: 0.'], ['    out->write( |Quantity in order: { order-qty }| ).', 'A new variable has the initial value of its type. For a number that is 0.']],
    'Rows in orders: 0\nQuantity in order: 0');
  ex('type', 'TYPE TABLE OF', 'itabs/what', 'Fundamental', [TYPE,
    ['    DATA short_form TYPE TABLE OF ty_order.', 'The short form. It creates a standard table with a default key. The default key is made of all text-like fields, which is seldom what you want.'],
    ['    DATA full_form  TYPE STANDARD TABLE OF ty_order WITH EMPTY KEY.', 'The recommended form: the kind of table and the key are visible in the code.'],
    ['    TYPES ty_orders TYPE STANDARD TABLE OF ty_order WITH EMPTY KEY.\n    DATA with_type TYPE ty_orders.', 'With `TYPES` you give the table type a name and can use it again, for example in method parameters.'], BL,
    ['    short_form = VALUE #( ( id = 1 title = `ABAP Basics` qty = 3 ) ).\n    full_form  = short_form.\n    with_type  = full_form.', 'All three hold rows of the same structure, so they can be copied.'], ['    out->write( |{ lines( short_form ) } { lines( full_form ) } { lines( with_type ) }| ).', 'Each table has one row.']],
    '1 1 1');
  ex('value', 'VALUE: fill a table in one statement', V, 'Fundamental', [TYPE, TAB, BL,
    ['    orders = VALUE #(\n      ( id = 1 title = `ABAP Basics`   qty = 3 )\n      ( id = 2 title = `CDS Made Easy` qty = 2 ) ).', '`VALUE` builds the content. `#` means: take the type from the left side. Each inner pair of brackets is one row. The old content of `orders` is replaced.'],
    ['    orders = VALUE #( BASE orders\n      ( id = 3 title = `SQL Guide` qty = 3 ) ).', '`BASE orders` starts with the rows that are already there. Without it, only the new row would be left.'], BL, LOOP],
    '1 ABAP Basics 3\n2 CDS Made Easy 2\n3 SQL Guide 3');
  ex('append', 'APPEND: add a row at the end', V, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    APPEND VALUE #( id = 4 title = `HANA Story` qty = 1 ) TO orders.', 'Adds one row after the last one.'], BL, LOOP],
    '1 ABAP Basics 3\n2 CDS Made Easy 2\n3 SQL Guide 3\n4 HANA Story 1');
  ex('insert', 'INSERT: add a row at the right place', V, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    INSERT VALUE #( id = 9 title = `First Steps` qty = 1 ) INTO orders INDEX 1.', '`INDEX 1` puts the row at the first position. All other rows move down.'],
    ['    INSERT VALUE #( id = 4 title = `HANA Story` qty = 1 ) INTO TABLE orders.', '`INTO TABLE` works for every kind of table. In a standard table the row goes to the end. In a sorted table it goes to its sorted place.'], BL, LOOP],
    '9 First Steps 1\n1 ABAP Basics 3\n2 CDS Made Easy 2\n3 SQL Guide 3\n4 HANA Story 1');
  ex('read', 'READ TABLE: get one row', R, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    READ TABLE orders INTO DATA(order) WITH KEY id = 2.', 'Searches the first row with `id = 2` and copies it into `order`.'],
    ['    IF sy-subrc = 0.\n      out->write( |Found in row { sy-tabix }: { order-title }| ).\n    ENDIF.', '`sy-subrc` is 0 when a row was found. `sy-tabix` is its row number.'], BL,
    ['    READ TABLE orders INTO order WITH KEY id = 99.\n    IF sy-subrc <> 0.\n      out->write( `Order 99 not found` ).\n    ENDIF.', 'No such row: `sy-subrc` is 4, and `order` still holds the old row. Always check before you use it.']],
    'Found in row 2: CDS Made Easy\nOrder 99 not found');
  ex('loop', 'LOOP AT: process every row', R, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    DATA total TYPE i.', 'A variable for the sum.'],
    ['    LOOP AT orders INTO DATA(order) WHERE qty > 2.', 'Runs once for each row with more than 2 copies. The row is copied into `order`.'],
    ['      total = total + order-qty.\n      out->write( |{ order-title }: { order-qty }| ).', 'Work with the current row.'], ['    ENDLOOP.', 'Next row.'],
    ['    out->write( |Total: { total }| ).', 'After the loop.']],
    'ABAP Basics: 3\nSQL Guide: 3\nTotal: 6');
  ex('modify', 'MODIFY: change rows', C, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    DATA(change) = VALUE ty_order( qty = 5 ).\n    MODIFY orders FROM change TRANSPORTING qty WHERE id = 2.', 'Changes only the field `qty`, and only in rows with `id = 2`.'],
    ['    LOOP AT orders ASSIGNING FIELD-SYMBOL(<order>) WHERE id = 3.\n      <order>-qty = <order>-qty + 1.\n    ENDLOOP.', 'The more common way today: a field symbol points to the row itself, so a change is made directly in the table.'], BL, LOOP],
    '1 ABAP Basics 3\n2 CDS Made Easy 5\n3 SQL Guide 4');
  ex('delete', 'DELETE: remove rows', C, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    DELETE orders WHERE qty < 3.', 'Removes all rows that match the condition from memory.'], ['    out->write( |sy-subrc: { sy-subrc }| ).', '0 means that at least one row was removed. 4 means that no row matched.'], BL, LOOP],
    'sy-subrc: 0\n1 ABAP Basics 3\n3 SQL Guide 3');
  ex('clear', 'CLEAR: empty the table', C, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    out->write( |Before: { lines( orders ) }| ).', 'Three rows.'], ['    CLEAR orders.', 'Sets the variable back to its initial value. For an internal table that means: no rows.'], ['    out->write( |After: { lines( orders ) }| ).', 'Zero rows. The variable can be filled again.']],
    'Before: 3\nAfter: 0');
  ex('refresh', 'REFRESH: the old way to empty a table', C, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    REFRESH orders.', 'Obsolete. You find it in old programs. Here it does the same as `CLEAR orders`.'], ['    out->write( |After: { lines( orders ) }| ).', 'Zero rows.']], 'After: 0');
  ex('lines', 'lines( ): count the rows', V, 'Fundamental', [TYPE, TAB, FILL, BL,
    ['    DATA(count) = lines( orders ).\n    out->write( |{ count } orders| ).', '`lines( )` returns the number of rows.'], ['    IF orders IS INITIAL.\n      out->write( `Nothing to do` ).\n    ELSE.\n      out->write( `There is work to do` ).\n    ENDIF.', 'If you only need to know whether the table is empty, use `IS INITIAL`.']],
    '3 orders\nThere is work to do');
  ex('corresponding', 'CORRESPONDING: copy fields with the same name', V, 'Intermediate', [TYPE,
    ['    TYPES: BEGIN OF ty_label,\n             title TYPE string,\n             shelf TYPE string,\n           END OF ty_label.\n    DATA labels TYPE STANDARD TABLE OF ty_label WITH EMPTY KEY.', 'A second structure. Only `title` exists in both.'], TAB, FILL, BL,
    ['    labels = CORRESPONDING #( orders ).', 'Copies all rows. Fields with the same name are filled, here `title`. `id` and `qty` are left out, and `shelf` stays empty.'],
    ['    LOOP AT labels INTO DATA(label).\n      out->write( |{ label-title } [{ label-shelf }]| ).\n    ENDLOOP.', 'The empty brackets show the empty field.']],
    'ABAP Basics []\nCDS Made Easy []\nSQL Guide []');

  ex('sorted', 'Sorted and hashed tables', 'itabs/kinds', 'Intermediate', [TYPE,
    ['    DATA sorted_orders TYPE SORTED TABLE OF ty_order WITH UNIQUE KEY id.', 'Always kept in order of `id`. Two rows with the same `id` are not possible.'], ['    DATA hashed_orders TYPE HASHED TABLE OF ty_order WITH UNIQUE KEY id.', 'No order and no row numbers. Made for finding one row by its full key.'], BL,
    ['    INSERT VALUE #( id = 3 title = `SQL Guide` ) INTO TABLE sorted_orders.\n    INSERT VALUE #( id = 1 title = `ABAP Basics` ) INTO TABLE sorted_orders.', 'Inserted in the order 3, 1.'],
    ['    INSERT VALUE #( id = 1 title = `Copy` ) INTO TABLE sorted_orders.\n    out->write( |Second row with id 1: sy-subrc = { sy-subrc }| ).', 'The key exists already. The row is not inserted and `sy-subrc` is 4.'], BL,
    ['    LOOP AT sorted_orders INTO DATA(row).\n      out->write( |{ row-id } { row-title }| ).\n    ENDLOOP.', 'The rows come out in the order 1, 3.'], BL,
    ['    hashed_orders = VALUE #( ( id = 2 title = `CDS Made Easy` ) ).\n    out->write( hashed_orders[ id = 2 ]-title ).', 'Reads one row by its key.']],
    'Second row with id 1: sy-subrc = 4\n1 ABAP Basics\n3 SQL Guide\nCDS Made Easy');
  ex('expr', 'Table expressions', R, 'Intermediate', [TYPE, TAB, FILL, BL,
    ['    out->write( orders[ 1 ]-title ).', 'Row number 1, field `title`.'], ['    out->write( orders[ id = 3 ]-title ).', 'The first row with `id = 3`.'],
    ['    IF NOT line_exists( orders[ id = 99 ] ).\n      out->write( `Order 99 does not exist` ).\n    ENDIF.', '`line_exists( )` checks without reading.'],
    ['    TRY.\n        out->write( orders[ id = 99 ]-title ).\n      CATCH cx_sy_itab_line_not_found.\n        out->write( `Exception caught` ).\n    ENDTRY.', 'A table expression raises an exception when the row is missing. If you do not catch it, the program stops.'],
    ['    DATA(none) = VALUE #( orders[ id = 99 ] OPTIONAL ).\n    out->write( |Quantity: { none-qty }| ).', 'With `OPTIONAL` you get an empty row instead of an exception.']],
    'ABAP Basics\nSQL Guide\nOrder 99 does not exist\nException caught\nQuantity: 0');

  /* cards for the operation explorer: before/after are rows of (id, title, qty); hit marks a row, chg a changed one, new a new one */
  const O = (id, name, syntax, text, use, before, after, marks) => ({ id, name, syntax, text, use, before, after, marks: marks || {}, code: 'itab-' + id });
  const add = (r, i) => { const a = ROWS.slice(); a.splice(i, 0, r); return a; };
  AV.itabOps = [
    O('data', 'DATA', 'DATA name TYPE type.', 'Declares a variable. For a table variable, memory is reserved but no row exists yet.', 'Every program: declare the table before you fill it.', null, []),
    O('type', 'TYPE TABLE OF', 'DATA itab TYPE STANDARD TABLE OF row_type WITH EMPTY KEY.', 'Says that the variable is a table and what one row looks like.', 'Use a database table name as row type when you want to insert the rows later.', null, []),
    O('value', 'VALUE #( )', 'itab = VALUE #( ( field = value ... ) ( ... ) ).', 'Builds the complete content in one statement. It replaces old rows unless you add `BASE itab`.', 'Test data and fixed lists, such as the rows of the fill class.', [], ROWS, { a: { 0: 'new', 1: 'new', 2: 'new' } }),
    O('append', 'APPEND', 'APPEND row TO itab.', 'Adds a row at the end. For sorted tables the row must fit the sort order, and hashed tables do not allow it.', 'Collect results one by one, for example inside a loop.', ROWS, add([4, 'HANA Story', 1], 3), { a: { 3: 'new' } }),
    O('insert', 'INSERT', 'INSERT row INTO TABLE itab.\nINSERT row INTO itab INDEX n.', '`INTO TABLE` works for all kinds of tables. `INDEX` puts the row at a fixed position.', 'Fill sorted and hashed tables, or put a heading row at the top.', ROWS, [[9, 'First Steps', 1], ...ROWS, [4, 'HANA Story', 1]], { a: { 0: 'new', 4: 'new' } }),
    O('read', 'READ TABLE', 'READ TABLE itab INTO DATA(row) WITH KEY field = value.', 'Copies one row into a variable. `sy-subrc` tells you whether it was found.', 'Look up the name for a customer number.', ROWS, ROWS, { a: { 1: 'hit' } }),
    O('loop', 'LOOP AT', 'LOOP AT itab INTO DATA(row) WHERE condition.\n  ...\nENDLOOP.', 'Runs the lines inside once for each matching row.', 'Calculate totals, print lists, check every order.', ROWS, ROWS, { a: { 0: 'hit', 2: 'hit' } }),
    O('modify', 'MODIFY', 'MODIFY itab FROM row TRANSPORTING field WHERE condition.', 'Overwrites fields in existing rows. The table in the database is not touched.', 'Correct values before you save them.', ROWS, [ROWS[0], [2, 'CDS Made Easy', 5], [3, 'SQL Guide', 4]], { a: { 1: 'chg', 2: 'chg' } }),
    O('delete', 'DELETE', 'DELETE itab WHERE condition.', 'Removes rows from memory. The table in the database is not touched.', 'Remove orders you do not need in a report.', ROWS, [ROWS[0], ROWS[2]], { b: { 1: 'miss' } }),
    O('clear', 'CLEAR', 'CLEAR itab.', 'Removes all rows. The variable stays and can be filled again.', 'Start with an empty table in each round of a loop.', ROWS, [], { b: { 0: 'miss', 1: 'miss', 2: 'miss' } }),
    O('refresh', 'REFRESH', 'REFRESH itab.', '**Obsolete.** SAP keeps it only for old programs. For a normal internal table it does the same as `CLEAR`. Write `CLEAR` in new code.', 'Only to understand old programs.', ROWS, [], { b: { 0: 'miss', 1: 'miss', 2: 'miss' } }),
    O('lines', 'lines( )', 'DATA(count) = lines( itab ).', 'Returns the number of rows.', 'Show how many rows will be saved.', ROWS, ROWS),
    O('corresponding', 'CORRESPONDING #( )', 'target = CORRESPONDING #( source ).', 'Copies fields that have the same name in both row types. All other fields keep their initial value.', 'Move CDS results into the structure of a table or an API.', ROWS, ROWS)
  ];
  AV.itabOps.find(o => o.id === 'corresponding').afterGrid = [['title', 'shelf'], ROWS.map(r => [r[1], '(empty)'])];

  AV.registerModule({
    id: 'itabs', title: 'Internal Tables', summary: 'Tables in the memory of your program: fill, read, change, and compare them with database tables.',
    topics: [
      { id: 'what', title: 'What is an internal table?', short: 'What it is', level: 'Fundamental', lead: 'An internal table is a list of rows in the memory of your running program. When the program ends, the list is gone.',
        goals: ['explain where an internal table lives', 'declare one with a row type', 'tell a table from a single row'], kw: 'itab DATA declaration TYPE TABLE OF work area structure memory',
        blocks: [
          B.p('You use internal tables whenever a program handles more than one row: rows read from the database, rows you want to insert, or lines of a report.'),
          B.table(['Word', 'Meaning', 'Example'], [['Structure', 'Several fields that belong together. One row.', '`DATA order TYPE zd3_order_00.`'], ['Internal table', 'Many rows with the same structure.', '`DATA orders TYPE STANDARD TABLE OF zd3_order_00 WITH EMPTY KEY.`'], ['Row type', 'The type that describes one row.', '`zd3_order_00`, a CDS view, or your own `TYPES`']]),
          B.viz('itabOps', { ops: ['data', 'type'] }, 'Declare a table', 'Select an operation to see syntax, a complete example and the result.'),
          B.note('info', 'Names', 'Many projects write `lt_orders` for local tables and `ls_order` for local structures. SAP’s style guide recommends plain names such as `orders`. Follow the rule of your project.')],
        exercise: { task: 'Declare an internal table for customers with the row type `zd3_cust_00`. Write the number of rows to the console. What do you expect?', hint: 'Use `lines( )`.' }, related: ['itabs/kinds', 'classes/classrun'], sources: ['insertitab'] },
      { id: 'kinds', title: 'Standard, sorted and hashed tables', short: 'Three kinds', level: 'Intermediate', lead: 'The three kinds differ in one thing: how fast a row is found, and what that costs when rows are added.',
        goals: ['choose the right kind of table', 'explain unique keys', 'predict how many rows a search has to look at'], kw: 'STANDARD SORTED HASHED TABLE UNIQUE NON-UNIQUE KEY performance binary search',
        blocks: [
          B.viz('itabKinds', {}, 'How a row is found', 'Choose a kind of table and a number to search for. The colours show which rows were compared.'),
          B.table(['', 'Standard', 'Sorted', 'Hashed'], [['Order of rows', 'As inserted', 'Always sorted by the key', 'None'], ['Key', 'Not unique', 'Unique or not unique', 'Always unique'], ['Access by row number', 'Yes', 'Yes', 'No'], ['`APPEND`', 'Yes', 'Only if the order stays correct', 'No'], ['`INSERT ... INTO TABLE`', 'Yes, at the end', 'Yes, at the sorted place', 'Yes'], ['Search by full key', 'Row after row', 'Halving the range each time', 'Goes straight to the row'], ['Good for', 'Small tables, or tables you always read from start to end', 'Reading parts of the key, or ranges', 'Large tables, single rows by full key']]),
          B.code('itab-sorted'),
          B.note('rule', 'Where to start', 'Use a standard table with an empty key when you only loop over the rows. Choose sorted or hashed when you search in a large table again and again.')],
        related: ['itabs/fill', 'itabs/read'], sources: ['insertitab', 'read'] },
      { id: 'fill', title: 'Fill a table: VALUE, APPEND, INSERT, CORRESPONDING', short: 'Fill', level: 'Fundamental', lead: 'Four ways to get rows into an internal table.',
        goals: ['fill a table with VALUE', 'add single rows with APPEND and INSERT', 'copy rows between different structures'], kw: 'VALUE BASE APPEND INSERT LINES OF CORRESPONDING lines count',
        blocks: [B.viz('itabOps', { ops: ['value', 'append', 'insert', 'corresponding', 'lines'] }, 'Operation explorer', 'Select an operation. The example runs as it is: copy the class and press F9.'),
          B.h('Which one?'), B.table(['You want to', 'Use'], [['Create the whole content at once', '`VALUE #( ... )`'], ['Add one row at the end', '`APPEND`'], ['Add a row to a sorted or hashed table', '`INSERT ... INTO TABLE`'], ['Add all rows of another table', '`APPEND LINES OF other TO itab` or `INSERT LINES OF other INTO TABLE itab`'], ['Copy rows with a different structure', '`CORRESPONDING #( other )`']]),
          B.note('warn', 'VALUE replaces the content', '`orders = VALUE #( ( ... ) )` deletes the rows that were there before. Write `VALUE #( BASE orders ( ... ) )` to keep them.')],
        exercise: { task: 'Fill an internal table with the three Book Shop customers using VALUE. Add a fourth customer with APPEND. Print the number of rows.', hint: 'The result is 4.' }, related: ['itabs/read', 'classes/fill'], sources: ['insertitab', 'corr'] },
      { id: 'read', title: 'Read a table: READ TABLE and LOOP AT', short: 'Read', level: 'Fundamental', lead: 'Get one row, or work through all of them.',
        goals: ['read one row and check that it was found', 'loop over rows with a condition', 'use table expressions safely'], kw: 'sy-subrc sy-tabix line_exists table expression field symbol OPTIONAL',
        blocks: [B.viz('itabOps', { ops: ['read', 'loop'] }, 'Operation explorer', 'Green rows are the ones that are read.'),
          B.h('Table expressions'), B.p('Since ABAP 7.40 you can also read a row with square brackets.'), B.code('itab-expr'),
          B.table(['`sy-subrc` after READ TABLE', 'Meaning'], [['0', 'Row found'], ['4', 'Not found. For a sorted table, `sy-tabix` shows where the row would belong'], ['8', 'Not found, and the row would belong at the end of the sorted table']]),
          B.note('warn', 'After a failed READ TABLE', 'The target variable keeps its old content. If you forget to check `sy-subrc`, you work with the wrong row and see no error.')],
        exercise: { task: 'Loop over all orders of customer 0001 and print the total quantity.', hint: 'Use `LOOP AT ... WHERE` and add up in a variable of type `i`.' }, related: ['itabs/change'], sources: ['read'] },
      { id: 'change', title: 'Change and empty a table', short: 'Change and empty', level: 'Fundamental', lead: 'MODIFY, DELETE and CLEAR change rows in memory. Nothing happens in the database.',
        goals: ['change fields in existing rows', 'delete rows with a condition', 'empty a table and say why REFRESH is outdated'], kw: 'MODIFY DELETE CLEAR REFRESH FREE field symbol ASSIGNING',
        blocks: [B.viz('itabOps', { ops: ['modify', 'delete', 'clear', 'refresh'] }, 'Operation explorer', 'Orange rows are changed, red rows are removed.'),
          B.note('info', 'CLEAR, REFRESH and FREE', '`CLEAR` empties the table and keeps some memory ready for new rows. `FREE` also gives this memory back. `REFRESH` is obsolete.')],
        related: ['itabs/vs-db', 'classes/sql'], sources: ['modifyitab', 'deleteitab', 'refresh'] },
      { id: 'vs-db', title: 'Internal table or database table?', short: 'Memory or database', level: 'Fundamental', lead: 'The words are nearly the same, so students mix them up. The place is different: one is in memory, the other is in SAP HANA.',
        goals: ['say which statement changes which table', 'explain what is left after the program ends', 'read the difference from the syntax'], kw: 'persistent memory INSERT UPDATE MODIFY DELETE SELECT difference comparison',
        blocks: [
          B.viz('memVsDb', {}, 'Run the statements one after the other', 'Watch which side changes. Then end the program.'),
          B.h('Same word, different table'),
          B.table(['Internal table (memory)', 'Database table (SAP HANA)'], [['`INSERT row INTO TABLE itab.`', '`INSERT zd3_cust_00 FROM @row.`'], ['`APPEND row TO itab.`', 'Does not exist. Rows in a database table have no position'], ['`READ TABLE itab ...`, `LOOP AT itab ...`', '`SELECT ... FROM zd3_cust_00 ...`'], ['`MODIFY itab FROM row ...` changes existing rows', '`MODIFY zd3_cust_00 FROM @row.` changes **or inserts**'], ['`itab[ 1 ]-city = ...`', '`UPDATE zd3_cust_00 SET city = ...`'], ['`DELETE itab WHERE ...`', '`DELETE FROM zd3_cust_00 WHERE ...`']]),
          B.table(['Question', 'Internal table', 'Database table'], [['Who can see the rows?', 'Only this program run', 'All users, after the commit'], ['How long do they live?', 'Until the program ends or you clear them', 'Until somebody deletes them'], ['Can it be undone?', 'No', 'Yes, with `ROLLBACK WORK` before the commit'], ['Can two rows be equal?', 'Yes, with a non-unique key', 'No, the primary key is always unique']]),
          B.note('rule', 'How to recognise it', 'The `@` sign marks an ABAP variable inside ABAP SQL. If you see `@`, the statement talks to the database.')],
        exercise: { task: 'Read all customers into an internal table, delete one row from the internal table, and look at the data preview of `ZD3_CUST_00`. Is the customer still there?' }, related: ['classes/sql', 'classes/transactions'], sources: ['select', 'insertdb', 'modifydb'] }
    ]
  });
})();
