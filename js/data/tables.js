/* Module 4: database table creation */
(() => {
  const B = AV.B;
  const head = (label) => [
    [`@EndUserText.label : '${label}'`, 'The short description of the table. It is shown in Eclipse and can be translated.'],
    ['@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE', 'Nobody may add fields to this table with an append structure. This is a common choice for your own small tables. See the [other values](#/annotations/enhancement-category).'],
    ['@AbapCatalog.tableCategory : #TRANSPARENT', 'A normal database table: one table in the Dictionary, one table with the same name and columns in SAP HANA.'],
    ['@AbapCatalog.deliveryClass : #A', 'Application data. The rows are written by application programs, for example customers and orders.'],
    ['@AbapCatalog.dataMaintenance : #RESTRICTED', 'The rows can be displayed in the data preview but not edited there.']
  ];
  AV.registerCode('tab-cust', {
    title: 'Customer table', lang: 'ddl', object: 'ZD3_CUST_00', topic: 'tables/customer', level: 'Fundamental',
    segs: [...head('Book Shop customers'),
      ['define table zd3_cust_00 {', 'Starts the definition. The name here must be the name you gave in the wizard. Your own objects start with Z or Y.'], ['', ''],
      ['  key client      : abap.clnt not null;', 'The client field makes the table client-dependent. It must be the first key field. ABAP SQL fills it and filters on it for you.'],
      ['  key customer_id : zd3_e_custid_00 not null;', 'Second key field. It takes its type and label from the data element. Client and customer number together identify one row.'],
      ['  customer_name   : abap.char(40);', 'Text with up to 40 characters, using a built-in type directly. No `key`, so names can repeat.'],
      ['  city            : abap.char(30);', 'Text with up to 30 characters.'], ['', ''], ['}', 'Ends the definition. Activate with Ctrl+F3 and the system creates the table in SAP HANA.']],
    run: 'Activate with **Ctrl+F3**, then press **F8** for the data preview. The table is empty until the fill class has run.',
    out: { title: 'Data preview after the fill class has run', head: ['CLIENT', 'CUSTOMER_ID', 'CUSTOMER_NAME', 'CITY'], rows: AV.shop.customers.map(c => ['100', c.id, c.name, c.city]) }
  });
  AV.registerCode('tab-order', {
    title: 'Order table with a foreign key', lang: 'ddl', object: 'ZD3_ORDER_00', topic: 'tables/order', level: 'Fundamental',
    segs: [...head('Book Shop orders'),
      ['define table zd3_order_00 {', 'Starts the order table.'], ['', ''],
      ['  key client   : abap.clnt not null;', 'Client field, first key field.'],
      ['  key order_id : abap.numc(6) not null;', 'Order number with 6 digits. Zeros in front are kept, as in 001001.'],
      ['  @AbapCatalog.foreignKey.keyType : #NON_KEY', 'Describes the foreign key field below: it does not help to identify an order row.'],
      ['  @AbapCatalog.foreignKey.screenCheck : true', 'Classic input screens check the value against the customer table. ABAP SQL does not.'],
      ['  customer_id  : zd3_e_custid_00\n    with foreign key [0..*,1] zd3_cust_00', 'The customer of this order. A field needs a data element to have a foreign key. `zd3_cust_00` is the check table. `[0..*,1]`: any number of orders for one customer, and exactly one customer for each order.'],
      ['      where client      = zd3_order_00.client\n        and customer_id = zd3_order_00.customer_id;', 'Matches every key field of the customer table with a field of the order table.'],
      ['  book_title   : abap.char(40);', 'Title of the book. A larger project would use a separate book table.'],
      ['  quantity     : abap.int4;', 'Whole number of copies.'],
      ['  price        : abap.dec(9,2);', 'Price of one copy: 9 digits in total, 2 of them after the decimal point. Real projects use a currency amount instead. See [money in CDS](#/learn/advanced/semantics).'],
      ['  order_date   : abap.dats;', 'Date stored as eight digits, YYYYMMDD.'],
      ['  order_status : abap.char(1);', 'One letter: N new, S shipped, C cancelled.'], ['', ''], ['}', 'Ends the definition.']],
    run: 'Activate the customer table first. The foreign key needs an active check table.',
    out: { title: 'Data preview after the fill class has run', head: ['CLIENT', 'ORDER_ID', 'CUSTOMER_ID', 'BOOK_TITLE', 'QUANTITY', 'PRICE', 'ORDER_DATE', 'ORDER_STATUS'], rows: AV.shop.orders.map(o => ['100', o.id, o.cust, o.title, o.qty, AV.shop.money(o.price), '2026-12-30', o.status]), num: [4, 5] }
  });
  AV.registerCode('tab-item', {
    title: 'Table with a composite key', lang: 'ddl', object: 'ZD3_ITEM_00', topic: 'tables/fields', level: 'Intermediate',
    segs: [...head('Book Shop order items'), ['define table zd3_item_00 {', 'A child table: every row belongs to one order.'], ['', ''],
      ['  key client   : abap.clnt not null;', 'Client field.'], ['  key order_id : abap.numc(6) not null;\n  key item_no  : abap.numc(3) not null;', 'Together with the client, these two fields form the key. Item 001 can exist once in every order.'], ['  item_text    : abap.char(40);', 'What the item is.'], ['', ''], ['}', 'Ends the definition.']],
    run: 'This table is used in the topic about [parent and child](#/learn/associations/composition).'
  });

  AV.registerModule({
    id: 'tables', title: 'Database Tables', icon: 'table', summary: 'Create the Book Shop customer and order tables, line by line.',
    topics: [
      { id: 'what', title: 'What is a database table?', short: 'What it is', level: 'Fundamental', lead: 'A database table keeps rows after the program has ended. Everything in the Book Shop starts with two of them.',
        goals: ['describe a transparent table', 'explain what the client field does', 'tell a database table from an internal table'], kw: 'transparent table client dependent mandt global temporary table cluster pool',
        blocks: [
          B.h('Transparent table'), B.p('Nearly every table you create is a **transparent table**. Its definition in the Dictionary and the table in SAP HANA have the same name and the same columns.'),
          B.table(['Category', 'Use'], [['`#TRANSPARENT`', 'Rows that must stay: customers, orders, products'], ['`#GLOBAL_TEMPORARY`', 'Rows needed only during one database transaction. They must be gone before it ends']]),
          B.h('Client dependency'), B.p('One SAP system can hold several clients, which are separate areas of business data. A table whose first key field has the type `abap.clnt` is client-dependent.'),
          B.viz('clientViz', {}, 'The same table, seen from two clients', 'Log on to a client and read the table with SELECT. You do not write the client in your code.'),
          B.note('rule', 'Do not put a value in the client field', 'ABAP SQL uses the client you are logged on to. A value that you write into the client field of a row is ignored on INSERT.'),
          B.h('Parts of a table'), B.table(['Part', 'Question it answers'], [['Annotations', 'What kind of table is it, and who may change it?'], ['Key fields', 'Which fields identify a row?'], ['Other fields', 'What do we store about it?'], ['Data element or built-in type', 'Which values fit in the field?'], ['Foreign key', 'Which other table lists the valid values?']])
        ], related: ['tables/customer', 'itabs/vs-db'], sources: ['deftable', 'tabprops', 'insertsrc'] },
      { id: 'customer', title: 'Create the customer table', short: 'Customer table', level: 'Fundamental', lead: 'The first Book Shop table has four fields. Select each line to see why it is there.',
        goals: ['write a table definition', 'explain the five annotations at the top', 'activate the table and open its data preview'], kw: 'ZD3_CUST_00 define table',
        blocks: [B.code('tab-cust'), B.h('Create it in Eclipse'), B.steps(['Right-click your package and choose **New, Other ABAP Repository Object, Database Table**.', 'Name: `ZD3_CUST_00`. Description: Book Shop customers.', 'Replace the template with the code above. Press **Ctrl+F2** to check it.', 'Press **Ctrl+F3** to activate, then **F8** to open the data preview.']),
          B.note('warn', 'Changing a table that already has rows', 'Making a field shorter or changing its type can need a conversion of the stored rows. In a class, it is easier to delete the test rows first, then change the table and fill it again.')],
        exercise: { task: 'Add a field `email` with up to 80 characters to your customer table, activate it, and look at the data preview. What do existing rows show in the new column?', hint: 'New fields without `not null` do not need a value. In ABAP, an empty CHAR field reads as blanks.' }, related: ['tables/order', 'Annotations Explorer|annotations', 'Practical Lab|lab'], sources: ['deftable', 'tabprops', 'tabfield'] },
      { id: 'order', title: 'Create the order table', short: 'Order table', level: 'Fundamental', lead: 'The order table stores one row for each order and points to a customer.',
        goals: ['choose a suitable type for each field', 'write a foreign key with its cardinality', 'activate tables in the right order'], kw: 'ZD3_ORDER_00 with foreign key check table',
        blocks: [B.code('tab-order'), B.h('See the structure'), B.viz('tableStructure', { table: 'order' }, 'Table structure visualizer', 'Choose a table and select a field to see its type, purpose, key status and relationship.')],
        related: ['tables/foreign-keys', 'ddic/keys'], sources: ['tabfield', 'fkey'] },
      { id: 'fields', title: 'Fields, keys and types', short: 'Fields and keys', level: 'Fundamental', lead: 'Each line inside the braces defines one field. Three decisions matter: key or not, data element or built-in type, and whether it can be empty.',
        goals: ['decide which fields belong to the key', 'choose between a data element and a built-in type', 'explain NOT NULL'], kw: 'not null initial key composite built-in type abap.',
        blocks: [
          B.table(['Decision', 'Choose this', 'When'], [['Key', '`key field : ...;`', 'The field helps to identify exactly one row'], ['Data element', '`zd3_e_custid_00`', 'The field has a business meaning that other tables share, or it needs a foreign key'], ['Built-in type', '`abap.char(40)`', 'The field is used only here and needs no shared label'], ['Not null', '`not null`', 'Always for key fields. For others when the database must never store null']]),
          B.h('A key with more than one business field'), B.code('tab-item'),
          B.note('info', 'Order of the fields', 'Key fields come first, without gaps, and the client is the first of them.')],
        related: ['ddic/keys', 'Data Types Explorer|types'], sources: ['tabfield', 'types'] },
      { id: 'foreign-keys', title: 'Foreign keys in a table', short: 'Foreign keys', level: 'Intermediate', lead: 'A foreign key documents that a field refers to another table and lets classic screens check it.',
        goals: ['read every part of the foreign key syntax', 'name what a foreign key does and does not check', 'fix the most common activation error'], kw: 'keyType screenCheck check table where clause',
        blocks: [
          B.table(['Part of the syntax', 'Meaning'], [['`@AbapCatalog.foreignKey.keyType`', '`#KEY`, `#NON_KEY` or `#TEXT_KEY`: the role of the field in this table'], ['`@AbapCatalog.foreignKey.screenCheck`', '`true` or `false`: check the value on classic input screens'], ['`with foreign key`', 'Starts the foreign key'], ['`[0..*,1]`', 'Any number of orders for a customer, exactly one customer for an order'], ['`zd3_cust_00`', 'The check table'], ['`where ...`', 'Matches each key field of the check table with a field of this table']]),
          B.viz('erd', {}, 'Follow the relationship'),
          B.h('What it checks'), B.table(['Action', 'Is the customer number checked?'], [['Typing an order on a classic SAP screen', 'Yes, if screenCheck is true'], ['`INSERT` or `UPDATE` with ABAP SQL', 'No'], ['Reading with a CDS association', 'No. A missing customer gives an empty name']]),
          B.note('warn', 'If activation fails', 'Check three things: the check table is active, both fields use the same type (best: the same data element), and every key field of the check table appears in the `where` part.')],
        exercise: { task: 'Insert an order for customer 9999 with a small class. Does the INSERT work? Then check it yourself: read `ZD3_CUST_00` first and write the order only if the customer exists.', hint: '`SELECT SINGLE @abap_true FROM zd3_cust_00 WHERE customer_id = @id INTO @DATA(exists).`' }, related: ['ddic/keys', 'classes/transactions'], sources: ['fkey', 'fkeyrule'] }
    ]
  });
})();
