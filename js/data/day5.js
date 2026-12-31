/* Day 5 lessons: SQLScript for ABAP developers I. Code is in day5-code.js, sample data in day5-base.js. */
(() => {
  const B = AV.B, D4 = AV.d4, D5 = AV.d5, m = AV.shop.money;
  const run = (k, text) => B.html(`<p class="d4-run ${k}"><b>${{ yes: 'Runs in the training system', part: 'Runs with preparation', no: 'Theory' }[k]}</b><span>${AV.t(text)}</span></p>`);
  const ref = (id, title) => B.fold(title, [B.code(id)]);

  const select = {
    id: 'select', title: 'SELECT: one new part at a time', short: 'SELECT, step by step', level: 'Intermediate',
    lead: 'Start with a small SELECT and let it grow. Before each step you predict the result, then you compare.',
    goals: ['Use `COUNT`, `SUM` and `AVG` with `GROUP BY`', 'Tell `WHERE` and `HAVING` apart', 'Write a `CASE` inside a SELECT', 'Use the built-in functions for text and dates'],
    kw: 'sum count avg group by having case built-in functions concat length upper substring dats_days_between dats_add_days predict day 5',
    blocks: [
      B.h('Build the statement'),
      B.steps(['**Type** the new part into your class in Eclipse.', '**Predict** what comes back, and choose your answer here.', '**Compare** with the result, then run your class with F9.']),
      B.viz('day5Builder', {}, 'Type, predict, compare', 'New lines are marked with a plus sign. The data is the Book Shop order table with six orders.'),
      B.code('d5-totals'),

      B.h('In which order does the database work?'),
      B.p('You write `SELECT FROM ... FIELDS ... WHERE ...`, but the parts take effect in a fixed logical order. This order explains why `WHERE` cannot use a total, and why `HAVING` can.'),
      B.viz('day5Flow', {}, 'Follow the rows', 'Select each station and see how many rows are left.'),
      B.table(['', '`WHERE`', '`HAVING`'], [['Works on', 'Single rows', 'Whole groups'], ['When', 'Before `GROUP BY`', 'After the totals are calculated'], ['Example', "`WHERE order_status <> 'C'`", '`HAVING SUM( quantity * price ) > 1000`'], ['Aggregate function allowed?', 'No', 'Yes']], 'WHERE and HAVING'),
      B.note('rule', 'The rule of GROUP BY', 'Every column in the field list is either inside an aggregate function, or it is listed in `GROUP BY`. Otherwise the statement cannot be activated.'),
      B.note('info', 'The three COUNT forms', '`COUNT( * )` counts rows. `COUNT( column )` counts the rows where the column is not null. `COUNT( DISTINCT column )` counts different values.'),

      B.h('Text and date functions'),
      B.p('ABAP SQL has built-in functions. They run in the database, once for each row. Write a space after the opening bracket and before the closing one.'),
      B.viz('day5Func', {}, 'Try a function', 'Choose a function and change the values.'),
      B.table(['Function', 'What it returns'], [
        ['`CONCAT( a, b )`', 'Both texts together. Spaces at the end of a text are lost.'], ['`CONCAT_WITH_SPACE( a, b, n )`', 'Both texts with `n` spaces between them'], ['`LENGTH( a )`', 'Number of characters, without spaces at the end'], ['`LEFT( a, n )`, `RIGHT( a, n )`', 'The first or the last `n` characters'], ['`SUBSTRING( a, pos, n )`', '`n` characters, starting at position `pos`. The first character has position 1.'], ['`UPPER( a )`, `LOWER( a )`', 'All letters large or small'], ['`REPLACE( a, b, c )`', 'Text `a`, where every `b` became `c`']], 'Text functions'),
      B.table(['Function', 'What it returns'], [
        ['`DATS_IS_VALID( d )`', '1 for a real date, 0 for anything else'], ['`DATS_DAYS_BETWEEN( d1, d2 )`', 'Days from `d1` to `d2`. Negative if `d2` is earlier.'], ['`DATS_ADD_DAYS( d, n )`', 'The date `n` days later, or earlier with a negative number'], ['`DATS_ADD_MONTHS( d, n )`', 'The same day in another month, or the last day if the month is shorter'], ['`EXTRACT_YEAR( d )`, `EXTRACT_MONTH( d )`', 'The year or the month as a number'], ['`DAYNAME( d )`', 'The name of the weekday in English, for example WEDNESDAY']], 'Date functions for fields of the type DATS'),
      B.note('warn', 'ABAP functions are something else', 'ABAP itself also has functions such as `to_upper( )` and `strlen( )`. They work on variables in your program. Inside a SELECT list use the names from the tables above.'),
      B.code('d5-functions'),
      B.h('The same functions in CDS'),
      B.p('In a CDS view entity you use the same functions and the same `CASE`. Only the surroundings change.'),
      B.table(['', 'ABAP SQL', 'CDS view entity'], [['Date of today', '`@today`, a variable of your class', '`$session.system_date`'], ['Days between two dates', '`DATS_DAYS_BETWEEN( d1, d2 )`', '`dats_days_between( d1, d2 )`'], ['Add days', '`DATS_ADD_DAYS( d, 14 )`', "`dats_add_days( d, 14, 'INITIAL' )`, the third value says what happens with a wrong date"], ['Average', '`AVG( price AS DEC( 9, 2 ) )`', '`avg( price as abap.dec( 9, 2 ) )`'], ['Generic functions such as `DAYNAME`', 'Yes', 'Not in the list of release 7.58']], 'ABAP SQL and CDS side by side'),
      B.viz('day4Editor', { id: 'd5-select', label: 'Your SELECT statements', rows: 12, name: 'zcl_d5_totals_00' }, 'Keep your own version', 'Plan or save your code here, then run it in Eclipse.')
    ],
    exercise: { task: ['Extend the first statement of the builder: show for each customer also the most expensive book price. Which function do you need, and must you change `GROUP BY`?', 'Then change the second statement: show only orders whose title has more than 11 characters.'], hint: 'The highest value of a group comes from `MAX`. For the second task you need `LENGTH` in the `WHERE` condition.' },
    related: ['day4/joins', 'day5/sqlscript', 'Totals in CDS|learn/advanced/aggregation'], sources: ['select', 'd5agg', 'd4groupby', 'd5case', 'd5str', 'd5date']
  };

  const sqlscript = {
    id: 'sqlscript', title: 'SAP HANA SQL and SQLScript basics', short: 'SQLScript basics', level: 'Intermediate', flags: ['SAP HANA only'],
    lead: 'SQL asks one question. SQLScript is a small program inside the database that can ask several questions and use the answers.',
    goals: ['Name the differences between ABAP SQL, SAP HANA SQL and SQLScript', 'Use table variables and scalar variables', 'Read `IF` and `FOR` in SQLScript', 'Explain when SQLScript is worth it'],
    kw: 'hana sql native sql sqlscript declare table variable colon if then else for loop break do begin end dummy semicolon',
    blocks: [
      B.h('Three languages, one database'),
      B.table(['', 'ABAP SQL', 'SAP HANA SQL', 'SQLScript'], [
        ['Where you write it', 'In an ABAP class', 'In a SQL console on SAP HANA', 'In an AMDP method, or in a SQL console on SAP HANA'], ['Who checks it', 'ABAP, when you activate', 'The database', 'The database. ADT shows the messages.'], ['The client', '**Filtered for you**', 'You filter it yourself', 'You filter it yourself'],
        ['ABAP variable', '`@variable`', 'Not possible', '`:parameter` of the method'], ['Alias and column', '`ord~price`', '`ord.price`', '`ord.price`'], ['End of a statement', 'Period', 'Semicolon', 'Semicolon'], ['Comment', '`"` or `*`', '`--`', '`--`'], ['Several steps and logic', 'In ABAP, around the SELECT', 'No', '**Yes**']], 'What changes when you leave ABAP SQL'),
      B.note('warn', 'The SQL console of ADT', 'The SQL console in ADT runs ABAP SQL. It does not run SQLScript. If you have no database user for SAP HANA, you try SQLScript in an [AMDP method](#/learn/day5/amdp).'),

      B.h('Table variables'),
      B.p('A **table variable** holds the result of a SELECT. The next statement can read it like a table, with a colon in front of the name. So you can cut a large question into small steps.'),
      B.viz('day5Script', {}, 'Run the block line by line', 'Go forward and look at what each variable contains.'),
      B.code('d5-block'),
      B.note('info', 'The colon', 'Write `:name` when you **read** a variable. Write `name` without a colon when you **give it a value** on the left side of the equals sign.'),

      B.h('Variables, IF and FOR'),
      B.p('Scalar variables hold one value. With `IF`, `FOR` and `WHILE` you write logic that you know from ABAP, only with other words.'),
      B.table(['ABAP', 'SQLScript'], [['`DATA price TYPE p ...`', '`DECLARE lv_price DECIMAL( 9, 2 );`'], ['`IF a > b.` ... `ELSE.` ... `ENDIF.`', '`IF :a > :b THEN` ... `ELSE` ... `END IF;`'], ['`ELSEIF`', '`ELSEIF ... THEN`'], ['`DO 5 TIMES.` ... `ENDDO.`', '`FOR i IN 1..5 DO` ... `END FOR;`'], ['`WHILE a < b.` ... `ENDWHILE.`', '`WHILE :a < :b DO` ... `END WHILE;`'], ['`EXIT.` in a loop', '`BREAK;`']], 'The same idea in two languages'),
      B.code('d5-loop'),

      B.h('Two styles'),
      B.table(['', 'Declarative', 'Imperative'], [['You say', 'What you want', 'How to do it, step by step'], ['Looks like', 'Table variables and `SELECT`', '`FOR`, `WHILE`, single rows'], ['The database can', 'Reorder the steps and run them in parallel', 'Only follow your order'], ['Use it', 'Whenever possible', 'Only when each round needs the result of the round before']], 'Declarative and imperative SQLScript'),
      B.note('rule', 'Think in sets', 'A loop over the rows of a table is slow. One `SELECT` with `GROUP BY` usually does the same work in one step.')
    ],
    exercise: { task: 'Look at the block with `lt_sales` and `lt_big`. Change it on paper: return the customers whose total is **below** the average of all totals. How many table variables do you need?', hint: '`AVG( total )` over `:lt_sales` gives one row. You can put this SELECT in brackets on the right side of the comparison.' },
    related: ['day5/select', 'day5/procedures', 'day5/amdp'], sources: ['d5sql', 'd5ref']
  };

  const procedures = {
    id: 'procedures', title: 'Functions and procedures in SAP HANA', short: 'Functions and procedures', level: 'Intermediate', flags: ['SAP HANA only'],
    lead: 'A block runs once. If you want to use the logic again, save it in the database as a procedure or as a function.',
    goals: ['Choose between procedure, scalar function and table function', 'Read the parts of `CREATE PROCEDURE` and `CREATE FUNCTION`', 'Explain why ABAP developers use AMDP instead'],
    kw: 'create procedure create function returns table scalar function call in out parameters stored procedure udf',
    blocks: [
      B.h('Which one do you need?'),
      B.viz('day5Kinds', {}, 'Procedure or function?', 'Choose a kind and compare how it is called.'),
      B.table(['', 'Procedure', 'Scalar function', 'Table function'], [['Returns', 'Any number of values and tables, with `OUT`', 'Values, usually one', 'One table'], ['Called with', '`CALL`', 'Inside a `SELECT` or an expression', 'After `FROM`'], ['May change data', 'Yes, if it is not read-only', 'No', 'No'], ['Good for', 'Several steps, several results', 'A formula that you need often', 'Rows that others filter and join']], 'The three kinds'),
      B.h('Create a procedure'), run('part', 'You need a database user with the right to create objects. In ABAP projects you write an AMDP instead.'), B.code('d5-proc'),
      B.h('Create a function'), run('part', 'The same condition: a database user is needed.'), B.code('d5-scalar'), B.code('d5-table'),
      B.h('Why ABAP developers use AMDP'),
      B.p('A procedure that you create by hand lives only in this one database. ABAP does not know it, and it does not travel to the next system with your transport. With **AMDP** you write the same SQLScript in an ABAP class. ABAP then creates the procedure for you.'),
      B.table(['', 'Procedure created by hand', 'AMDP'], [['Where is the source code', 'In the database', 'In an ABAP class'], ['Transport', 'Extra work', 'With the class'], ['Database user needed', 'Yes', 'No'], ['Where-used list in ABAP', 'No', 'Yes'], ['Call from ABAP', 'Native SQL', 'A normal method call']], 'By hand or managed by ABAP')
    ],
    exercise: { task: 'For each case, choose procedure, scalar function or table function: a) turn a date into the name of the season, b) return all orders of one city so that others can join them, c) return the totals per customer **and** the totals per city in one call.', hint: 'Count the results: one value, one table, or two tables.' },
    related: ['day5/sqlscript', 'day5/amdp'], sources: ['d5ref', 'd5amdp']
  };

  const amdp = {
    id: 'amdp', title: 'AMDP: SQLScript in an ABAP class', short: 'AMDP basics', level: 'Advanced', flags: ['SAP HANA only'],
    lead: 'AMDP means ABAP Managed Database Procedure. You write a method, but its body is SQLScript and runs in SAP HANA.',
    goals: ['Name the parts that turn a class into an AMDP class', 'Write a method that returns the sales per customer', 'Call it from another class and catch errors', 'Handle the client field correctly', 'Choose the ABAP language version'],
    kw: 'amdp if_amdp_marker_hdb by database procedure for hdb language sqlscript options read-only using cx_amdp_error value client mandt sy-mandt cloud standard abap',
    blocks: [
      B.h('What happens when you call it'),
      B.viz('day5Call', {}, 'The way of a call', 'Go step by step from ABAP to SAP HANA and back.'),
      B.h('Code the class together'), run('yes', 'You need ADT and an ABAP system on SAP HANA. Every S/4HANA system has one.'),
      B.steps(['Create the class `ZCL_D5_SALES_00` in ADT.', 'Copy only the definition first, add an empty implementation, and check it.', 'Write the method body. Type `SELECT` by hand and use Ctrl+Space for the names.', 'Activate, then create the calling class and run it with F9.']),
      B.code('d5-amdp'), B.code('d5-call'),
      B.note('info', 'Check your result', `The three totals are ${D4.sales().map(r => m(r.amount)).join(', ')}. If you see other numbers, look at the cancelled order first. If you see no rows, run the fill class of the Book Shop.`),

      B.h('The client field'),
      B.p('One database can hold the data of several clients. ABAP SQL adds the condition for your client to every statement. In SQLScript nobody does this for you.'),
      B.viz('day5Client', {}, 'Forget the client and see what happens', 'The rows of client 200 were invented for this picture.'),
      B.list(['Give every AMDP method an input parameter for the client, for example `iv_client`.', 'Use it in the `WHERE` condition of **every** client-dependent table.', 'In a join, compare the client columns of both tables in the `ON` condition.', 'The caller passes `sy-mandt`.']),

      B.h('ABAP Cloud or Standard ABAP'),
      B.p('AMDP exists in both ABAP language versions, but the rules for ABAP for Cloud Development are stricter.'),
      B.table(['Rule', 'ABAP for Cloud Development', 'Standard ABAP'], [['Change data in the method', 'No. `READ-ONLY` is required.', 'Allowed'], ['Language of the body', 'Only SQLScript', 'SQLScript and others'], ['Tables and views', 'Only released objects and your own', 'All'], ['Client', 'The method must be client-safe. Which additions the check accepts depends on the release.', 'You are responsible']], 'What the language version changes'),
      B.note('warn', 'If the class is rejected', 'Our class takes the client as a parameter. The cloud rules can reject this pattern. For the training, open the **Properties** of the class in ADT, choose the ABAP language version **Standard ABAP**, and activate again. If you cannot change it, use a package whose software component allows Standard ABAP.'),

      B.h('Find the mistakes'),
      B.viz('day5Repair', {}, 'Repair the class', 'Five lines of this class are wrong. Click a line to check it.'),
      B.table(['Message or symptom', 'Cause', 'Correction'], [
        ['The addition `BY DATABASE PROCEDURE` is not possible', 'The marker interface is missing', 'Add `INTERFACES if_amdp_marker_hdb.`'], ['A parameter must be passed by value', '`VALUE( )` is missing', 'Write `VALUE(iv_client)`'], ['A table is unknown in the method', 'It is not listed after `USING`', 'Add it to `USING`, without a comma'], ['Error near a period or a missing semicolon', 'ABAP habits in SQLScript', 'End each SQLScript statement with `;`'],
        ['The number of rows or the totals are too large', 'The client is not filtered', 'Add `WHERE client = :iv_client`'], ['Values stand in the wrong column', 'The order of the columns differs from the row type', 'Same order in the `SELECT` and in the structure']], 'Common mistakes. The exact text in ADT can differ.'),

      B.h('Table variables and IF in a method'),
      B.code('d5-script'),
      B.h('Do I need AMDP at all?'),
      B.note('rule', 'ABAP SQL first', 'SAP recommends AMDP only if ABAP SQL or CDS cannot do the job. Our sales per customer can also be read with one ABAP SQL statement. We use it because the logic is easy, so you can look at the new syntax.'),
      B.list(['**Good reason:** several steps on large data, where each step needs the result of the step before.', '**Good reason:** a function of SAP HANA that ABAP SQL does not have.', '**No reason:** a single `SELECT` with `GROUP BY`. AMDP is not faster by itself.'])
    ],
    exercise: { task: ['Change the class so that it also returns the number of books per customer.', 'Which three places must you change?'], hint: 'The type of the row, the `SELECT` list, and the output in the calling class. The order of the columns must stay the same in the first two.' },
    related: ['day5/sqlscript', 'day5/tablefunction', 'day5/challenge'], sources: ['d5amdp', 'd5proc', 'd5method', 'd5client', 'd5sql', 'd5exc', 'd5vs', 'd5cloud']
  };

  const tablefunction = {
    id: 'tablefunction', title: 'CDS table functions', short: 'Table functions', level: 'Advanced', flags: ['SAP HANA only'],
    lead: 'An AMDP procedure is called from ABAP. A CDS table function goes one step further: you can read its result like a view.',
    goals: ['Name the two objects of a table function', 'Create and activate them in the right order', 'Read the function with ABAP SQL', 'Choose between view, table function and AMDP procedure'],
    kw: 'define table function implemented by method for table function return string_agg by database function returns client dependent',
    blocks: [
      B.h('Two objects that belong together'),
      B.viz('day5Tf', {}, 'Who knows whom?', 'Select a box.'),
      B.h('Create it'), run('yes', 'You need ADT, and the two Book Shop tables with data.'),
      B.p('Our function returns each customer with a list of all book titles in one field. SQLScript has the function `STRING_AGG` for this. A CDS view entity in release 7.58 does not offer it.'),
      B.steps(['Create the data definition `ZD5_TF_CUSTBOOKS_00` and activate it. The class does not exist yet, this is normal.', 'Create the class `ZCL_D5_CUSTBOOKS_00` and activate it.', 'Go back to the table function and press F8 for the data preview.', 'Read it with ABAP SQL.']),
      B.code('d5-tf'), B.code('d5-tfclass'), B.code('d5-tfcall'),
      B.h('Procedure or function in AMDP?'),
      B.table(['', 'AMDP procedure', 'AMDP function for a CDS table function'], [['Declaration', '`CLASS-METHODS` with parameters', '`CLASS-METHODS ... FOR TABLE FUNCTION`'], ['Implementation', '`BY DATABASE PROCEDURE`', '`BY DATABASE FUNCTION`'], ['Result', 'Assigned to `EXPORTING` parameters', 'One table with `RETURN`'], ['Client', 'You pass `sy-mandt`', 'ABAP SQL fills it by the annotation'], ['`READ-ONLY`', 'Optional in Standard ABAP', 'Always required'], ['Called by', 'ABAP method call', '`SELECT`, other CDS views']], 'Same language, different use'),
      B.h('Which tool for which job?'),
      B.table(['You need', 'Use'], [['Rows, joins, totals, a simple calculation', 'CDS view entity or ABAP SQL'], ['A SQLScript function, and the result in other views', 'CDS table function'], ['Several steps with several results, only for ABAP', 'AMDP procedure'], ['A small loop over a few rows', 'ABAP']], 'Start at the top. Go down only if the line above is not enough.')
    ],
    exercise: { task: 'Read the table function again, but only for customers with a total of at least 1000, sorted by the total. Do you have to change the function?', hint: 'No. The function is a data source. Add `WHERE` and `ORDER BY` to the ABAP SQL statement.' },
    related: ['day5/amdp', 'Table functions in Advanced CDS|learn/advanced/tablefunc'], sources: ['d5tf', 'd5tfclient', 'd5func']
  };

  const st = { P: 'paid', O: 'open', R: 'refunded' }, top = D5.feeTotals().slice(0, 3);
  const challenge = {
    id: 'challenge', title: 'Code alone: top 3 courses by fees', short: 'Code alone', level: 'Advanced',
    lead: 'Ninety minutes, a new case, and only you and Eclipse. You know every part that you need from the AMDP lesson.',
    goals: ['Write an AMDP for a new case without a template', 'Handle the client field yourself', 'Return only the first rows of a sorted result'],
    kw: 'challenge amdp course fees highest top 3 limit client alone independent',
    blocks: [
      B.h('Your task'),
      B.note('info', 'The task', '**Write an AMDP that returns the 3 courses with the highest fees collected.**'),
      B.list(['The result has the course ID, the course title and the total of the fees.', 'The course with the highest total comes first.', 'Collected means: the student has paid. Open and refunded fees do not count.', 'A second class calls the method and prints the three rows.']),
      B.note('warn', 'Remember the client field', 'You read two client-dependent tables. SQLScript filters neither of them for you. Think of the `WHERE` condition **and** of the join.'),
      B.h('Prepare the tables'),
      B.p('Create the two tables and run the fill class. This is not part of the task.'),
      ref('d5-t-course', 'Table of courses: ZD5_COURSE_00'), ref('d5-t-fee', 'Table of fee receipts: ZD5_FEE_00'), ref('d5-fill-fee', 'Class that fills both tables: ZCL_D5_FILLFEE_00'),
      B.table(['Course', 'Title'], D5.courses.map(c => [c.id, c.title]), 'Courses'),
      B.table(['Receipt', 'Course', 'Student', 'Amount', 'Status'], D5.fees.map(f => [f.id, f.course, f.student, m(f.amount), `${f.status}, ${st[f.status]}`]), 'Fee receipts'),
      B.h('Expected output'),
      B.table(['Course', 'Title', 'Fees collected'], top.map(c => [c.id, c.title, m(c.total)]), 'The three rows that your class must print'),
      B.note('info', 'Another order?', `If ${D5.feeTotals(() => true)[0].title} comes first, you have counted fees that were never paid. If the totals are right but the order is random, look at your sorting.`),
      B.h('Plan your objects'),
      B.viz('day4Checklist', { id: 'd5-challenge', items: [['type', 'Row type with three fields and a table type'], ['marker', 'Marker interface for SAP HANA'], ['param', 'Parameters with `VALUE( )`, one of them for the client'], ['using', 'Both tables after `USING`'], ['client', 'Client in the `WHERE` condition and in the join'], ['status', 'Only paid fees'], ['order', 'Sorted, and limited to three rows'], ['caller', 'Second class with `TRY` and `CATCH`'], ['check', 'Result compared with the table above']] }, 'Checklist'),
      B.h('Hints'), B.p('Open a hint only when you are stuck for some minutes.'),
      B.viz('day4Hints', { id: 'd5', hints: [
        '**Start small.** First return the totals per course ID from the fee table only. Add the title and the limit when this works.',
        '**The frame.** Everything around the SELECT is the same as in `ZCL_D5_SALES_00`. Write it from memory, then compare.',
        '**The title** is in the other table. Which two columns must be equal for the rows to belong together? The course ID is only one of them.',
        '**Paid only.** Is this a condition on single receipts or on groups? This decides between `WHERE` and `HAVING`.',
        '**Three rows.** SAP HANA SQL does not know `UP TO 3 ROWS`. It has `TOP 3` directly after `SELECT`, or `LIMIT 3` at the end. Both need a sorted result.',
        '**Types.** A total of `DEC` values has more digits than one value. Use `CAST` as in the lesson.'] }, 'Hints, one at a time'),
      B.h('Your code'),
      B.viz('day4Editor', { id: 'd5-challenge', label: 'Your AMDP class and the calling class', rows: 20, name: 'zcl_d5_topcourse_00' }, 'Write your solution', 'The text is saved in this browser while you type.'),
      B.h('Finished early?'),
      B.list(['Add a parameter for the number of courses, so that the caller can ask for the first 5.', 'Return also the number of paid receipts.', 'What should happen if two courses share the third place? Discuss it with your neighbour.']),
      B.note('info', 'No solution on this page', 'Your trainer has the reference solution and discusses it with the class.')
    ],
    related: ['day5/amdp', 'day5/select'], sources: ['d5proc', 'd5client', 'd5sql']
  };

  const exam = {
    id: 'exam', title: 'Timed practice: CDS view with calculations', short: 'Timed exam practice', level: 'Intermediate',
    lead: 'Work as in an exam: 40 minutes to write the view, then 20 minutes to check it.',
    goals: ['Calculate a total in a CDS view entity', 'Turn a code into a text with `CASE`', 'Calculate the days since a date', 'Review your own view with a list'],
    kw: 'timer exam cds view calculation total case status text days since order date dats_days_between session system_date 40 minutes 20 minutes review',
    blocks: [
      B.h('The question'),
      B.note('info', 'Exam question', '**Create a CDS view entity for the orders of a stationery shop with a total, a status text from CASE, and the days since the order date.**'),
      B.list(['Name: `ZD5_I_ITEMORDER_00`, source: the table `ZD5_ITEMORD_00`', 'All fields of the table except the client, with readable names', '`TotalAmount`: quantity times price of one piece', '`StatusText`: Open, Delivered or Cancelled. Any other code gives Unknown.', '`DaysSinceOrder`: the days from the order date to today']),
      B.viz('day4Timer', { id: 'day5', code: 'Coding time. Write the view.', ready: 'Ready. Press Start when the table is filled.', done: 'Time is over. Compare your preview with the expected rows.' }, 'Exam timer', 'The time goes on when you open another page. You can pause it.'),
      B.h('The table'), B.p('Create the table and fill it before you start the timer.'),
      ref('d5-t-item', 'Table of orders: ZD5_ITEMORD_00'), ref('d5-fill-item', 'Class that fills the table: ZCL_D5_FILLITEM_00'),
      B.h('Write your view'),
      B.p('This page does not check your code. Copy it into ADT, activate it, and press F8.'),
      B.viz('day4Editor', { id: 'd5-exam', label: 'CDS view entity', rows: 20, name: 'ZD5_I_ITEMORDER_00' }, 'Your answer'),
      B.h('Expected data preview'),
      B.p('The last column depends on the day on which you look. Choose the date of your preview.'),
      B.viz('day5Preview', {}, 'Compare your result'),
      B.h('Review list'), B.p('Use the 20 minutes of review for these questions.'),
      B.viz('day4Checklist', { id: 'd5-exam', items: [['key', 'Is the key field marked with `key`?'], ['alias', 'Does every calculated element have a name after `as`?'], ['comma', 'Is there a comma between all elements, and none after the last one?'], ['else', 'Does `CASE` have an `else`, and does it finish with `end`?'], ['order', 'Are the two dates in the right order, so that the days are positive?'], ['today', 'Does the date of today come from a session variable, not from a fixed value?'], ['client', 'Is the client missing in the list? In CDS and ABAP SQL the system handles it.'], ['active', 'Is the view active, and does the preview show six rows?']] }, 'Check your own work'),
      B.h('Common mistakes'),
      B.table(['Mistake', 'What happens', 'Correction'], [
        ['The dates are swapped', 'The days are negative', 'The earlier date comes first'], ['`sy-datum` in the view', 'Syntax error. System fields belong to ABAP.', 'Use the session variable, see [the same functions in CDS](#/learn/day5/select?s=the-same-functions-in-cds)'], ['No `else` in `CASE`', 'Order 10006 shows null instead of a text', 'Add `else` with a default text'], ['Text in double quotes', 'Syntax error', 'CDS uses single quotes'], ['The calculated element has no name', 'The view cannot be activated', 'Add `as TotalAmount`'], ['Table not filled', 'The preview is empty', 'Run the fill class']], 'Common mistakes and corrections'),
      B.note('info', 'No solution on this page', 'After the review your trainer shows the reference solution.')
    ],
    related: ['Calculated fields|learn/advanced/calculated', 'CASE in CDS|learn/advanced/case', 'day5/theory'], sources: ['d5cdscase', 'd5cdsdate', 'd5session']
  };

  const theory = {
    id: 'theory', title: 'Theory: store, load and access data', short: 'University theory', level: 'Intermediate',
    lead: 'Three questions for every table: where is the data stored, how did it get there, and is it a copy at all?',
    goals: ['Explain what the persistence layer is', 'Describe main storage, delta storage and delta merge', 'Choose a way to load data', 'Tell federation and replication apart'],
    kw: 'persistence layer column store row store delta merge savepoint log volume data volume import csv hdbtable hdbtabledata hdi virtual table remote source smart data access smart data integration slt replication federation',
    blocks: [
      B.h('Defining the persistence layer'),
      B.p('The **persistence layer** is the part of an application that keeps the data for good. In a database this is mainly the tables with their columns, types and keys. Views and procedures read them, but they store nothing.'),
      B.table(['Way to define a table', 'Object', 'Who creates the table in SAP HANA'], [['ABAP Dictionary, as in this training', '`define table` in ADT', 'ABAP, when you activate'], ['SAP HANA project with HDI', 'A file with the ending `.hdbtable`', 'The HDI deployment'], ['Directly in SQL', '`CREATE COLUMN TABLE ...`', 'You, with a database user']], 'Three ways'),
      B.table(['', 'Column store', 'Row store'], [['Stored together', 'All values of one column', 'All values of one row'], ['Strong at', 'Totals and filters over many rows, compression', 'Reading or changing single complete rows'], ['Typical use', 'Almost all application tables', 'Small tables that change very often'], ['Default in SAP HANA', 'Yes', 'No']], 'Column store and row store'),
      B.h('Memory, disk and the delta merge'),
      B.p('SAP HANA works in memory, but nothing is lost when the power fails. A column table has two parts in memory. The **main storage** is compressed and fast to read. The **delta storage** takes every change. The **delta merge** moves the changes into the main storage.'),
      B.viz('day5Store', {}, 'Write, merge, restart', 'Use the buttons and watch where the rows are.'),
      B.list(['**Log volume:** every committed change is written here at once.', '**Data volume:** a savepoint writes the changed data from memory to disk. By default this happens every five minutes.', '**After a restart** SAP HANA reads the last savepoint and then repeats the changes from the log.']),

      B.h('Loading data into tables'),
      B.p('Loading means: rows from somewhere else become rows in your table. The right way depends on the source, the amount, and how fresh the data must be.'),
      B.viz('day5Load', {}, 'Choose the way', 'Select a situation.'),
      B.code('d5-import'),
      B.note('warn', 'Loading past ABAP', 'A direct load into a table of an ABAP application skips all checks of the program and all table buffers. For application tables use ABAP, or an interface that the application offers.'),

      B.h('Accessing remote data'),
      B.p('Sometimes you should not load the data at all. With **SAP HANA Smart Data Access** you create a **virtual table**. It looks like a table, but it holds no rows. Each read goes to the other system. This is called **federation**. The opposite is **replication**: the rows are copied and stored locally.'),
      B.viz('day5Remote', {}, 'Virtual table or copy?', 'Change the price in the remote system, refresh the copy, or switch the remote system off.'),
      B.table(['', 'Federation (virtual table)', 'Replication (copy)'], [['Where are the rows', 'Only in the remote system', 'In both systems'], ['How fresh', 'Always current', 'As fresh as the last update'], ['Speed of a read', 'Depends on the network and the remote system', 'Fast, local'], ['Remote system is down', 'The read fails', 'The read works'], ['Extra memory', 'None', 'Yes'], ['Typical tool', 'Smart Data Access', 'SAP Landscape Transformation (SLT), Smart Data Integration (SDI)']], 'The difference'),
      B.code('d5-virtual')
    ],
    related: ['day5/check', 'Database Tables|learn/tables', 'Performance|learn/advanced/performance'], sources: ['d5admin']
  };

  const check = {
    id: 'check', title: 'Day 5 knowledge check', short: '10 MCQs', level: 'Fundamental',
    lead: 'Ten questions about the theory and the coding part. Afterwards you correct the ones that were wrong.',
    kw: 'quiz mcq questions day 5 score correct wrong answers',
    blocks: [B.viz('day4Quiz', { set: 'd5Quiz', done: 'day5/check' }, 'Knowledge check', 'Choose an answer. You can answer each question once, then correct the wrong ones.')],
    related: ['day5/theory', 'day5/amdp', 'day5/select', 'day5/sqlscript']
  };

  const no = { lang: 'sql', topic: 'day5/theory', level: 'Intermediate' };
  AV.registerCode('d5-import', { ...no, title: 'Load a CSV file with SQL', object: 'SAP HANA SQL', run: 'Needs a database user with the IMPORT privilege, and the file must be in a folder that the server allows. This is a task for an administrator.',
    segs: [["IMPORT FROM CSV FILE '/data/books.csv' INTO books", 'Reads the file on the database server and adds its rows to an existing table.'], ["  WITH ERROR LOG '/data/books.err';", 'Rows that cannot be loaded are listed in this file.']] });
  AV.registerCode('d5-virtual', { ...no, title: 'Create and read a virtual table', object: 'SAP HANA SQL', run: 'An administrator must create the remote source first. The names are examples.',
    segs: [['CREATE VIRTUAL TABLE v_supplier_price\n  AT "SUPPLIER"."DB1"."SHOP"."PRICE";', 'Creates the placeholder. After `AT` stand the remote source, the database, the schema and the table.'], ['', ''], ['SELECT * FROM v_supplier_price;', 'Reads like any other table. SAP HANA asks the remote system each time.']] });

  AV.registerModule({ id: 'day5', title: 'Day 5: SQLScript for ABAP developers', summary: 'SELECT step by step, SQLScript, functions and procedures, AMDP, table functions, two practice tasks, theory and 10 MCQs.', topics: [select, sqlscript, procedures, amdp, tablefunction, challenge, exam, theory, check] });
})();
