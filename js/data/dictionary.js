/* Module 1: ABAP Dictionary fundamentals */
(() => {
  const B = AV.B;
  AV.registerCode('dic-field', {
    title: 'One data element used in two tables', lang: 'ddl', object: 'ZD3_CUST_00 and ZD3_ORDER_00 (extract)', topic: 'ddic/data-element', level: 'Fundamental',
    segs: [
      ['key customer_id : zd3_e_custid_00 not null;', 'In the customer table, `customer_id` takes its type from the data element. The data element takes it from the domain: NUMC, length 4.'],
      ['customer_id     : zd3_e_custid_00;', 'In the order table, the same data element is used again. Both fields now have the same type, the same label and the same documentation. A foreign key needs exactly this.']
    ]
  });
  AV.registerCode('dic-use-in-abap', {
    title: 'Use a data element in ABAP', lang: 'abap', object: 'Inside a class method', topic: 'ddic/data-element', level: 'Fundamental', frag: true,
    segs: [
      ['DATA customer_id TYPE zd3_e_custid_00.', 'The variable gets the type of the data element, NUMC with length 4. Change the domain later and this variable changes with it.'],
      ["customer_id = '7'.", 'NUMC keeps digits only and fills up with zeros on the left, so the variable now holds `0007`.'],
      ['out->write( customer_id ).', 'Prints the value to the ADT console.']
    ],
    out: '0007'
  });

  AV.registerModule({
    id: 'ddic', title: 'ABAP Dictionary', icon: 'dictionary',
    summary: 'Domains, data elements, tables and keys: how SAP describes data once and uses it everywhere.',
    topics: [
      {
        id: 'overview', title: 'What is the ABAP Dictionary?', short: 'What it is', level: 'Fundamental',
        lead: 'The ABAP Dictionary is the central place where an SAP system describes its data: types, tables and how they belong together.',
        goals: ['say what the Dictionary stores and what it does not store', 'name the objects you create in it', 'explain how a table definition becomes a real table in SAP HANA'],
        kw: 'DDIC data dictionary metadata repository active version',
        blocks: [
          B.h('Why it exists'),
          B.p('Think of a school that writes the rule for a roll number once: four digits, always with zeros in front. Every register follows that rule. The ABAP Dictionary does the same for data. You describe a customer number once, and tables, programs, screens and CDS views all follow the same description.'),
          B.list(['**One definition.** Change the length in one place and every table and program that uses it follows after activation.', '**Checks.** The ABAP compiler knows each type, so many mistakes appear before the program runs.', '**Labels and help.** Texts such as “Customer” are stored with the type and can be translated.', '**Independence.** You define a table in ABAP terms. The system creates the matching table in the database.']),
          B.h('The Dictionary and the database'),
          B.p('The Dictionary holds the **description** of a table. SAP HANA holds the **rows**. When you activate a database table in Eclipse, the system creates or changes the table in SAP HANA to match the description.'),
          B.viz('ddicStack', {}, 'From description to data', 'Select each part to see what it holds.'),
          B.h('Objects you will create'),
          B.table(['Object', 'What it describes', 'Book Shop example'], [
            ['Domain', 'Technical values: type, length, allowed values', '`ZD3_D_CUSTID_00`'], ['Data element', 'Meaning: labels and documentation on top of a type', '`ZD3_E_CUSTID_00`'], ['Database table', 'Rows stored permanently', '`ZD3_CUST_00`'],
            ['Structure', 'A group of fields without storage', 'A row type for a program'], ['Table type', 'An internal table type for use in many programs', 'A list of orders'], ['Search help, lock object', 'Input help for classic screens, and locks', 'Not needed for the Book Shop']]),
          B.note('info', 'Where do CDS views fit?', 'CDS views are not classic Dictionary objects. They have their own source files, called data definitions. Their fields still take types from the Dictionary.')
        ],
        related: ['ddic/domain', 'tables/what', 'cds/what'], sources: ['deftable', 'types']
      },
      {
        id: 'domain', title: 'Domain', level: 'Fundamental',
        lead: 'A domain answers one question: which values are technically allowed?',
        goals: ['create a domain in Eclipse', 'choose type, length and decimals', 'limit the values with fixed values or intervals'], kw: 'ZD3_D_CUSTID_00 NUMC fixed values value range lowercase conversion exit',
        blocks: [
          B.viz('domainLab', {}, 'Build a domain and test a value', 'Change the type and length, then type a value to see what would be stored.'),
          B.h('Technical properties'),
          B.table(['Property', 'Meaning', 'In ZD3_D_CUSTID_00'], [['Data type', 'Kind of value, for example CHAR, NUMC, DEC or DATS', 'NUMC'], ['Length', 'How many characters or digits fit', '4'], ['Decimals', 'Digits after the decimal point. Only for number types such as DEC, CURR and QUAN', 'Not used'], ['Lower case', 'For CHAR values typed on classic screens: keep small letters or change them to capitals', 'Not used'], ['Fixed values and intervals', 'The list or range of allowed values', 'None'], ['Value table', 'A table whose key lists all valid values. It is suggested when you define a foreign key', 'Can be `ZD3_CUST_00`']]),
          B.h('Fixed values'),
          B.p('An order status can be new, shipped or cancelled and nothing else. A domain can store that list, with a text for each value.'),
          B.table(['Fixed value', 'Text'], [['N', 'New'], ['S', 'Shipped'], ['C', 'Cancelled']], 'Example: a domain for the order status'),
          B.note('warn', 'Fixed values do not protect the database', 'Classic input screens check them. An ABAP SQL `INSERT` does not. A program that writes status `X` succeeds unless your code checks it first.'),
          B.h('Value ranges'),
          B.p('Instead of single values you can give an interval, for example 1 to 5 for a star rating. A domain can contain both single values and intervals.'),
          B.h('Reuse'),
          B.p('Many data elements can use one domain. “Customer number” and “Number of the referring customer” mean different things, but both are four digits. They are two data elements on one domain.'),
          B.h('Create it in Eclipse'),
          B.steps(['Right-click your package and choose **New, Other ABAP Repository Object**. Type “Domain” in the search box and select it.', 'Name: `ZD3_D_CUSTID_00`. Description: Customer number. Select **Next**, choose the transport request, then **Finish**.', 'Set **Data Type** to `NUMC` and **Length** to `4`.', 'Press **Ctrl+S** to save and **Ctrl+F3** to activate.'])
        ],
        exercise: { task: 'Create a domain for the order status: type CHAR, length 1, with the fixed values N, S and C and a text for each.', hint: 'The fixed values table is in the same editor, below the data type.', solution: [B.table(['Setting', 'Value'], [['Name', '`ZD3_D_STATUS_00`'], ['Data type', 'CHAR'], ['Length', '1'], ['Fixed values', 'N New, S Shipped, C Cancelled']])] },
        related: ['ddic/data-element', 'Data Types Explorer|types'], sources: ['types', 'charlike']
      },
      {
        id: 'data-element', title: 'Data element', level: 'Fundamental',
        lead: 'A data element adds meaning. The domain says “four digits”. The data element says “customer number”.',
        goals: ['explain why a data element is separate from a domain', 'maintain field labels', 'use the data element in a table and in ABAP code'], kw: 'ZD3_E_CUSTID_00 field label heading search help documentation reuse',
        blocks: [
          B.viz('ddicChain', {}, 'Domain, data element, table field', 'Select a box to see what it adds. Change the length in the domain and watch the others follow.'),
          B.h('What the data element adds'),
          B.table(['Part', 'What it does'], [['Type', 'Comes from a domain, or directly from a built-in type'], ['Field labels', 'Short, medium and long text plus a heading. Screens, the data preview and Fiori apps can show them'], ['Documentation', 'A longer explanation, for example for F1 help'], ['Reuse', 'Any number of table fields, structures, parameters and variables can use it']]),
          B.code('dic-field'), B.code('dic-use-in-abap'),
          B.note('info', 'Do I need a domain every time?', 'No. A data element can use a built-in type directly, such as CHAR with length 40. A domain is useful when several data elements share one technical rule or when you need fixed values.'),
          B.h('Create it in Eclipse'),
          B.steps(['Right-click your package and choose **New, Other ABAP Repository Object, Data Element**.', 'Name: `ZD3_E_CUSTID_00`. Description: Customer number.', 'Set **Category** to Domain and enter `ZD3_D_CUSTID_00` as the type name.', 'Enter “Customer” in the field labels. The editor asks for a length for each label.', 'Save with **Ctrl+S**, activate with **Ctrl+F3**.'])
        ],
        exercise: { task: 'Create a data element for a book title that uses the built-in type CHAR with length 40. Give it the label “Book”.', hint: 'Set the category to Predefined Type instead of Domain.' },
        related: ['ddic/domain', 'ddic/keys', 'tables/fields'], sources: ['tabfield', 'checktab']
      },
      {
        id: 'keys', title: 'Primary key and foreign key', short: 'Primary and foreign keys', level: 'Fundamental',
        lead: 'The primary key identifies one row. A foreign key points from one table to the primary key of another.',
        goals: ['choose a primary key, including one with several fields', 'read a foreign key and name its check table', 'tell one-to-one, one-to-many and many-to-many apart'], kw: 'composite key check table cardinality 1:1 1:n m:n relationship',
        blocks: [
          B.h('Primary key'),
          B.p('Two rows can never have the same primary key. In `ZD3_CUST_00` the key is `client` and `customer_id`. There can be only one customer 0001 in a client.'),
          B.h('Composite primary key'),
          B.p('A key with more than one field is a composite key. Order items are a good example: item 001 exists in many orders, so only order number **and** item number together identify a row.'),
          B.table(['ORDER_ID (key)', 'ITEM_NO (key)', 'ITEM_TEXT'], [['001001', '001', 'Printed book'], ['001001', '002', 'Bookmark'], ['001002', '001', 'Printed book']], 'The same item number can appear again in another order'),
          B.h('Foreign key and check table'),
          B.p('`ZD3_ORDER_00-CUSTOMER_ID` refers to the key of `ZD3_CUST_00`. The order table is the **foreign key table**. The customer table is the **check table**, because it holds the valid values.'),
          B.viz('erd', {}, 'Customers and their orders', 'Select a customer or an order to follow the relationship.'),
          B.note('warn', 'A foreign key does not block ABAP SQL', 'In the Dictionary, a foreign key drives input checks and value help on classic screens. SAP’s documentation says it plainly: writes with ABAP SQL are not checked automatically. An `INSERT` with customer 9999 works, so your program has to check.'),
          B.h('Cardinality'),
          B.p('Cardinality says how many rows on one side can belong to one row on the other side.'),
          B.viz('cardinality', {}, 'See the three relationships', 'Choose one and look at the lines between the rows.')
        ],
        exercise: { task: 'A library lends books to students. One student can borrow many books over time, and one book can be borrowed by many students. Which tables do you need, and which key does each have?', hint: 'A many-to-many relationship needs a third table between the two.', solution: [B.table(['Table', 'Primary key', 'Foreign keys'], [['Student', 'client, student number', 'None'], ['Book', 'client, book number', 'None'], ['Loan', 'client, loan number', 'Student number, book number']])] },
        related: ['tables/foreign-keys', 'associations/basics'], sources: ['fkeyrule', 'checktab', 'fkey']
      }
    ]
  });
})();
