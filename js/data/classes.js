/* Additional module: ABAP classes and working with database tables */
(() => {
  const B = AV.B, BL = ['', ''], SQL = 'ZCL_D3_SQL_00', shop = AV.shop;
  const code = (id, def) => AV.registerCode(id, Object.assign({ lang: 'abap' }, def));

  code('cls-book', { title: 'A class for a book', object: 'ZCL_D3_BOOK_00', topic: 'classes/structure', level: 'Fundamental', segs: [
    ['CLASS zcl_d3_book_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.', 'Starts the definition: what the class offers. `PUBLIC` makes it a global class that every program can use. `FINAL` means no subclasses. `CREATE PUBLIC` means everybody may create objects.'],
    ['  PUBLIC SECTION.', 'Everything below is visible to all users of the class.'],
    ['    TYPES ty_amount TYPE p LENGTH 9 DECIMALS 2.', 'A type for prices: a packed number with 2 decimals.'],
    ['    CONSTANTS currency TYPE string VALUE `INR`.', 'A constant. Its value never changes.'],
    ['    CLASS-DATA book_count TYPE i READ-ONLY.', 'A **static** attribute. It exists once for the whole class, not once for each object. `READ-ONLY` stops other programs from changing it.'],
    ['    DATA title TYPE string READ-ONLY.', 'An **instance** attribute. Every object has its own title.'],
    ['    METHODS constructor\n      IMPORTING title TYPE string\n                price TYPE ty_amount.', 'The constructor runs automatically when an object is created. It has two input parameters.'],
    ['    METHODS get_total\n      IMPORTING quantity     TYPE i\n      RETURNING VALUE(total) TYPE ty_amount.', 'A method with one input and one result. A returning parameter is always written with `VALUE( )`.'],
    ['  PROTECTED SECTION.', 'Visible in this class and its subclasses. Empty here.'],
    ['  PRIVATE SECTION.\n    DATA price TYPE ty_amount.', 'Visible only inside this class. Nobody can change the price from outside.'],
    ['ENDCLASS.', 'End of the definition.'], BL,
    ['CLASS zcl_d3_book_00 IMPLEMENTATION.', 'Starts the implementation: how the methods work.'],
    ['  METHOD constructor.\n    me->title = title.\n    me->price = price.\n    book_count = book_count + 1.\n  ENDMETHOD.', '`me` is the object itself. `me->title` is the attribute, `title` is the parameter. The static counter goes up with every new object.'], BL,
    ['  METHOD get_total.\n    total = price * quantity.\n  ENDMETHOD.', 'Calculates the result. What is in `total` at the end is returned to the caller.'], ['ENDCLASS.', 'End of the implementation.']],
    run: 'This class has no `main` method, so F9 does not work here. Use it from the next example.' });
  AV.registerMain('cls-bookdemo', 'ZCL_D3_BOOKDEMO_00', { title: 'Create and use objects', topic: 'classes/methods', level: 'Fundamental', needs: ['cls-book'], segs: [
    ['    DATA(basics) = NEW zcl_d3_book_00( title = `ABAP Basics` price = \'300.00\' ).', '`NEW` creates an object and calls the constructor. `basics` is a reference to it.'],
    ['    DATA(guide) = NEW zcl_d3_book_00( title = `SQL Guide` price = \'299.00\' ).', 'A second object of the same class, with its own values.'], BL,
    ['    out->write( |{ basics->title }: { basics->get_total( 3 ) } { zcl_d3_book_00=>currency }| ).', '`->` is used for instance components, `=>` for static components and constants.'],
    ['    out->write( |{ guide->title }: { guide->get_total( quantity = 3 ) } { zcl_d3_book_00=>currency }| ).', 'The same method, but another object, so another result. With one parameter you may leave out its name.'],
    ['    out->write( |Books created: { zcl_d3_book_00=>book_count }| ).', 'The static attribute is read with the class name. No object is needed.']],
    out: 'ABAP Basics: 900.00 INR\nSQL Guide: 897.00 INR\nBooks created: 2', run: 'Activate `ZCL_D3_BOOK_00` first. Then create the class `ZCL_D3_BOOKDEMO_00`, paste the full class, activate it and press **F9**.' });
  code('cls-intf', { title: 'An interface', object: 'ZIF_D3_PRICED_00', topic: 'classes/methods', level: 'Intermediate', segs: [
    ['INTERFACE zif_d3_priced_00 PUBLIC.', 'An interface lists methods but contains no code for them.'], ['  METHODS get_price RETURNING VALUE(price) TYPE decfloat34.', 'Every class that uses the interface must implement this method.'], ['ENDINTERFACE.', 'End of the interface.']],
    run: 'A class uses it with `INTERFACES zif_d3_priced_00.` in the public section and `METHOD zif_d3_priced_00~get_price.` in the implementation.' });
  code('cls-hello', { title: 'The smallest runnable class', object: 'ZCL_D3_HELLO_00', topic: 'classes/classrun', level: 'Fundamental', segs: [
    ['CLASS zcl_d3_hello_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.', 'Defines the class.'], ['  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.', 'This interface makes the class runnable in Eclipse. It brings the method `main` with it, so you do not declare it yourself.'], ['ENDCLASS.', 'End of the definition.'], BL,
    ['CLASS zcl_d3_hello_00 IMPLEMENTATION.', 'Starts the implementation.'], ['  METHOD if_oo_adt_classrun~main.', 'The method name has two parts: interface, tilde `~`, method. Eclipse calls this method when you press F9.'],
    ['    DATA(name) = `Book Shop`.', 'A variable. ABAP takes the type from the value.'], ['    out->write( `Welcome to the ` && name ).', '`out` is an object that Eclipse gives to the method. Its method `write` sends text or data to the console.'],
    ['    out->write( |2 + 3 = { 2 + 3 }| ).', 'Text between `|` signs is a string template. The part in braces is calculated.'], ['  ENDMETHOD.\nENDCLASS.', 'End of the method and the class.']],
    run: 'Activate with **Ctrl+F3**, then press **F9** (Run As, ABAP Application (Console)).', out: 'Welcome to the Book Shop\n2 + 3 = 5' });

  /* complete SQL examples */
  const sql = (id, title, segs, out, level) => AV.registerMain('sql-' + id, SQL, { title, topic: 'classes/sql', level: level || 'Fundamental', segs, out, db: true, run: `Run \`ZCL_D3_FILL_00\` first, so that the tables have rows. Then create \`${SQL}\`, paste the full class and press **F9**.` });
  const ERR = ['      CATCH cx_sy_open_sql_db INTO DATA(error).\n        ROLLBACK WORK.\n        out->write( error->get_text( ) ).\n    ENDTRY.', 'A key in the list exists already: undo everything and show the reason.'];
  sql('insert', 'INSERT: new rows', [
    ['    DATA(customer) = VALUE zd3_cust_00( customer_id = \'0004\' customer_name = \'Kiran\' city = \'Surat\' ).', 'One row in memory. The client is left empty, because ABAP SQL fills it.'], ['    INSERT zd3_cust_00 FROM @customer.', 'Writes **one** row. `@` marks the ABAP variable.'],
    ['    out->write( |One row: sy-subrc = { sy-subrc }, sy-dbcnt = { sy-dbcnt }| ).', '`sy-subrc` 0 means success. `sy-dbcnt` is the number of rows written. A key that exists already gives `sy-subrc` 4.'], BL,
    ['    DATA customers TYPE STANDARD TABLE OF zd3_cust_00 WITH EMPTY KEY.\n    customers = VALUE #( ( customer_id = \'0005\' customer_name = \'Dev\'   city = \'Pune\' )\n                         ( customer_id = \'0006\' customer_name = \'Sara\'  city = \'Delhi\' ) ).', 'Two rows in memory.'],
    ['    TRY.\n        INSERT zd3_cust_00 FROM TABLE @customers.\n        out->write( |Many rows: sy-subrc = { sy-subrc }, sy-dbcnt = { sy-dbcnt }| ).', 'Writes **all** rows with one statement. This is much faster than an INSERT inside a loop.'], ERR, ['    ROLLBACK WORK.', 'Undoes the changes, so that you can run this example again. A real program would use `COMMIT WORK` here.']],
    'One row: sy-subrc = 0, sy-dbcnt = 1\nMany rows: sy-subrc = 0, sy-dbcnt = 2');
  sql('select', 'SELECT: read rows', [
    ['    SELECT customer_id, customer_name, city\n      FROM zd3_cust_00\n      ORDER BY customer_id\n      INTO TABLE @DATA(customers).', 'Reads all customers into a new internal table. `@DATA( )` declares it on the spot. Name the fields you need instead of using `*`.'], ['    out->write( |{ sy-dbcnt } customers| ).', 'Number of rows that were read.'],
    ['    LOOP AT customers INTO DATA(customer).\n      out->write( |{ customer-customer_id } { customer-customer_name }, { customer-city }| ).\n    ENDLOOP.', 'The rows are now in memory. Changing them here does not change the database.'], BL,
    ['    SELECT SINGLE customer_name\n      FROM zd3_cust_00\n      WHERE customer_id = \'0002\'\n      INTO @DATA(name).', '`SELECT SINGLE` reads one row. Give the full key.'], ['    IF sy-subrc = 0.\n      out->write( |Customer 0002 is { name }| ).\n    ENDIF.', '`sy-subrc` 4 would mean that no row was found.']],
    '3 customers\n0001 Asha, Vadodara\n0002 Ravi, Chennai\n0003 Meena, Mumbai\nCustomer 0002 is Ravi');
  sql('update', 'UPDATE: change existing rows', [
    ['    UPDATE zd3_cust_00\n      SET city = \'Chennai\'\n      WHERE customer_id = \'0001\'.', 'Changes the city of one customer. Only rows that match the condition are changed.'], ['    out->write( |Changed rows: { sy-dbcnt }| ).', 'One row.'], BL,
    ['    UPDATE zd3_cust_00\n      SET city = \'Chennai\'\n      WHERE customer_id = \'9999\'.\n    out->write( |Customer 9999: sy-subrc = { sy-subrc }| ).', 'No such customer. UPDATE never creates a row. It sets `sy-subrc` to 4.'], BL,
    ['    SELECT SINGLE city FROM zd3_cust_00 WHERE customer_id = \'0001\' INTO @DATA(city).\n    out->write( |City of 0001 is now { city }| ).', 'Your own program sees the change at once.'], ['    ROLLBACK WORK.', 'Undoes the change after the demonstration.']],
    'Changed rows: 1\nCustomer 9999: sy-subrc = 4\nCity of 0001 is now Chennai');
  sql('modify', 'MODIFY: insert or change', [
    ['    DATA customers TYPE STANDARD TABLE OF zd3_cust_00 WITH EMPTY KEY.\n    customers = VALUE #( ( customer_id = \'0002\' customer_name = \'Ravi\'  city = \'Madurai\' )\n                         ( customer_id = \'0004\' customer_name = \'Kiran\' city = \'Surat\' ) ).', 'Customer 0002 exists in the database, 0004 does not.'],
    ['    MODIFY zd3_cust_00 FROM TABLE @customers.', 'Looks at the primary key of each row. If the key exists, the whole row is overwritten. If not, the row is inserted.'], ['    out->write( |sy-subrc = { sy-subrc }, sy-dbcnt = { sy-dbcnt }| ).', 'Both rows were processed.'], BL,
    ['    SELECT customer_id, customer_name, city FROM zd3_cust_00 ORDER BY customer_id INTO TABLE @DATA(result).\n    LOOP AT result INTO DATA(row).\n      out->write( |{ row-customer_id } { row-customer_name }, { row-city }| ).\n    ENDLOOP.', 'Ravi has a new city, and Kiran is new.'], ['    ROLLBACK WORK.', 'Undoes the changes after the demonstration.']],
    'sy-subrc = 0, sy-dbcnt = 2\n0001 Asha, Vadodara\n0002 Ravi, Madurai\n0003 Meena, Mumbai\n0004 Kiran, Surat');
  sql('delete', 'DELETE: remove rows', [
    ['    DELETE FROM zd3_cust_00 WHERE customer_id = \'0003\'.', 'Deletes one customer. **Always write a WHERE condition.** Without it, every row of your client is deleted.'], ['    out->write( |Deleted rows: { sy-dbcnt }| ).', 'One row.'], BL,
    ['    SELECT COUNT(*) FROM zd3_order_00 WHERE customer_id = \'0003\' INTO @DATA(orders).\n    out->write( |Orders without a customer now: { orders }| ).', 'The orders of this customer are still there. The foreign key does not stop ABAP SQL, so your program must check first.'], ['    ROLLBACK WORK.\n    out->write( `Rolled back. Nothing was deleted.` ).', 'Brings the customer back. This works only before a commit.']],
    'Deleted rows: 1\nOrders without a customer now: 2\nRolled back. Nothing was deleted.');
  AV.registerMain('sql-luw', SQL, { title: 'All or nothing with COMMIT and ROLLBACK', topic: 'classes/transactions', level: 'Intermediate', db: true, segs: [
    ['    DATA(customer) = VALUE zd3_cust_00( customer_id = \'0007\' customer_name = \'Nila\' city = \'Kochi\' ).\n    DATA(order)    = VALUE zd3_order_00( order_id = \'001007\' customer_id = \'0007\' book_title = \'ABAP Basics\'\n                                         quantity = 1 price = \'300.00\' order_date = \'20261230\' order_status = \'N\' ).', 'A new customer and their first order. Either both must be saved, or none.'], BL,
    ['    INSERT zd3_cust_00 FROM @customer.\n    DATA(customer_ok) = xsdbool( sy-subrc = 0 ).', 'Remember the result. The next statement overwrites `sy-subrc`.'],
    ['    INSERT zd3_order_00 FROM @order.\n    DATA(order_ok) = xsdbool( sy-subrc = 0 ).', 'The same for the order.'], BL,
    ['    IF customer_ok = abap_true AND order_ok = abap_true.\n      COMMIT WORK.\n      out->write( `Both rows saved` ).', 'Both worked: make them permanent and visible for everybody.'], ['    ELSE.\n      ROLLBACK WORK.\n      out->write( `Nothing saved` ).\n    ENDIF.', 'One failed: undo both. Run the class a second time to see this branch.']],
    out: 'Both rows saved' });

  /* E: the fill class */
  const C = (r, last) => `      ( customer_id = '${r.id}' customer_name = '${r.name}'${' '.repeat(6 - r.name.length)}city = '${r.city}' )${last ? ' ).' : ''}`;
  const Or = (o, last) => `      ( order_id = '${o.id}' customer_id = '${o.cust}' book_title = '${o.title}'${' '.repeat(14 - o.title.length)}quantity = ${o.qty}\n        price = '${shop.money(o.price)}' order_date = '${o.date}' order_status = '${o.status}' )${last ? ' ).' : ''}`;
  code('fill', { title: 'Fill the Book Shop tables', object: 'ZCL_D3_FILL_00', topic: 'classes/fill', level: 'Fundamental', db: 'empty', segs: [
    ['CLASS zcl_d3_fill_00 DEFINITION PUBLIC FINAL CREATE PUBLIC.\n  PUBLIC SECTION.\n    INTERFACES if_oo_adt_classrun.\nENDCLASS.', 'A runnable class. F9 starts its `main` method.'], BL,
    ['CLASS zcl_d3_fill_00 IMPLEMENTATION.\n  METHOD if_oo_adt_classrun~main.', 'The program starts here.'],
    ['    DATA lt_customer TYPE STANDARD TABLE OF zd3_cust_00 WITH EMPTY KEY.\n    DATA lt_order    TYPE STANDARD TABLE OF zd3_order_00 WITH EMPTY KEY.', '**Step 1.** Two internal tables. Their row type is the database table, so the fields match exactly.'], BL,
    [`    lt_customer = VALUE #(\n${shop.customers.map((c, i, a) => C(c, i === a.length - 1)).join('\n')}`, '**Step 2.** Three customers in memory. The client field is not mentioned: ABAP SQL fills it.'], BL,
    [`    lt_order = VALUE #(\n${shop.orders.map((o, i, a) => Or(o, i === a.length - 1)).join('\n')}`, '**Step 3.** Six orders in memory. Every customer number here exists in the customer list.'], BL,
    ['    TRY.', 'The INSERT can raise an exception, so it stands in a TRY block.'],
    ['        INSERT zd3_cust_00 FROM TABLE @lt_customer.\n        DATA(lv_customers) = sy-dbcnt.', '**Step 4.** Writes all customers. `sy-dbcnt` is the number of rows. It is saved in a variable, because the next statement changes it.'],
    ['        INSERT zd3_order_00 FROM TABLE @lt_order.\n        DATA(lv_orders) = sy-dbcnt.', '**Step 5.** Writes all orders.'], BL,
    ['        IF sy-subrc = 0.\n          COMMIT WORK.', '**Step 6.** `sy-subrc` 0: the rows were written. `COMMIT WORK` makes them permanent.'],
    ['          out->write( |{ lv_customers } customers and { lv_orders } orders inserted| ).\n        ENDIF.', '**Step 7.** The success message.'],
    ['      CATCH cx_sy_open_sql_db.\n        ROLLBACK WORK.\n        out->write( `Nothing was saved: at least one key exists already.` ).\n        out->write( `The class has probably run before. Check the data preview.` ).', '**Step 7.** The failure message. A key that exists already raises this exception. Without the CATCH, the program would stop with a runtime error.'],
    ['    ENDTRY.\n  ENDMETHOD.\nENDCLASS.', 'End of the class. **Step 8** is in Eclipse: open each table and press F8.']],
    run: 'Activate both tables first. Then activate this class with **Ctrl+F3** and press **F9**.', out: '3 customers and 6 orders inserted' });
  AV.registerMain('fill-again', 'ZCL_D3_REFILL_00', { title: 'Put the sample customers back', topic: 'classes/fill', level: 'Fundamental', db: true, segs: [
    ['    DATA lt_customer TYPE STANDARD TABLE OF zd3_cust_00 WITH EMPTY KEY.', 'The same internal table as before.'], [`    lt_customer = VALUE #(\n${shop.customers.map((c, i, a) => C(c, i === a.length - 1)).join('\n')}`, 'The sample rows.'],
    ['    MODIFY zd3_cust_00 FROM TABLE @lt_customer.', 'Existing customers are overwritten, missing ones are inserted. There is no duplicate key error.'], ['    COMMIT WORK.\n    out->write( |{ sy-dbcnt } customers written| ).', 'Can run as often as you like.']],
    out: '3 customers written' });

  /* D and F: data for the operation comparison. run(rows) returns what the database does. */
  const has = (rows, k) => rows.some(r => r[0] === k), K = ['0004', 'Kiran', 'Surat'], D = ['0005', 'Dev', 'Pune'], M = ['0003', 'Meena', 'Mumbai'];
  AV.dbOps = [
    { id: 'insert', name: 'INSERT', purpose: 'Insert new rows', code: 'sql-insert', syntax: 'INSERT dbtab FROM @row.\nINSERT dbtab FROM TABLE @itab [ACCEPTING DUPLICATE KEYS].', text: 'Adds rows that do not exist yet. The primary key decides whether a row exists.',
      when: 'You create new data and an existing key would be an error.', not: 'The rows may exist already and should be overwritten. Use MODIFY.',
      errors: ['Running the fill class twice: with `FROM TABLE`, a duplicate key raises `CX_SY_OPEN_SQL_DB`. Without a CATCH the program ends with a runtime error.', 'Forgetting `@` in front of the variable.', 'An internal table whose structure does not match the database table.'],
      variants: [
        ['One new row', "INSERT zd3_cust_00 FROM @( VALUE #( customer_id = '0004' customer_name = 'Kiran' city = 'Surat' ) ).", r => ({ rows: [...r, K], subrc: 0, dbcnt: 1, msg: 'The key 0004 was free, so the row was added.' })],
        ['One row, key exists', "INSERT zd3_cust_00 FROM @( VALUE #( customer_id = '0003' customer_name = 'Mira' city = 'Goa' ) ).", r => ({ rows: r, subrc: 4, dbcnt: 0, msg: 'Customer 0003 exists. A single-row INSERT writes nothing and sets sy-subrc to 4.' })],
        ['Many rows', 'INSERT zd3_cust_00 FROM TABLE @customers.   " 0004 and 0005', r => ({ rows: [...r, K, D], subrc: 0, dbcnt: 2, msg: 'Both keys were free.' })],
        ['Many rows, one key exists', 'INSERT zd3_cust_00 FROM TABLE @customers.   " 0003 and 0004', r => ({ rows: r, exc: true, msg: 'The exception CX_SY_OPEN_SQL_DB is raised. Some rows may already be in the table at that moment, so use ROLLBACK WORK in the CATCH block. The picture shows the table after that rollback.' })],
        ['Skip existing keys', 'INSERT zd3_cust_00 FROM TABLE @customers    " 0003 and 0004\n  ACCEPTING DUPLICATE KEYS.', r => ({ rows: [...r, K], subrc: 4, dbcnt: 1, msg: '0004 was added and 0003 was skipped. sy-subrc 4 tells you that at least one row was skipped.' })]] },
    { id: 'select', name: 'SELECT', purpose: 'Retrieve rows', code: 'sql-select', syntax: 'SELECT fields FROM dbtab\n  WHERE condition\n  ORDER BY field\n  INTO TABLE @DATA(itab).', text: 'Copies rows from the database into the memory of your program. The database is not changed.',
      when: 'You need data from the database.', not: 'The rows are already in an internal table. Use READ TABLE or LOOP AT. Never put a SELECT inside a loop if one SELECT can read everything.',
      errors: ['`INTO` is written before `WHERE` in new code. It belongs at the end.', 'No check of `sy-subrc` after `SELECT SINGLE`.', 'Expecting a certain order without `ORDER BY`.'],
      variants: [
        ['All rows', 'SELECT * FROM zd3_cust_00 INTO TABLE @DATA(lt_customer).', r => ({ rows: r, result: r, subrc: 0, dbcnt: 3, msg: 'All rows of your client were copied to the internal table.' })],
        ['With a condition', "SELECT * FROM zd3_cust_00\n  WHERE city = 'Mumbai'\n  INTO TABLE @DATA(lt_customer).", r => ({ rows: r, result: r.filter(x => x[2] === 'Mumbai'), subrc: 0, dbcnt: 1, msg: 'The database sends only the matching row.' })],
        ['Nothing found', "SELECT * FROM zd3_cust_00\n  WHERE city = 'Delhi'\n  INTO TABLE @DATA(lt_customer).", r => ({ rows: r, result: [], subrc: 4, dbcnt: 0, msg: 'No row matches. The internal table is empty.' })]] },
    { id: 'update', name: 'UPDATE', purpose: 'Update existing rows', code: 'sql-update', syntax: 'UPDATE dbtab SET field = value WHERE condition.\nUPDATE dbtab FROM @row.', text: 'Changes fields in rows that exist. It never creates a row.',
      when: 'You want to change a few fields and leave the others as they are.', not: 'The row may be missing. UPDATE then does nothing, and only `sy-subrc` tells you.',
      errors: ['No WHERE condition: every row in your client is changed.', '`UPDATE dbtab FROM @row` with a half-filled row: empty fields overwrite the stored values.', 'Trying to change a key field to a key that exists.'],
      variants: [
        ['Change one city', "UPDATE zd3_cust_00\n  SET city = 'Chennai'\n  WHERE customer_id = '0001'.", r => ({ rows: r.map(x => x[0] === '0001' ? [x[0], x[1], 'Chennai'] : x), subrc: 0, dbcnt: 1, msg: 'One row matched and was changed.' })],
        ['Key does not exist', "UPDATE zd3_cust_00\n  SET city = 'Chennai'\n  WHERE customer_id = '9999'.", r => ({ rows: r, subrc: 4, dbcnt: 0, msg: 'No row matched, so nothing changed.' })],
        ['Without WHERE', "UPDATE zd3_cust_00 SET city = 'Chennai'.", r => ({ rows: r.map(x => [x[0], x[1], 'Chennai']), subrc: 0, dbcnt: 3, warn: true, msg: 'Every customer now lives in Chennai. A missing WHERE is the most expensive mistake with UPDATE.' })]] },
    { id: 'modify', name: 'MODIFY', purpose: 'Insert or update, decided by the primary key', code: 'sql-modify', syntax: 'MODIFY dbtab FROM @row.\nMODIFY dbtab FROM TABLE @itab.', text: 'For each row: if the key exists, the row is overwritten. If not, it is inserted.',
      when: 'You want the table to contain exactly these rows, no matter whether they existed before.', not: 'An existing key means that something went wrong. MODIFY hides that, INSERT shows it.',
      errors: ['A half-filled row overwrites good data: all fields of the row are written, including the empty ones.', 'Mixing it up with `MODIFY itab`, which changes only memory and never inserts.'],
      variants: [
        ['One existing, one new', 'MODIFY zd3_cust_00 FROM TABLE @customers.\n  " 0002 Ravi, Madurai   and   0004 Kiran, Surat', r => ({ rows: [...r.map(x => x[0] === '0002' ? ['0002', 'Ravi', 'Madurai'] : x), K], subrc: 0, dbcnt: 2, msg: 'Customer 0002 was overwritten and customer 0004 was inserted.' })],
        ['Half-filled row', "MODIFY zd3_cust_00 FROM @( VALUE #( customer_id = '0002' city = 'Madurai' ) ).", r => ({ rows: r.map(x => x[0] === '0002' ? ['0002', '', 'Madurai'] : x), subrc: 0, dbcnt: 1, warn: true, msg: 'The name of Ravi is gone. It was empty in the work area, and MODIFY writes all fields.' })]] },
    { id: 'delete', name: 'DELETE', purpose: 'Remove rows', code: 'sql-delete', syntax: 'DELETE FROM dbtab WHERE condition.', text: 'Removes rows from the database table. After the commit they are gone.', danger: true,
      when: 'The rows are really no longer needed, and no other table refers to them.', not: 'You only want to hide rows in a report. Filter them, or set a status such as C for cancelled.',
      errors: ['`DELETE FROM zd3_cust_00.` without WHERE removes every row of your client.', 'Deleting a customer who still has orders. ABAP SQL does not check the foreign key.', 'Expecting to undo it after `COMMIT WORK`.'],
      variants: [
        ['One customer', "DELETE FROM zd3_cust_00\n  WHERE customer_id = '0003'.", r => ({ rows: r.filter(x => x[0] !== '0003'), subrc: 0, dbcnt: 1, msg: 'One row was removed. The two orders of this customer still exist in the order table.' })],
        ['No match', "DELETE FROM zd3_cust_00\n  WHERE customer_id = '9999'.", r => ({ rows: r, subrc: 4, dbcnt: 0, msg: 'No row matched, so nothing was removed.' })],
        ['Without WHERE', 'DELETE FROM zd3_cust_00.', r => ({ rows: [], subrc: 0, dbcnt: 3, warn: true, msg: 'All customers of your client are gone. Do not run this in class.' })]] }
  ];

  AV.registerModule({
    id: 'classes', title: 'ABAP Classes and Database Tables', summary: 'Write a class, run it with F9, and use it to insert, read, change and delete rows.',
    topics: [
      { id: 'basics', title: 'Class, object, method, attribute', short: 'Class and object', level: 'Fundamental', lead: 'A class is a plan. An object is something built from that plan. You can build many objects from one class.',
        goals: ['explain class, object, method and attribute with an example', 'say why programs are written with classes', 'tell static from instance components'], kw: 'object oriented OOP NEW instance static encapsulation reuse',
        blocks: [
          B.table(['Word', 'In the Book Shop', 'In ABAP'], [['Class', 'The empty form “Book” with fields for title and price', '`CLASS zcl_d3_book_00`'], ['Object', 'One filled form: ABAP Basics, 300.00', '`NEW zcl_d3_book_00( ... )`'], ['Attribute', 'A field on the form', '`DATA title TYPE string`'], ['Method', 'Something you can ask the book: what do 3 copies cost?', '`METHODS get_total`']]),
          B.viz('objectLab', {}, 'Create objects from one class', 'Create two or three books. Every object has its own values. The counter belongs to the class.'),
          B.h('Why classes?'), B.list(['**Order:** data and the code that works on it are in one place.', '**Protection:** private data cannot be changed by accident from outside.', '**Reuse:** other programs call your methods and do not need to know how they work.', '**Testing:** small methods can be tested one by one.', '**It is required:** RAP, runnable classes in Eclipse and modern SAP programming all use classes.'])],
        related: ['classes/structure'], sources: ['class'] },
      { id: 'structure', title: 'Definition, implementation and visibility', short: 'Parts of a class', level: 'Fundamental', lead: 'Every class has two parts. The definition says what exists. The implementation says how it works.',
        goals: ['find the two parts in any class', 'choose public, protected or private', 'read attributes, constants and method declarations'], kw: 'PUBLIC PROTECTED PRIVATE SECTION DEFINITION IMPLEMENTATION CONSTANTS DATA CLASS-DATA METHODS FINAL',
        blocks: [B.code('cls-book'), B.h('Who can see what?'), B.viz('visibility', {}, 'Visibility sections', 'Choose who wants to use the component.'),
          B.note('rule', 'Start private', 'Put attributes in the private section and open only what others need. You can make something public later. Taking it back breaks other programs.')],
        related: ['classes/methods'], sources: ['class', 'visibility'] },
      { id: 'methods', title: 'Methods, parameters and objects', short: 'Methods and objects', level: 'Fundamental', lead: 'Create objects, call methods, pass values in and get a result back.',
        goals: ['create an object with NEW', 'call methods with parameters', 'use => and -> correctly', 'say what a constructor and an interface are for'], kw: 'IMPORTING EXPORTING CHANGING RETURNING constructor NEW CREATE OBJECT interface static method CLASS-METHODS me',
        blocks: [B.code('cls-bookdemo'),
          B.h('Parameters'), B.table(['Kind', 'Direction', 'Use'], [['`IMPORTING`', 'Into the method', 'Values the method needs'], ['`RETURNING VALUE( )`', 'Out, exactly one', 'The result. The call can be used inside an expression'], ['`EXPORTING`', 'Out, any number', 'Several results'], ['`CHANGING`', 'In and out', 'A value that the method changes']]),
          B.h('Static or instance'), B.table(['', 'Instance', 'Static'], [['Declared with', '`DATA`, `METHODS`', '`CLASS-DATA`, `CLASS-METHODS`'], ['Exists', 'Once per object', 'Once per class'], ['Used with', '`object->component`', '`class=>component`'], ['Example', 'The title of a book', 'The number of books created']]),
          B.h('Constructor'), B.p('The method `constructor` runs once for every new object. It makes sure that an object never exists without a title and a price. `class_constructor` is the static version and runs once, before the class is used for the first time.'),
          B.h('Interfaces'), B.p('An interface is a promise: every class that uses it has these methods. The caller does not need to know the class. That is how Eclipse can run your class: it only knows the interface `if_oo_adt_classrun`.'), B.code('cls-intf')],
        exercise: { task: 'Add a method `get_discounted` to `ZCL_D3_BOOK_00`. It takes a percentage and returns the reduced price. Call it for ABAP Basics with 10 percent.', hint: 'The result is 270.00. Calculate `price * ( 100 - percent ) / 100`.' }, related: ['classes/classrun'], sources: ['class', 'methods', 'interfaces'] },
      { id: 'classrun', title: 'A runnable class with IF_OO_ADT_CLASSRUN', short: 'Run a class with F9', level: 'Fundamental', lead: 'One interface turns a class into a small program with console output.',
        goals: ['create a class in Eclipse', 'explain main, out and out->write', 'run it with F9 and read the console'], kw: 'if_oo_adt_classrun main out write F9 console ADT',
        blocks: [B.code('cls-hello'),
          B.table(['Part', 'Purpose'], [['`IF_OO_ADT_CLASSRUN`', 'Tells Eclipse that this class can be run'], ['`MAIN`', 'The method that Eclipse calls'], ['`OUT`', 'The object that represents the console'], ['`OUT->WRITE( )`', 'Writes a text, a number, a structure or a complete internal table'], ['F9', 'Activated class: Run As, ABAP Application (Console)']]),
          B.h('Create the class in Eclipse'), B.steps(['Right-click your package, then **New, ABAP Class**.', 'Enter the name `ZCL_D3_HELLO_00` and a description, then finish the wizard.', 'Choose a transport request if you are asked for one.', 'Type `INTERFACES if_oo_adt_classrun.` in the public section. Place the cursor on it and press **Ctrl+1**: the quick fix can add the empty `main` method for you.', 'Write the code, press **Ctrl+F2** to check and **Ctrl+F3** to activate.', 'Press **F9**. The result appears in the **ABAP Console** view.']),
          B.note('info', 'Pressed F9 and nothing changed?', 'F9 runs the active version. Activate first. If the console view is hidden, open it with **Window, Show View, Console**.')],
        exercise: { task: 'Write your name and the result of 15 * 4 to the console.' }, related: ['classes/itab-ops', 'classes/fill'], sources: ['interfaces'] },
      { id: 'itab-ops', title: 'Prepare data in internal tables', short: 'Internal table operations', level: 'Fundamental', lead: 'Before rows go to the database, they are collected in an internal table. These are the 13 operations you need.',
        goals: ['use each operation in a runnable class', 'predict the output', 'say that none of them changes the database'], kw: 'DATA TYPE TABLE OF VALUE APPEND INSERT READ TABLE LOOP AT MODIFY DELETE CLEAR REFRESH LINES CORRESPONDING',
        blocks: [B.viz('itabOps', { ops: AV.itabOps.map(o => o.id) }, 'All operations', 'Syntax, explanation, runnable example, output and a use case for each.'),
          B.note('rule', 'Memory only', 'All operations on this page work in the memory of the program. The rows reach the database only with ABAP SQL: `INSERT`, `UPDATE`, `MODIFY` or `DELETE` with the name of a **database table**.')],
        related: ['itabs/vs-db', 'classes/sql'], sources: ['insertitab', 'read', 'modifyitab', 'deleteitab', 'corr', 'refresh'] },
      { id: 'sql', title: 'INSERT, SELECT, UPDATE, MODIFY, DELETE', short: 'Database operations', level: 'Fundamental', lead: 'Five statements for working with rows in the database. Try them on a copy of the customer table.',
        goals: ['choose the right statement', 'predict sy-subrc and sy-dbcnt', 'avoid the typical mistakes'], kw: 'ABAP SQL Open SQL sy-subrc sy-dbcnt upsert ACCEPTING DUPLICATE KEYS host variable',
        blocks: [B.viz('dbOps', {}, 'Operation comparison', 'Choose an operation and a case. Compare the rows before and after.'),
          B.h('At a glance'), B.table(['Statement', 'Row exists', 'Row does not exist'], [['`INSERT`', 'Error: sy-subrc 4 or an exception', 'Inserted'], ['`UPDATE`', 'Changed', 'Nothing happens, sy-subrc 4'], ['`MODIFY`', 'Overwritten', 'Inserted'], ['`DELETE`', 'Deleted', 'Nothing happens, sy-subrc 4'], ['`SELECT`', 'Read', 'sy-subrc 4']]),
          B.note('warn', 'DELETE and UPDATE without WHERE', 'These statements change or remove **all** rows of your client. There is no question “Are you sure?”. Write the WHERE condition first, then the rest.')],
        exercise: { task: ['Write a class that adds yourself as customer 0008 in your city.', 'Run it twice. Which `sy-subrc` do you get the second time?'], hint: 'The second time the key exists, so a single-row INSERT gives 4.' }, related: ['classes/transactions', 'itabs/vs-db'], sources: ['insertdb', 'insertsrc', 'select', 'updatedb', 'modifydb', 'deletedb'] },
      { id: 'transactions', title: 'COMMIT, ROLLBACK and errors', short: 'Transactions and errors', level: 'Intermediate', lead: 'A change becomes final only with a commit. Until then you can take everything back.',
        goals: ['explain an LUW', 'save several changes together or not at all', 'handle a duplicate key without a runtime error'], kw: 'COMMIT WORK ROLLBACK WORK LUW logical unit of work sy-subrc sy-dbcnt constraint primary key foreign key client exception CX_SY_OPEN_SQL_DB transaction',
        blocks: [B.viz('luwLab', {}, 'Change, then commit or roll back', 'The left side is what your program sees. The right side is what everybody else sees.'),
          B.h('LUW: logical unit of work'), B.p('An LUW is a group of changes that belong together. A bank transfer takes money from one account and adds it to another. Only one of the two would be wrong. The database keeps all changes since the last commit in one LUW: they are saved together, or undone together.'),
          B.code('sql-luw'),
          B.h('In a class that you run with F9'), B.list(['`COMMIT WORK` ends the LUW and saves the changes.', '`ROLLBACK WORK` ends the LUW and undoes them.', 'A runtime error that you do not catch undoes them too.', 'The system also commits by itself at some points, for example when it sends an HTTP response. Do not rely on that. Write `COMMIT WORK` where your changes are complete.', 'In RAP applications you must not write `COMMIT WORK` yourself. The RAP framework does it.']),
          B.h('sy-subrc and sy-dbcnt'), B.table(['Field', 'Content', 'Watch out'], [['`sy-subrc`', '0: worked. 4: no row found, or at least one row not written.', 'Every statement overwrites it. Check it in the very next line.'], ['`sy-dbcnt`', 'Number of rows that were read or written.', 'The same. Copy it to a variable if you need it later.']]),
          B.h('What the database checks, and what it does not'), B.table(['Rule', 'Checked by ABAP SQL?'], [['Primary key is unique', 'Yes. Single row: sy-subrc 4. `FROM TABLE`: exception `CX_SY_OPEN_SQL_DB`'], ['Value fits the type', 'Yes'], ['Foreign key: the customer exists', 'No. Check it with a SELECT before the INSERT'], ['Fixed values of a domain', 'No'], ['Client', 'Handled for you: the current client is used, and a value in the client field is ignored']]),
          B.note('info', 'SAP LUW', 'Long business transactions use an additional concept, the SAP LUW, which collects changes over several database LUWs and writes them at the end. You meet it again with RAP.')],
        related: ['classes/fill', 'classes/sql'], sources: ['commit', 'rollback', 'dbcommit', 'insertsrc'] },
      { id: 'fill', title: 'Practical: fill the Book Shop tables', short: 'Fill the shop tables', level: 'Fundamental', lead: 'The complete class that writes three customers and six orders. All later lessons use these rows.',
        goals: ['go from an internal table to a database table', 'show success and failure messages', 'check the result in the data preview'], kw: 'ZCL_D3_FILL_00 sample data insert duplicate key data preview',
        blocks: [B.viz('opFlow', {}, 'The way of the data', 'Select a station to see what is there at that moment.'),
          B.code('fill'),
          B.note('warn', 'If you run it twice', 'The second run finds existing keys. The INSERT raises an exception, the class catches it, undoes everything and writes “Nothing was saved”. Your rows from the first run are still there and correct.'),
          B.h('Check the result'), B.steps(['Open the table `ZD3_CUST_00` in Eclipse.', 'Press **F8**. You see three customers.', 'Do the same with `ZD3_ORDER_00`. You see six orders.', 'If the preview was already open, refresh it.']),
          AV.B.table(['ORDER_ID', 'CUSTOMER_ID', 'BOOK_TITLE', 'QUANTITY', 'PRICE', 'ORDER_STATUS'], shop.orders.map(o => [o.id, o.cust, o.title, String(o.qty), shop.money(o.price), o.status]), 'Expected rows in `ZD3_ORDER_00`'),
          B.h('Want to start again?'), B.p('If you changed customers while practising, this version puts the three sample customers back. It uses MODIFY, so it can run many times.'), B.code('fill-again'),
          B.fold('Empty both tables (read this first)', [B.note('warn', 'This deletes your data', 'The two statements below remove **all** customers and orders in your client. Use them only on your own practice tables with your own number at the end. After COMMIT WORK there is no way back.'), B.p('`DELETE FROM zd3_order_00.` and then `DELETE FROM zd3_cust_00.`, followed by `COMMIT WORK.` Afterwards, run `ZCL_D3_FILL_00` again.')])],
        exercise: { task: 'Add a seventh order: 001007 for customer 0002, title RAP in Practice, 2 copies at 400.00, status N. Write a small class for it, so that the fill class stays unchanged. Check it in the data preview.', hint: 'A single-row INSERT with `sy-subrc` is enough. If you want the later results to match this site, delete order 001007 again afterwards, with a WHERE condition.' }, related: ['classes/sql', 'cds/first-view', 'Practical Lab|lab'], sources: ['insertdb', 'insertsrc'] },
      { id: 'compare', title: 'From class to data preview', short: 'The whole flow', level: 'Fundamental', lead: 'A summary of the module: who does what between your class and the rows in SAP HANA.',
        goals: ['describe the path of a row', 'answer which statement to use'], kw: 'flow comparison overview',
        blocks: [B.viz('opFlow', {}, 'ABAP class to data preview', 'Select a station.'), B.viz('dbOps', {}, 'Which statement?', 'Repeat the five operations.'),
          B.table(['Operation', 'Purpose', 'Changes the database?'], AV.dbOps.map(o => ['`' + o.name + '`', o.purpose, o.id === 'select' ? 'No' : 'Yes, after the commit']))],
        related: ['cds/what', 'Quiz|quiz'], sources: ['insertdb', 'select', 'updatedb', 'modifydb', 'deletedb'] }
    ]
  });
})();
