/* Day 4 lessons: six topics, one for each module of the training plan. Code is in day4-code.js, sample data in day4-base.js. */
(() => {
  const B = AV.B, D4 = AV.d4, m = AV.shop.money;
  /* Says plainly if students can run something. k: yes | part | no */
  const run = (k, text) => B.html(`<p class="d4-run ${k}"><b>${{ yes: 'Runs in the training system', part: 'Runs with preparation', no: 'Theory' }[k]}</b><span>${AV.t(text)}</span></p>`);
  const ref = (id, title) => B.fold(title, [B.code(id)]);

  const joins = {
    id: 'joins', title: 'ABAP SQL: SELECT and joins', short: 'SELECT and joins', level: 'Fundamental',
    lead: 'Read rows from one table, read exactly one row, and combine two tables. The playground shows why two joins on the same tables can return a different number of rows.',
    goals: ['Read many rows with `SELECT` and one row with `SELECT SINGLE`', 'Filter on the database with `WHERE`', 'Choose between `INNER JOIN` and `LEFT OUTER JOIN`', 'Explain where null values come from'],
    kw: 'select single where inner join left outer join null sy-subrc sy-dbcnt playground day 4',
    blocks: [
      B.h('SELECT and WHERE'),
      B.p('`SELECT` reads rows from a database table or a CDS view into ABAP variables. `WHERE` says which rows you want. The database does the filtering, so only the matching rows travel to your program.'),
      B.table(['Part', 'Meaning'], [['`SELECT FROM zd3_cust_00`', 'Where the data comes from'], ['`FIELDS customer_id, city`', 'Which columns you need'], ['`WHERE city = \'Chennai\'`', 'Which rows you need'], ['`ORDER BY customer_id`', 'In which order'], ['`INTO TABLE @DATA(rows)`', 'Where ABAP stores the result']], 'The parts of a SELECT statement'),
      B.viz('day4Select', {}, 'Watch which rows are read', 'Choose a statement. Rows that the database returns are green.'),
      B.h('SELECT SINGLE'),
      B.p('Use `SELECT SINGLE` when you know the complete key and want one row. The result goes into a structure, not into an internal table. Check `sy-subrc` afterwards: 0 means found, 4 means not found.'),
      B.note('warn', 'Without the full key the row is not certain', 'If several rows match, `SELECT SINGLE` returns one of them, and you cannot know which one. `ORDER BY` is not allowed with `SINGLE`. To get the first row of a sorted list, use `ORDER BY` with `UP TO 1 ROWS`.'),
      B.code('d4-select'),
      B.h('INNER JOIN and LEFT OUTER JOIN'),
      B.p('A join puts columns of two tables into one result. The `ON` condition says which rows belong together. Here an order belongs to a customer when both have the same `customer_id`.'),
      B.list(['**INNER JOIN** returns only rows that have a match in both tables.', '**LEFT OUTER JOIN** returns every row of the left table. If there is no match on the right, the columns of the right table are filled with null.']),
      B.viz('day4Join', {}, 'Join playground', 'Change the join type, swap the tables, or remove the demo rows. The code and the result follow.'),
      B.h('Why the row counts can differ'),
      B.list(['**A left row without a match** is dropped by the inner join and kept by the left outer join. This makes the left outer result larger.', '**A left row with several matches** appears several times in both joins. A customer with two orders gives two rows.', '**If every left row has a match**, both joins return the same rows. This is the case in the original Book Shop data.', '**An unmatched row of the right table** never appears in either of the two joins. Swap the tables to see it.']),
      B.note('info', 'Null in the database, initial value in ABAP', 'An ABAP variable cannot hold null. When the result arrives in the program, a null becomes the initial value: spaces for text, 0 for numbers. In the statement itself you can still test for it with `IS NULL`, or replace it with `coalesce( )`.'),
      B.note('warn', 'A WHERE condition can undo the outer join', '`WHERE ord~order_status = \'N\'` on a column of the right table removes all rows with null, because null is not equal to N. The result then looks like an inner join. If the condition should only limit the right table, put it into the `ON` condition.'),
      B.viz('day4Editor', { id: 'joins', label: 'Your ABAP class for the exercise below', rows: 12, name: 'zcl_d4_joins_00' }, 'Write your solution', 'Plan your code here, or keep notes. Then run it in ADT.')
    ],
    exercise: {
      task: ['Create a class `ZCL_D4_JOINS_00`. Read all orders with the customer name, once with `INNER JOIN` and once with `LEFT OUTER JOIN`. The order table is on the left. Print the number of rows and the rows of both results.', 'With the Book Shop data both results are equal, because every order has a customer. To see a difference, insert one order with the unknown customer `0099` at the start of the class and call `ROLLBACK WORK` after the two reads. The rollback removes the test row again.'],
      hint: 'The two statements differ in one line only: `INNER JOIN` or `LEFT OUTER JOIN`. Give both tables a short alias name, and write `alias~column` everywhere.',
      solution: [B.code('d4-joins')]
    },
    related: ['day4/analytical', 'day4/exam', 'Database Tables|learn/tables', 'CDS Associations|learn/associations'], sources: ['select', 'd4single', 'd4where', 'd4join', 'd4null']
  };

  const analytical = {
    id: 'analytical', title: 'Analytical CDS: dimension, cube and consumption', short: 'Analytical CDS', level: 'Advanced', flags: ['Framework-dependent parts'],
    lead: 'Analytical reports answer questions such as: how much did each customer buy? You build a small model with three CDS views and learn which annotation belongs to which job.',
    goals: ['Explain dimension, cube and consumption view', 'Tell measures and dimension fields apart', 'Add labels, filter fields, table columns and a value help', 'Say what is needed before a view can be used through OData', 'Protect a view with an access control'],
    kw: 'cube dimension fact measure aggregation odata service binding definition value help ui annotations lineitem selectionfield authorization dcl ina analytical query star',
    blocks: [
      B.h('The architecture'),
      B.p('Each layer has one job. The tables store the data. The dimension describes, the cube measures, and the consumption view prepares the data for one use. The service objects at the end open the door to the outside.'),
      B.viz('day4Arch', {}, 'From the table to the user', 'Select a box to read what it does and which annotations matter there.'),
      B.note('info', 'Two ways to the user', 'An app that uses **OData** reads a normal CDS view entity. An **analytical client** reads an analytical query through the protocol InA. Release 7.58 offers both. They are different objects with different service bindings. The training mainly uses the OData way, because you can test it with the preview in ADT.'),

      B.h('Four kinds of annotations'),
      B.p('Annotations describe a view. They do not select data. Different programs read different annotations, so always ask: who reads this?'),
      B.viz('day4Anno', {}, 'Who reads which annotation?', 'Filter by purpose.'),

      B.h('Step A: the customer dimension'),
      run('yes', 'The view is an ordinary CDS view entity. The analytical annotations have an effect only when the analytical engine reads it.'),
      B.p('A **dimension** answers who, what, where or when. It has one row for each thing it describes, here for each customer, and it holds texts and attributes such as the city. It contains no numbers to add up. Several cubes can share the same dimension.'),
      B.code('d4-dim'),

      B.h('Step B: the order cube'),
      run('yes', 'You can preview the cube and read it with ABAP SQL. Automatic aggregation needs the analytical engine.'),
      B.p('A **cube** holds the facts, one row for each order, and links them to dimensions. Its elements have two roles.'),
      B.table(['Role', 'Question', 'In our cube', 'What a report does with it'], [['Measure', 'How much? How many?', '`Quantity`, `Amount`, `Price`, `OrderCount`', 'Aggregates it: adds it, or takes the smallest or largest value'], ['Dimension field', 'Who, what, where, when?', '`CustomerId`, `City`, `BookTitle`, `OrderDate`', 'Groups and filters by it']], 'Measures and dimension fields'),
      B.p('**Aggregation** turns many rows into few rows. The annotation `@Aggregation.default` tells the analytical engine how to do it for each measure.'),
      B.code('d4-cube'),
      B.viz('day4Cube', {}, 'Aggregate the order cube', 'Choose how to group. This is what an analytical client does when a user drags a field into the report.'),
      B.note('warn', 'Not every number can be added', 'The sum of quantities and the sum of amounts are useful. The sum of prices is not. If you forget the annotation, the engine has to guess: an integer becomes a dimension field, and a decimal becomes a measure without a safe aggregation.'),

      B.h('Step C: the consumption view'),
      run('yes', 'Preview and ABAP SQL work at once. The UI annotations become visible in a Fiori elements app, for example in the preview of the service binding.'),
      B.p('The consumption view serves one report: sales per customer. First create the value help, because the consumption view refers to it.'),
      B.code('d4-vh'),
      B.code('d4-cons'),
      B.viz('day4Fiori', {}, 'What the UI annotations change', 'Switch annotations on and off. The data stays the same, only the screen changes.'),
      B.code('d4-report'),

      B.h('From the view to an OData service'),
      run('part', 'Publishing a service needs the right authorizations. On-premise systems can need an administrator for this step.'),
      B.note('warn', 'A CDS view is not an OData service', 'Activating a view with UI annotations gives you a view with UI annotations, nothing more. You also need a **service definition**, which lists the exposed entities, and a **service binding**, which adds the protocol and the address.'),
      B.viz('day4Service', {}, 'Which object is still missing?', 'Create the objects one after the other and try the address after each step.'),
      B.code('d4-service'),
      B.steps(['Right-click the service definition and choose **New Service Binding**.', 'Enter the name `ZD4_UI_CUSTSALES_O4_00` and the binding type **OData V4 - UI**.', 'Activate the binding, then choose **Publish** in its editor. If the button is not available, an administrator publishes the service group in transaction `/IWFND/V4_ADMIN`.', 'Select the entity `CustomerSales` and choose **Preview**. ADT opens a Fiori elements list with your filters and columns.', 'An OData client can now ask for rows, for example with `CustomerSales?$filter=City eq \'Chennai\'`.']),
      B.note('info', 'You can meet an older way', 'Older projects use `@OData.publish: true` in a DDIC-based view (`define view`). View entities use a service definition and a service binding instead.'),

      B.h('The analytical query'),
      run('part', 'You can create and activate the query. To see a result you need a service binding of an InA type and an analytical client, such as SAP Analytics Cloud.'),
      B.p('In release 7.58 an analytical query on a view entity is a **transient projection view** with the provider contract `analytical_query`. In older code you can find `@Analytics.query: true` on a DDIC-based view. SAP describes the projection view as the improved successor.'),
      B.code('d4-query'),
      ref('d4-service-ina', 'Service definition for the query'),

      B.h('Authorization: who sees which rows'),
      run('yes', 'The role with a fixed value runs at once. The version with an authorization object needs an administrator.'),
      B.p('`@AccessControl.authorizationCheck` does not check anything itself. It says how ABAP SQL treats access controls for this view. The rule itself is written in an own object, the **access control**, in the language DCL.'),
      B.table(['Value', 'Meaning'], [['`#CHECK`', 'Access control is used. ADT warns if none exists.'], ['`#NOT_REQUIRED`', 'Access control is used if it exists. No warning if it does not.'], ['`#MANDATORY`', 'Access control must exist. Reading without it causes a runtime error.'], ['`#NOT_ALLOWED`', 'Access control is ignored. Required for analytical queries, which use the rules of the cube.']], 'Values you will use'),
      B.code('d4-dcl'),
      B.viz('day4Access', {}, 'Are access rules passed on?', 'A user reads the cube and the consumption view with ABAP SQL. Change the rules and compare.'),
      B.code('d4-dcl2'),
      ref('d4-pfcg', 'How real projects write the rule'),
      B.note('rule', 'Set the cube back to full access', 'Remove the `where` line from the access control of the cube when you are done. The other examples of Day 4 expect all rows.')
    ],
    exercise: {
      task: ['Build the model in ADT in this order: `ZD4_I_CUSTDIM_00`, `ZD4_I_ORDERCUBE_00`, `ZD4_VH_CUSTOMER_00`, `ZD4_C_CUSTSALES_00`. Preview each view with F8 before you go on.', 'Then add one more measure to the consumption view: the highest single price a customer paid, with the label `Highest price`.'],
      hint: 'Use `max( Sales.Price ) as HighestPrice`. An aggregate does not go into `group by`. Give it a `@UI.lineItem` with the position 70.',
    },
    related: ['day4/theory', 'day4/challenge', 'Advanced CDS|learn/advanced', 'Annotations Explorer|annotations'], sources: ['d4measure', 'd4apv', 'd4apvdef', 'd4cubes', 'fwanno', 'd4service', 'd4binding', 'd4access', 'd4inherit', 'role']
  };

  const rep = D4.enrolReport();
  const challenge = {
    id: 'challenge', title: 'Coding challenge: enrolment report', short: 'Coding challenge', level: 'Advanced',
    lead: 'Now you work alone. Use what you built for the Book Shop and transfer it to a new subject.',
    goals: ['Plan a small CDS model from a requirement', 'Aggregate rows per course, including courses without rows', 'Provide a value help for the course'],
    kw: 'challenge course enrolment report value help independent instructor solution hints',
    blocks: [
      B.h('Requirement'),
      B.note('info', 'Your task', '**Build an enrolment report per course, with a value help for course.**'),
      B.list(['One row for each course, with the course ID and the title', 'The number of enrolments, and the number of active enrolments', 'The date of the last enrolment', 'A course without enrolments must appear with 0', 'Users can filter by course and pick the course from a value help', 'Columns have readable labels']),
      B.h('Table structure assumptions'),
      B.p('A training office stores courses and enrolments. One course can have many enrolments. Create the two tables and run the fill class before you start.'),
      ref('d4-t-course', 'Table of courses: ZD4_COURSE_00'), ref('d4-t-enrol', 'Table of enrolments: ZD4_ENROL_00'), ref('d4-fill-course', 'Class that fills both tables: ZCL_D4_FILLCRS_00'),
      B.table(['Course', 'Title', 'Credits'], D4.courses.map(c => [c.id, c.title, String(c.credits)]), 'Sample courses'),
      B.table(['Enrolment', 'Course', 'Student', 'Date', 'Status'], D4.enrolments.map(e => [e.id, e.course, e.student, D4.date(e.date), e.status]), 'Sample enrolments. A is active, D is dropped.'),
      B.h('Expected output'),
      B.p('Your report must show these rows for the sample data. The order of the rows does not matter. Your names can be different.'),
      B.table(['Course', 'Title', 'Enrolments', 'Active', 'Last enrolment'], rep.map(r => [r.id, r.title, String(r.count), String(r.active), r.last ? D4.date(r.last) : null]), 'Enrolment report'),
      B.h('Checklist of objects'),
      B.p('Tick an object when it is active in ADT. The ticks are saved in this browser.'),
      B.viz('day4Checklist', { id: 'challenge', items: [['vh', 'Value help view for the course, for example `ZD4_VH_COURSE_00`'], ['enrol', 'Basic view on the enrolments, for example `ZD4_I_ENROLMENT_00`'], ['report', 'Report view with the aggregation, for example `ZD4_C_ENROLREPORT_00`'], ['anno', 'Annotations in the report: labels, table columns, a filter field and the value help'], ['test', 'A test: data preview with F8, or a class that prints the report'], ['zero', 'Checked: the course without enrolments appears with 0']] }, 'Required CDS objects'),
      B.h('Hints'),
      B.p('Try on your own first. Open a hint only when you are stuck.'),
      B.viz('day4Hints', { hints: [
        '**Start with a plan.** Which table has one row for each course? The report must have one row for each course too, so that table comes first after `from`.',
        '**Think about C004.** It has no enrolment. Which join keeps rows of the left table that have no match?',
        '**Value help.** Look at `ZD4_VH_CUSTOMER_00` from the analytical lesson. You need the same pattern with the course ID as key and the title as text.',
        '**Counting.** `count( * )` counts rows, also the one row of a course without enrolments. `count( distinct ... )` on the enrolment ID ignores null.',
        '**Counting only active rows.** Add a helper element with `case ... when \'A\' then 1 else 0 end` in the enrolment view, and use `sum` in the report. What happens for C004, and what can `coalesce` do about it?',
        '**Annotations.** On the course element you need four: a label, `@UI.selectionField`, `@UI.lineItem` and `@Consumption.valueHelpDefinition` with the name and the key element of your value help view. Every element without an aggregate belongs into `group by`.'] }, 'Hints, one at a time'),
      B.h('Your code'),
      B.viz('day4Editor', { id: 'challenge', label: 'Your CDS views for the challenge', rows: 18, name: 'ZD4_C_ENROLREPORT_00' }, 'Write your solution', 'The text is saved in this browser while you type.'),
      B.h('Instructor section'),
      B.p('For the discussion at the end. This is a reminder to try first, not a lock: everybody who opens this page can show the solution.'),
      B.viz('day4Reveal', { id: 'challenge', mode: 'instructor', title: 'Reference solution', codes: ['d4-s-vh', 'd4-s-enrol', 'd4-s-report', 'd4-s-class', 'd4-s-service'] }, 'Solution of the challenge')
    ],
    related: ['day4/analytical', 'day4/joins'], sources: ['join', 'aggr', 'groupby', 'coalesce', 'fwanno']
  };

  const exam = {
    id: 'exam', title: 'Timed practice: CDS association exam', short: 'Timed exam practice', level: 'Intermediate',
    lead: 'Work as in an exam: 40 minutes to write the code, then 20 minutes to check it.',
    goals: ['Write a CDS view entity with an association in limited time', 'Choose the cardinality and the ON condition', 'Read the view in a class with `IF_OO_ADT_CLASSRUN`', 'Find your own mistakes in a review'],
    kw: 'timer exam association cardinality books publisher if_oo_adt_classrun on condition mistakes 40 minutes 20 minutes review',
    blocks: [
      B.h('The question'),
      B.note('info', 'Exam question', '**Create a CDS view of books with their publisher through an association, and read it in an ABAP class.**'),
      B.viz('day4Timer', {}, 'Exam timer', 'The time goes on when you open another page. You can pause it.'),
      B.h('The two tables'),
      B.p('Each book has the ID of its publisher. Create the tables and fill them before you start the timer. The publisher `P09` of the last book does not exist. This is on purpose.'),
      ref('d4-t-pub', 'Table of publishers: ZD4_PUB_00'), ref('d4-t-book', 'Table of books: ZD4_BOOK_00'), ref('d4-fill-book', 'Class that fills both tables: ZCL_D4_FILLBOOK_00'),
      B.h('Association, cardinality and ON'),
      B.p('An **association** describes how a row finds related rows in another entity. It is a join that waits: the database performs it only when somebody asks for a field of the target.'),
      B.viz('day4Assoc', {}, 'Follow the association', 'Choose a direction, then select a row of the source.'),
      B.table(['Written in words', 'Numeric form', 'Meaning for the target'], [['`association of many to one`', '`association [0..1] to`', 'At most one row. This is also the default.'], ['`association of many to exact one`', '`association [1..1] to`', 'Always exactly one row'], ['`association of one to many`', '`association [0..*] to`', 'Any number of rows']], 'Cardinality. SAP recommends the form in words, because it also names the source side.'),
      B.note('warn', 'The cardinality is a promise', 'The database trusts it and does not check it. If you write many to one, but a book has two publishers, the result can be wrong.'),
      B.h('Write your code'),
      B.p('Write both parts yourself. This page does not run or check your code. Copy it into ADT, activate it there and test it with F8 and F9.'),
      B.viz('day4Editor', { id: 'exam-cds', label: 'CDS view entities', rows: 16, name: 'ZD4_I_BOOK_00' }, 'Part 1: the CDS view'),
      B.viz('day4Editor', { id: 'exam-abap', label: 'ABAP class', rows: 16, name: 'zcl_d4_books_00' }, 'Part 2: the ABAP class'),
      B.h('Data preview and expected output'),
      B.p('Compare the data preview of your view (F8) with this table. Your column names can be different.'),
      B.viz('day4Preview', {}, 'Expected data preview', 'Decide which elements the view has. See when the association is really used.'),
      B.html(`<figure class="code">${AV.output(AV.code['d4-e-class'].out)}</figure>`),
      B.p('The class prints one line for each book. Your formatting can be different, but the six books and five publisher names must be there.'),
      B.h('Common mistakes'),
      B.table(['Mistake', 'What happens', 'Correction'], [
        ['The field of the ON condition is not in the element list', '`$projection.PublisherId` is unknown, the view cannot be activated', 'Add `publisher_id as PublisherId` to the list'],
        ['Table field after `$projection`, for example `$projection.publisher_id`', 'Error, because `$projection` knows only the element names of this view', 'Write `$projection.PublisherId`'],
        ['ON condition compares the wrong fields, for example two titles', 'The view is active, but all publisher names are empty', 'Compare the publisher ID of the book with the key of the publisher'],
        ['Cardinality `of one to many` in the book view', 'Warning when you use a field of the publisher, and possibly more rows than books', 'From the book it is `of many to one`'],
        ['`_Publisher` is not in the element list', 'The class cannot use the path `\\_Publisher-City`', 'Expose the association: add `_Publisher` to the list'],
        ['Period instead of backslash and hyphen in ABAP', 'Syntax error in the class', 'CDS writes `_Publisher.City`, ABAP SQL writes `\\_Publisher-City`'],
        ['Comma after the last element, or missing between two elements', 'Syntax error close to the closing bracket or the next element', 'Put a comma between elements, none after the last'],
        ['The tables were not filled', 'The view is active, but the preview and the console are empty', 'Run the fill class, then check the preview of the view']], 'Common mistakes and corrections'),
      B.h('Reference solution'),
      B.viz('day4Reveal', { id: 'exam', mode: 'exam', title: 'Reference solution', needs: ['exam-cds', 'exam-abap'], codes: ['d4-e-pub', 'd4-e-book', 'd4-e-class'] }, 'Compare your code'),
      B.h('Review list'),
      B.p('Use the 20 minutes of review for these questions.'),
      B.viz('day4Checklist', { id: 'exam', items: [['active', 'All objects are active, without errors'], ['card', 'The cardinality fits the data: many books, one publisher'], ['on', 'The ON condition compares the two publisher IDs'], ['expose', 'The association is exposed'], ['rows', 'The preview shows all six books, also the one without a publisher'], ['class', 'The class implements `if_oo_adt_classrun` and prints the rows'], ['names', 'Names are readable and the element names are CamelCase']] }, 'Check your work')
    ],
    related: ['CDS Associations|learn/associations', 'ABAP Classes|learn/classes', 'day4/check'], sources: ['assoc', 'card', 'path', 'd4sqlpath']
  };

  const theory = {
    id: 'theory', title: 'Theory: star schema, ranking, hierarchies and more', short: 'University theory', level: 'Advanced', flags: ['Partly theoretical'],
    lead: 'Seven concepts from the university syllabus. Some of them are functions of SAP HANA calculation views. For these you see the idea and the closest thing you can write in CDS or ABAP SQL.',
    goals: ['Explain a star schema and a star join', 'Tell input parameters and variables apart', 'Describe parent-child and level-based hierarchies', 'Explain how currency conversion and time-dependent dimensions work', 'Know which concepts run in the training system'],
    kw: 'calculation view star join rank node variable input parameter hierarchy parent child level currency conversion time dimension fact table hana aggregation university mcq',
    blocks: [
      B.h('What runs where'),
      B.p('A **calculation view** is a modelling object of the SAP HANA database. It is built with graphical nodes in a HANA tool, not in ADT with ABAP CDS. For ABAP developers SAP offers CDS views, which reach most of the same goals.'),
      B.table(['Concept', 'In a HANA calculation view', 'Closest in CDS or ABAP SQL 7.58', 'In our training'], [
        ['Aggregating data', 'Aggregation node', '`sum`, `avg`, `min`, `max`, `count` with `group by`', 'Runs'],
        ['CUBE with star join', 'Star join node of a CUBE view', 'Cube view with associations to dimension views', 'Runs'],
        ['Rank node', 'Rank node', '`RANK( ) OVER( ... )` in ABAP SQL. Not available in CDS view entities.', 'Runs in ABAP SQL'],
        ['Input parameter', 'Input parameter', '`with parameters`', 'Runs'],
        ['Variable', 'Variable bound to an attribute', '`WHERE` in ABAP SQL, `@Consumption.filter` in an analytical query', 'Partly'],
        ['Hierarchy', 'Parent-child and level hierarchy', '`define hierarchy` for parent-child', 'Parent-child runs'],
        ['Currency conversion', 'Semantics of a measure', '`currency_conversion( )`', 'Needs exchange rates'],
        ['Time-based dimension', 'Dimension of type time, temporal join', 'Key date parameter, calendar fields', 'Runs']], 'Seven concepts and where they live'),

      B.h('Aggregating data'),
      run('yes', 'Aggregates work in CDS view entities and in ABAP SQL.'),
      B.p('Aggregating means: put rows with the same value into one group, then calculate one number for each group. The number of groups is the number of result rows.'),
      B.viz('day4Agg', {}, 'From many rows to few rows', 'Choose the group and the function. The colours show which rows go into which result row.'),
      B.note('info', 'avg needs a type', 'In a CDS view entity you must say which type the average has: `avg( Amount as abap.dec( 15, 2 ) )`. The other functions keep a fitting type by themselves.'),

      B.h('CUBE with star join'),
      run('part', 'The star join node is theory. The same model with CDS views and associations is what you built in the lesson about analytical CDS.'),
      B.p('A **star schema** has one fact table in the middle and dimension tables around it. The fact holds the numbers and the keys. Each dimension explains one key. A **star join** connects the fact with all its dimensions in one step.'),
      B.viz('day4Star', {}, 'The star of the Book Shop', 'Select the centre or one of the points.'),
      B.note('info', 'Why not one large table?', 'If the customer name stood in every order, a new name would have to be changed in every row. In the star it stands in one place, and many cubes can use the same dimension.'),

      B.h('Rank nodes'),
      run('part', 'The rank node is theory. The ABAP SQL below runs.'),
      B.p('A **rank node** sorts rows inside a partition and keeps the first ones, for example the three largest orders or the best order of each customer. You choose the sort column, the direction, the number of rows and the partition.'),
      B.viz('day4Rank', {}, 'Rank the orders', 'Change the settings of the node and read the matching ABAP SQL.'),
      B.code('d4-topn'),

      B.h('Variables and input parameters'),
      run('yes', 'Input parameters work in CDS view entities. The filter part runs as `WHERE` in ABAP SQL.'),
      B.p('Both ask the user for a value. The difference is what happens with the value.'),
      B.table(['Aspect', 'Variable', 'Input parameter'], [['Purpose', 'Filters rows by a column of the view', 'Passes a value into the view, for example into a formula'], ['When it works', 'On the result of the view', 'Before and during the calculation'], ['Without a value', 'All rows are returned', 'The view cannot run, unless a default exists'], ['Example', 'Show only Mumbai', 'Calculate with 10 percent discount'], ['In CDS and ABAP SQL', '`WHERE City = \'Mumbai\'`', '`with parameters p_discount`']], 'The difference'),
      B.viz('day4Param', {}, 'Change both and compare', 'The input parameter changes the numbers. The variable changes which rows you see.'),
      B.code('d4-param'), B.code('d4-paramcall'),

      B.h('Hierarchies'),
      run('part', 'The parent-child example runs after you create the table and fill it. A level-based hierarchy is a function of HANA modelling and of reporting tools.'),
      B.p('A hierarchy orders values from general to detailed. There are two ways to store it.'),
      B.list(['**Parent-child:** each row has the ID of its parent. All levels are in the same column, and branches can have different depths.', '**Level-based:** each level has its own column, for example country, city and customer. Every branch has the same depth.']),
      B.viz('day4Hier', {}, 'Two kinds of hierarchies', 'Open and close the nodes. The table shows how the data is stored.'),
      ref('d4-t-tree', 'Table of the book tree: ZD4_BOOKTREE_00'), ref('d4-fill-theory', 'Class that fills the theory tables: ZCL_D4_FILLDEMO_00. Create both tables first.'),
      B.code('d4-node'), B.code('d4-hier'), B.code('d4-hiersel'),
      B.p('For a level-based hierarchy you group by the level columns. ABAP SQL can return the subtotals of all levels in one read:'),
      B.code('d4-levels'),

      B.h('Currency conversion'),
      run('part', 'The code can be activated. A result needs exchange rates in the system. Many training systems have none, or only old ones.'),
      B.p('Amounts in different currencies cannot be added. First convert them to one currency. A conversion needs four things: the amount, the source currency, the target currency and a date, because rates change.'),
      B.viz('day4Curr', {}, 'The same amounts, another currency', 'The rates are invented for this page. A real system reads them from the table TCURR.'),
      B.note('info', 'The Book Shop has no currency', 'The price is a plain decimal on purpose. For this section we assume that all prices are in Indian rupees.'),
      B.code('d4-curr'), B.code('d4-currcall'),

      B.h('Time-based dimension views'),
      run('yes', 'Both examples run. The second one needs the table and the fill class.'),
      B.p('The term is used for two different things:'),
      B.list(['A **time dimension** explains a date. It says to which month, quarter and year a day belongs.', 'A **time-dependent dimension** has attributes that change over time. Each row is valid from one day to another, and a **key date** selects the right row.']),
      B.code('d4-calendar'),
      B.note('info', 'SAP delivers calendar views', 'In SAP S/4HANA look for the CDS view `I_CalendarDate` before you build your own time dimension. Check in your system if it is there and which elements it has.'),
      B.viz('day4Time', {}, 'Where did Ravi live?', 'Ravi moved from Pune to Chennai. Choose the key date of the report.'),
      ref('d4-t-hist', 'Table with validity periods: ZD4_CUSTHIST_00'),
      B.code('d4-hist')
    ],
    related: ['day4/analytical', 'day4/check', 'Advanced CDS|learn/advanced'], sources: ['aggr', 'd4groupby', 'd4window', 'd4winfunc', 'd4with', 'params', 'd4parampass', 'd4paramanno', 'd4hier', 'd4hieratt', 'd4hiersel', 'd4hiernav', 'd4curr']
  };

  const check = {
    id: 'check', title: 'Day 4 knowledge check', short: 'Knowledge check', level: 'Intermediate',
    lead: 'Ten questions about all Day 4 topics. You get an explanation after each answer. When you finish, the topic is marked as done.',
    kw: 'quiz mcq questions day 4 score weak topics retry',
    blocks: [B.viz('day4Quiz', {}, 'Knowledge check', 'Choose an answer. You can answer each question once.')],
    related: ['day4/joins', 'day4/analytical', 'day4/challenge', 'day4/exam', 'day4/theory']
  };

  AV.registerModule({ id: 'day4', title: 'Day 4: Advanced CDS', summary: 'Joins, analytical CDS, a coding challenge, timed exam practice, theory and a knowledge check.', topics: [joins, analytical, challenge, exam, theory, check] });
})();
