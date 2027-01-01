/* Day 6 lessons: SQLScript for ABAP developers II and modeling projects. Code is in day6-code.js, sample data in day6-base.js. */
(() => {
  const B = AV.B, D5 = AV.d5, D6 = AV.d6, D4 = AV.d4, m = AV.shop.money;
  const run = (k, text) => B.html(`<p class="d4-run ${k}"><b>${{ yes: 'Runs in the training system', part: 'Runs with preparation', no: 'Theory' }[k]}</b><span>${AV.t(text)}</span></p>`);
  const ref = (id, title) => B.fold(title, [B.code(id)]);

  const methods = {
    id: 'methods', title: 'Methods with parameters and exceptions', short: 'Methods and exceptions', level: 'Intermediate',
    lead: 'A good method says three things: what it needs, what it returns, and what can go wrong.',
    goals: ['Use IMPORTING, EXPORTING and RETURNING', 'Raise an exception when the input is wrong', 'Handle it with TRY and CATCH', 'Write your own exception class'],
    kw: 'methods importing exporting returning changing raising try catch endtry raise exception new cx_static_check own exception class zcx get_text discount negative price day 6',
    blocks: [
      run('yes', 'You only need ABAP classes here. No table and no SQLScript.'),
      B.h('Try the method first'),
      B.viz('day6Price', {}, 'Which lines run?', 'Enter a price, then a negative one. The marked lines are the ones that ABAP runs.'),
      B.h('The four kinds of parameters'),
      B.table(['', '`IMPORTING`', '`EXPORTING`', '`RETURNING`', '`CHANGING`'], [['Direction', 'Into the method', 'Out of the method', 'Out of the method', 'In and out'], ['How many?', 'Any number', 'Any number', 'Exactly one', 'Any number'], ['Can the caller leave it out?', 'With `OPTIONAL` or `DEFAULT`', 'Yes, always', 'Yes', 'With `OPTIONAL` or `DEFAULT`'], ['Usable inside an expression?', '', 'No', 'Yes', 'No'], ['Typical prefix', '`iv_`, `it_`', '`ev_`, `et_`', '`rv_`, `rt_`', '`cv_`, `ct_`']], 'Parameters of a method'),
      B.note('tip', 'Which one should I take?', 'One result: `RETURNING`. Two or more results: `EXPORTING`, or `RETURNING` with a structure.'),
      B.h('Step 1: the exception class'), B.code('d6-exc'),
      B.h('Step 2: the discount method'), B.code('d6-price'),
      B.h('Step 3: good and bad input'), B.code('d6-pricerun'),
      B.h('Three kinds of exception classes'),
      B.table(['Superclass', 'Must it be declared with RAISING?', 'Use it when'], [['`CX_STATIC_CHECK`', 'Yes. The syntax check warns if nobody handles it.', 'The caller should always think about the error. **Our choice for class work.**'], ['`CX_DYNAMIC_CHECK`', 'Yes, but it is checked only at runtime', 'The caller can avoid the error, for example a division by zero'], ['`CX_NO_CHECK`', 'No', 'The error can happen everywhere, for example missing resources']], 'Exception categories'),
      B.h('Common mistakes'),
      B.table(['Mistake', 'What happens', 'Correction'], [['No `RAISING` in the definition', 'The exception cannot leave the method, and the program ends with a runtime error', 'Add `RAISING zcx_...` after the parameters'], ['The call is outside `TRY`', 'The program ends with the runtime error `UNCAUGHT_EXCEPTION`', 'Put the call between `TRY` and `CATCH`'], ['`CATCH cx_root` comes first', 'The special `CATCH` below it can never run', 'Special classes first, general classes last'], ['`CATCH` without any statement', 'The error disappears and nobody knows', 'Write at least the text to the output or a log']], 'Mistakes and corrections'),
      B.viz('day4Editor', { id: 'd6-methods', label: 'Your discount method', rows: 12, name: 'zcl_d6_price_00' }, 'Keep your own version', 'Plan or save your code here, then run it in Eclipse.')
    ],
    exercise: { task: ['Extend the method `discount`: a discount of more than 100 percent is also wrong. Which line do you change?', 'Then call the method with 150 percent and check the output.'], hint: 'You can use the same exception class, but then the text does not fit any more. How could the text depend on the error?' },
    related: ['Methods|learn/classes/methods', 'day6/parameters', 'day6/exam'], sources: ['d6meth', 'd6func', 'd6raise', 'd6try', 'd6cat']
  };

  const parameters = {
    id: 'parameters', title: 'Parameter passing in AMDP', short: 'AMDP parameters', level: 'Advanced', flags: ['SAP HANA only'],
    lead: 'Yesterday the AMDP returned all sales. Today the caller decides from which day on.',
    goals: ['Add a date parameter to an AMDP', 'Return a table and a single value together', 'Name the special rules for AMDP parameters'],
    kw: 'amdp parameter passing value iv_from date default optional exporting table scalar select into table variable day 6',
    blocks: [
      run('part', 'You need the Book Shop tables. Run the small class below once, so that the orders have different dates.'),
      B.h('See what the date does'),
      B.viz('day6Params', {}, 'From ABAP to SAP HANA and back', 'Choose a date, or leave the parameter out.'),
      B.h('Prepare the data'), ref('d6-dates', 'Class that changes the order dates: ZCL_D6_DATES_00'),
      B.table(['Order', 'Customer', 'Date', 'Amount', 'Status'], D6.orders.map(o => [o.id, o.cust, D4.date(o.date), m(AV.shop.amount(o)), AV.shop.statusText[o.status]]), 'The orders with their new dates'),
      B.h('Code the class together'), B.code('d6-amdp'),
      B.h('Call it twice'), B.code('d6-amdprun'),
      B.h('The rules'),
      B.table(['Rule', 'Normal ABAP method', 'AMDP method'], [['Passing', 'By reference or by value', 'Only by value, with `VALUE( )`'], ['`RETURNING`', 'Yes', 'Not in a procedure. Use `EXPORTING`.'], ['Types', 'All', 'Simple types, and tables whose rows have only simple fields'], ['Optional parameters', '`OPTIONAL` or `DEFAULT`', 'Simple input parameters with `DEFAULT` and a literal or constant. Input tables with `OPTIONAL`.'], ['Names', 'Free', 'Reserved words such as `client` are not allowed, so use prefixes'], ['Reading the value', '`iv_from`', '`:iv_from` with a colon']], 'Parameters in ABAP and in AMDP'),
      B.note('info', 'Table or single value?', 'You fill an output **table** with `et_sales = SELECT ...;`. You fill a **single value** with `SELECT ... INTO ev_orders ...;` or with `ev_orders = 5;`.'),
      B.note('warn', 'A date is text for the database', 'The type `d` arrives in SAP HANA as eight characters. Comparing works, because the year comes first. For calculating with days use SQL functions such as `ADD_DAYS( TO_DATE( :iv_from ), 7 )`.')
    ],
    exercise: { task: ['Add a second date `iv_to`, so that the caller can ask for one week.', 'Which default makes sense, so that the old calls still return the same rows?'], hint: 'A date far in the future, for example 31 December 9999, excludes nothing.' },
    related: ['day5/amdp', 'day6/errors'], sources: ['d6amdpm', 'd5proc', 'd5ref']
  };

  const errors = {
    id: 'errors', title: 'Error handling in AMDP', short: 'AMDP error handling', level: 'Advanced', flags: ['SAP HANA only'],
    lead: 'The error happens in the database, but the user sits in front of an ABAP program. This lesson brings the message from one to the other.',
    goals: ['Catch `CX_AMDP_ERROR` in the caller', 'Raise your own error with `SIGNAL`', 'Handle an error inside SQLScript with an exit handler'],
    kw: 'cx_amdp_error cx_amdp_execution_failed raising signal condition sql_error_code exit handler sqlexception sql_error_message division by zero resignal day 6',
    blocks: [
      run('part', 'You need the Book Shop tables and the new order dates of the lesson before.'),
      B.h('What can happen?'),
      B.viz('day6Errors', {}, 'Follow the error', 'Choose a situation and see how far the program comes.'),
      B.h('Raise a clear error in SQLScript'), B.code('d6-average'),
      B.h('Catch it in ABAP'), B.code('d6-averagerun'),
      B.note('rule', 'Two things belong together', 'The AMDP method declares `RAISING cx_amdp_error`, and the caller uses `TRY` and `CATCH`. If `RAISING` is missing, even a correct `CATCH` does not help: the program ends with a runtime error.'),
      B.h('The family of exceptions'),
      B.table(['Class', 'When does it come?'], [['`CX_AMDP_ERROR`', 'The parent of all. If you catch this one, you catch everything below.'], ['`CX_AMDP_EXECUTION_FAILED`', 'An SQL error while the procedure runs, for example division by zero or `SIGNAL`'], ['`CX_AMDP_CREATION_ERROR`', 'The database procedure could not be created or called'], ['`CX_AMDP_VERSION_ERROR`', 'The procedure in the database does not fit to the class'], ['`CX_AMDP_CONNECTION_ERROR`', 'Something is wrong with the database connection']], 'Exception classes of AMDP'),
      B.h('Or handle it in the database'), B.code('d6-handler'),
      B.table(['', '`SIGNAL`', '`EXIT HANDLER`'], [['Job', 'Raises an error', 'Catches an error'], ['Like in ABAP', '`RAISE EXCEPTION`', '`CATCH`'], ['The caller sees', 'An exception', 'A normal result, with a code and a text that you fill'], ['Good for', 'Wrong input that must stop the work', 'Cases where the caller should go on']], 'SIGNAL and EXIT HANDLER'),
      B.note('warn', 'Functions cannot declare an exception', 'An AMDP function for a CDS table function has no `RAISING`. Check the input before you read the view.')
    ],
    exercise: { task: 'Remove the `IF` block with `SIGNAL` from your class and call it with the date 31 December 2099. Which exception arrives, and is its text better or worse for a user?', hint: 'The division now really happens. SAP HANA reports the SQL error 304.' },
    related: ['day6/methods', 'day6/parameters', 'day5/amdp'], sources: ['d5exc', 'd5ref', 'd6try']
  };

  const consume = {
    id: 'consume', title: 'Use an AMDP in ABAP and in CDS', short: 'AMDP in ABAP and CDS', level: 'Advanced', flags: ['SAP HANA only'],
    lead: 'A procedure is called by ABAP. A table function can be read by everyone who can read a view.',
    goals: ['Choose between AMDP procedure and table function', 'Use a table function as the source of a CDS view', 'Pass a parameter from ABAP through the view to SQLScript'],
    kw: 'consume amdp cds table function view entity parameters $session.client $parameters environment systemfield data source join day 6',
    blocks: [
      run('part', 'You need the table function of Day 5, `ZD5_TF_CUSTBOOKS_00`, and its class.'),
      B.h('Three ways to use SQLScript'),
      B.viz('day6Way', {}, 'Who calls whom?', 'Choose a way and follow the value of the client.'),
      B.h('Yesterday\'s table function in a view'), B.code('d6-view'),
      B.note('rule', 'Who fills the client?', 'If **ABAP SQL** reads the table function, it fills `p_client` by itself. If a **CDS view** reads it, you write `p_client : $session.client`.'),
      B.h('Now with a date'),
      B.p('The value travels down through three objects. You create them from the bottom to the top.'),
      B.steps(['The **table function** declares the parameter.', 'The **AMDP method** uses it with a colon.', 'The **CDS view** has its own parameter and hands it over.', 'The **ABAP program** gives the value.']),
      ref('d6-tf', '1. Table function: ZD6_TF_SALES_00'), ref('d6-tfclass', '2. Class: ZCL_D6_TFSALES_00'), ref('d6-tfview', '3. CDS view: ZD6_I_SALESFROM_00'), ref('d6-tfread', '4. Program: ZCL_D6_VIEWRUN_00'),
      B.table(['Where you are', 'How you pass the value'], [['ABAP SQL', '`zd6_i_salesfrom_00( p_from = @from )`'], ['CDS view', '`ZD6_TF_SALES_00( p_from : $parameters.p_from )`'], ['SQLScript', '`:p_from`'], ['ABAP method call', '`get_sales( EXPORTING iv_from = from )`']], 'Four places, four ways to write it'),
      B.h('Which one do I need?'),
      B.table(['You want to', 'Take'], [['Return two result tables', 'AMDP procedure'], ['Call it from one ABAP class', 'AMDP procedure'], ['Use the rows in a CDS view, a join or an app', 'CDS table function'], ['Protect the rows with access control', 'CDS table function inside a CDS view'], ['Only add up or join', 'No AMDP. A CDS view is enough.']], 'Procedure or function')
    ],
    exercise: { task: 'Call the view `ZD6_I_SALESFROM_00` with the date 25 December 2026. Which customers do you expect? Write down your answer before you run it.', hint: 'Order 001005 is cancelled.' },
    related: ['day5/tablefunction', 'day6/challenge', 'Parameters in CDS|learn/advanced/parameters'], sources: ['d5tf', 'd5tfclient', 'd6anno', 'd6param']
  };

  const hierarchy = {
    id: 'hierarchy', title: 'Query a hierarchy with SQLScript', short: 'Hierarchy query', level: 'Advanced', flags: ['SAP HANA only'],
    lead: 'A table stores only who belongs to whom. The hierarchy functions of SAP HANA answer questions about the whole tree.',
    goals: ['Turn a parent-child table into a tree', 'Find all nodes below or above a node', 'Read level, rank and distance'],
    kw: 'hierarchy query sqlscript hierarchy_descendants hierarchy_ancestors hierarchy_rank hierarchy_level distance parent child start where sibling order by modeled demo day 6',
    blocks: [
      run('part', 'A demo by your trainer. To run it yourself you need the table `ZD4_BOOKTREE_00` of Day 4.'),
      B.h('Ask the tree'),
      B.viz('day6Hier', {}, 'One tree, three questions', 'Choose a question and a start node.'),
      B.h('What the function adds'),
      B.table(['Column', 'Meaning'], [['`hierarchy_rank`', 'The position when you read the tree from top to bottom. Sort by it.'], ['`hierarchy_level`', 'How deep the node is. The top node has level 1.'], ['`hierarchy_tree_size`', 'Number of nodes in this branch, with the node itself'], ['`hierarchy_parent_rank`', 'The rank of the node above'], ['`hierarchy_distance`', 'Only in the navigation functions: steps from the start node']], 'Calculated columns'),
      B.h('The query in an AMDP'), B.code('d6-tree'), B.code('d6-treerun'),
      B.note('warn', 'The top node is missing?', 'The function looks for a parent that is **null**. ABAP tables store an empty text. So write `START WHERE parent_id = \'\'`.'),
      B.h('Modeled or coded?'),
      B.table(['', 'In a calculation view', 'In CDS', 'In SQLScript'], [['How', 'In the Semantics node: a parent-child or a level hierarchy', '`define hierarchy`', '`HIERARCHY( )` and `HIERARCHY_DESCENDANTS( )`'], ['Used by', 'Reporting tools', 'ABAP SQL and CDS', 'AMDP methods and SQL'], ['Lesson', '[Hierarchies](#/learn/day4/theory?s=hierarchies)', '[Hierarchies](#/learn/day4/theory?s=hierarchies)', 'This page']], 'Three places for the same tree'),
      B.p('A **parent-child hierarchy** has a column with the parent, so it can have any depth. A **level hierarchy** has one column for each level, for example country, state and city.'),
      B.h('Query a modeled hierarchy'),
      B.p('A hierarchy can also be modeled in a dimension view that is part of a cube with star join. If you switch on **Enable Hierarchies for SQL access** in the view properties of the cube, SAP HANA adds a **node column**. You group by this column and get one total for each node of the tree, with everything below it.'),
      B.code('d6-modeled')
    ],
    exercise: { task: 'A company has the columns employee and manager. Which one is `NODE_ID` and which one is `PARENT_ID`? Which question finds all managers above one employee?', hint: 'The parent is the one above. For the second part, look at the three questions at the top of the page.' },
    related: ['day4/theory', 'day6/theory'], sources: ['cvHier', 'cvGuide']
  };

  const T = y => D6.feesOf(y).map(c => [c.id, c.title, m(c.total)]);
  const challenge = {
    id: 'challenge', title: 'Code alone: fees per course for a year', short: 'Code alone', level: 'Advanced',
    lead: 'Ninety minutes, a new case, and only you and Eclipse. The lesson before has all the parts that you need.',
    goals: ['Write a table function with a parameter', 'Use it in a CDS view', 'Check your result for two different years'],
    kw: 'challenge amdp function cds view course fees chosen year parameter alone independent day 6',
    blocks: [
      B.h('Your task'),
      B.note('info', 'The task', '**Use an AMDP function in a CDS view that shows the fees per course for a chosen year.**'),
      B.list(['The result has the course ID, the course title and the total of the fees.', 'The user of the view enters the year, for example 2026.', 'Only paid fees count. Open and refunded fees do not.', 'The data preview of the view shows the rows, and a small class prints them too.']),
      B.h('Prepare the tables'),
      B.p('You use the two tables of Day 5. Run both classes, first the one of Day 5.'),
      ref('d5-t-course', 'Table of courses: ZD5_COURSE_00'), ref('d5-t-fee', 'Table of fee receipts: ZD5_FEE_00'), ref('d5-fill-fee', 'Class that fills both tables: ZCL_D5_FILLFEE_00'), ref('d6-fill-fee', 'Class that adds the year 2025: ZCL_D6_MOREFEES_00'),
      B.note('info', 'Table missing in the first step?', 'If you did not do the task of Day 5, create the two tables first. The code is above.'),
      B.h('Expected output'),
      B.viz('day6Fees', {}, 'Compare your result', 'Choose the year that you entered in the data preview.'),
      B.note('warn', 'Your numbers are higher?', 'Then you counted fees that were never paid, or the rows of another client.'),
      B.h('Plan your objects'),
      B.viz('day4Checklist', { id: 'd6-challenge', items: [['order', 'Order of creation is clear: table function, class, view, program'], ['params', 'Table function with two parameters: client and year'], ['first', 'The first column of the result is the client'], ['class', 'Class with the marker interface and a method `FOR TABLE FUNCTION`'], ['year', 'The condition compares the year of `paid_on` with the parameter'], ['paid', 'Only paid fees'], ['join', 'The client is compared in the `WHERE` condition and in the join'], ['view', 'View with its own parameter for the year, and both values are passed on'], ['two', 'Result checked for 2025 and for 2026']] }, 'Checklist'),
      B.h('Hints'), B.p('Open a hint only when you are stuck for some minutes.'),
      B.viz('day4Hints', { id: 'd6', hints: [
        '**Start at the bottom.** First write the table function with its parameters and columns. Nothing else can be activated before it.',
        '**The frame** is the same as for `ZD6_TF_SALES_00`. Compare the lesson [AMDP in ABAP and CDS](#/learn/day6/consume).',
        '**Which type for the year?** Four digits without calculation: `abap.numc( 4 )` or `abap.char( 4 )`.',
        '**The year of a date.** `paid_on` is a text like 20260115. The year is at the beginning. SQLScript has a function that returns the first characters of a text.',
        '**The title** is in the table of courses. You can add it in the method or later in the CDS view. Both ways are right.',
        '**The view shows nothing?** Did you enter the year with four digits, and did you pass the client with `$session.client`?'] }, 'Hints, one at a time'),
      B.h('Your code'),
      B.viz('day4Editor', { id: 'd6-challenge', label: 'Table function, class, view and program', rows: 20, name: 'zd6_tf_coursefee_00' }, 'Write your solution', 'The text is saved in this browser while you type.'),
      B.h('Finished early?'),
      B.list(['Add a column with the number of paid receipts.', 'Show also the courses without any payment, with the total 0.', 'What should the view show if the user enters the year 1900? Discuss it with your neighbour.']),
      B.note('info', 'No solution on this page', 'Your trainer has the reference solution and discusses it with the class.')
    ],
    related: ['day6/consume', 'day5/tablefunction'], sources: ['d5tf', 'd5func', 'd6param']
  };

  const fine = l => { const f = D6.fine(l); return f === null ? 'Exception' : m(f); };
  const why = ['Returned early', 'Returned on the last day', 'Five days late, 5 times 5.00', 'Returned before it was borrowed', 'No return date at all'];
  const exam = {
    id: 'exam', title: 'Timed practice: a method that raises an exception', short: 'Timed exam practice', level: 'Intermediate',
    lead: 'Work as in an exam: 40 minutes to write the classes, then 20 minutes to check them.',
    goals: ['Write a method with a returning parameter', 'Create and raise your own exception', 'Test good and bad input', 'Review your own code with a list'],
    kw: 'timer exam method raise exception library fine return date due own exception class try catch 40 minutes 20 minutes review day 6',
    blocks: [
      B.h('The question'),
      B.note('info', 'Exam question', '**Write a library fine method with its own exception for a wrong return date.**'),
      B.list(['Class `ZCL_D6_FINE_00` with one method. It receives three dates: borrowed on, due on, returned on.', 'It returns the fine: 5.00 for each day after the due date. A book that comes back in time costs nothing.', 'The return date is wrong if it is before the day of borrowing. An empty date is wrong too. Then the method raises your own exception `ZCX_D6_RETURN_00`.', 'A second class `ZCL_D6_FINERUN_00` calls the method for the five cases below and prints the fine or the text of the exception.']),
      B.viz('day4Timer', { id: 'day6', code: 'Coding time. Write the exception class, the method and the test.', ready: 'Ready. Press Start when you have read the question.', done: 'Time is over. Compare your output with the expected results.' }, 'Exam timer', 'The time goes on when you open another page. You can pause it.'),
      B.h('Write your code'),
      B.p('This page does not check your code. Copy it into ADT, activate it, and press F9.'),
      B.viz('day4Editor', { id: 'd6-exam', label: 'Exception class, method and test class', rows: 20, name: 'zcl_d6_fine_00' }, 'Your answer'),
      B.h('Test cases and expected output'),
      B.table(['Borrowed on', 'Due on', 'Returned on', 'Expected', 'Reason'], D6.loans.map((l, i) => [D4.date(l[0]), D4.date(l[1]), l[2] === '00000000' ? 'empty' : D4.date(l[2]), fine(l), why[i]]), 'Five calls and their results'),
      B.h('Review list'), B.p('Use the 20 minutes of review for these questions.'),
      B.viz('day4Checklist', { id: 'd6-exam', items: [['super', 'Does the exception class inherit from a class that starts with `CX_`?'], ['raising', 'Is the exception declared after `RAISING`?'], ['value', 'Is the result declared as `RETURNING VALUE( )`?'], ['first', 'Is the input checked before the calculation?'], ['both', 'Are both wrong cases covered: too early, and empty?'], ['neg', 'Can the fine become negative if the book comes back early?'], ['try', 'Is `TRY` inside the loop, so that all five cases run?'], ['text', 'Does the output show a text that a librarian understands?'], ['active', 'Are all three classes active?']] }, 'Check your own work'),
      B.h('Common mistakes'),
      B.table(['Mistake', 'What happens', 'Correction'], [
        ['Early return is not handled', 'The fine is negative, for example -25.00', 'Calculate only if the book is late'], ['The dates are swapped', 'Late books cost nothing', 'The later date minus the earlier date'], ['`TRY` is around the whole loop', 'The program stops after the first wrong date', 'Put `TRY` inside the loop'], ['No `RAISING`', 'A syntax warning, and a runtime error instead of your text', 'Declare the exception in the method'], ['The result variable keeps its old value', 'A wrong date shows the fine of the book before', 'Print the fine inside `TRY`, directly after the call']], 'Common mistakes and corrections'),
      B.note('info', 'No solution on this page', 'After the review your trainer shows the reference solution.')
    ],
    related: ['day6/methods', 'day6/theory'], sources: ['d6raise', 'd6try', 'd6cat']
  };

  const theory = {
    id: 'theory', title: 'Theory: modeling projects in SAP HANA', short: 'University theory', level: 'Intermediate',
    lead: 'So far your objects lived in the ABAP system. In SAP HANA itself you work with projects: files first, database objects second.',
    goals: ['Explain what a database module contains', 'Describe the way from a file to a database object', 'Give a project access to external data', 'Use the basic Git steps', 'Describe a migration to the new project type'],
    kw: 'project web ide multi target application hdb module hdi container build deploy mta.yaml hdbcalculationview hdbsynonym hdbgrants external data user provided service virtual table git clone commit push pull branch migration assistant xs advanced studio day 6',
    blocks: [
      run('no', 'You do not need this for ABAP development, but it is part of the syllabus. SAP Web IDE for SAP HANA belongs to SAP HANA 2.0. In the cloud you use SAP Business Application Studio with the same kind of project.'),
      B.h('Modeling content in a project'),
      B.p('A project is a folder with text files. Each file describes one object, and its ending says which kind. **Build** reads the files and creates the objects in an **HDI container**. This is a schema of its own, which belongs to the project.'),
      B.viz('day6Project', {}, 'Walk through a project', 'Open the files of a small project for book sales.'),
      B.note('rule', 'Design time and runtime', 'The **file** is the design-time object. The table or view in the database is the **runtime object**. You always change the file and build again. Never change the object in the database by hand.'),
      B.h('Creating and managing projects'),
      B.steps(['Choose **File, New, Project from Template** and then **Multi-Target Application Project**.', 'Right-click the project and add a **SAP HANA Database Module**. This creates the folder `db` with the folder `src`.', 'Create tables, views and calculation views in `src`.', 'Right-click the module and choose **Build**. Read the messages in the console.', 'Check the data with **Data Preview** or in the Database Explorer.', 'For another system, build the whole project. You get one archive with the ending `.mtar`, which is deployed there.']),
      B.table(['You want to', 'You do'], [['Work on a project of a colleague', 'Clone it from Git'], ['Bring a project from a file', 'Import the archive with **File, Import**'], ['Keep names of different projects apart', 'Use a namespace in the file `.hdinamespace`'], ['Delete an object', 'Delete its file and build again'], ['Use a table of another container', 'Create a synonym']], 'Managing a project'),
      B.h('Access to external data'),
      B.p('A container sees only its own objects. For a table in another schema you need two things: a **permission** and a **synonym**.'),
      B.viz('day6External', {}, 'Open the door to another schema', 'Go through the steps one by one.'),
      B.table(['Where is the data?', 'What you need'], [['Another schema of the same database', 'User-provided service, a file `.hdbgrants` and a synonym'], ['Another HDI container', 'Its service, a role of that container and a synonym'], ['Another system', 'A remote source and a virtual table, see [accessing remote data](#/learn/day5/theory?s=accessing-remote-data)']], 'Three cases'),
      B.h('Git within SAP Web IDE'),
      B.p('Git keeps every version of your files and lets a team work on the same project. SAP Web IDE has a **Git pane** on the side, so you do not need the command line.'),
      B.viz('day6Git', {}, 'From your change to your team', 'Press the buttons in any order. Try what happens if a colleague is faster.'),
      B.table(['Step', 'What it does'], [['Clone', 'Copies a repository from the server into your workspace, once at the start'], ['Stage', 'Chooses the changed files for the next commit'], ['Commit', 'Saves the chosen files as a new version, only on your side. Write a short message.'], ['Push', 'Sends your commits to the server'], ['Fetch', 'Gets information about new commits from the server, without changing your files'], ['Pull', 'Fetch and merge in one step'], ['Branch', 'A separate line of work, for example for a new feature']], 'The words of Git'),
      B.note('warn', 'Git is not a deployment', 'Push saves your **files**. It creates nothing in the database. For this you build the module.'),
      B.h('Migrating modeling content'),
      B.p('Older systems have models that were built in SAP HANA studio and stored in the repository of SAP HANA. This way is no longer developed. The content moves into projects with the help of the **SAP HANA XS Advanced Migration Assistant**.'),
      B.table(['Old', 'New'], [['Package in the repository of SAP HANA', 'Project with an HDI container'], ['Attribute view', 'Calculation view of the type dimension'], ['Analytic view', 'Calculation view of the type cube with star join'], ['Script-based calculation view', 'Table function, used in a graphical calculation view'], ['File `.calculationview`', 'File `.hdbcalculationview`'], ['Analytic privilege as XML', 'Analytic privilege as SQL']], 'What becomes what'),
      B.steps(['**Prepare.** Convert attribute views, analytic views and script-based views in SAP HANA studio. The target system needs SAP HANA 2.0.', '**Run** the migration assistant for the packages that you choose.', '**Read the report.** It lists what was converted and what you must do by hand.', '**Import** the new project into SAP Web IDE and build it. Add synonyms and permissions for external tables.', '**Test.** Compare the results of the old and the new views, then deploy.']),
      B.note('tip', 'Start with one package', 'Migrate a small package first. You learn which problems come back again and again before you move everything.')
    ],
    related: ['calc/intro', 'day5/theory', 'day6/check'], sources: ['cvDev', 'cvGuide', 'cvMig']
  };

  const check = {
    id: 'check', title: 'Knowledge check: 10 MCQs', short: '10 MCQs', level: 'Fundamental',
    lead: 'Ten short questions. After the last one you repeat only the questions that went wrong.',
    goals: ['Check what you remember', 'Correct your wrong answers'], kw: 'mcq quiz test ten questions day 6',
    blocks: [B.viz('day4Quiz', { set: 'd6Quiz', done: 'day6/check' }, 'Ten questions'), B.p('Six questions are about the theory and four about the coding part.')],
    related: ['day6/theory', 'day6/methods', 'calc/check'], sources: ['cvDev', 'd5ref']
  };

  AV.registerModule({ id: 'day6', title: 'Day 6: AMDP II and Modeling Projects', summary: 'Parameters, errors and exceptions, AMDP inside CDS, a hierarchy query, and projects in SAP HANA.', topics: [methods, parameters, errors, consume, hierarchy, challenge, exam, theory, check] });
})();
