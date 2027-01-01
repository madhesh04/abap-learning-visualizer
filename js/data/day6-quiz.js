/* Day 6 knowledge check. Ten original questions on easy level: six about the theory, four about the coding part. Same format as day4-quiz.js. */
AV.d6Quiz = [
  { area: 'Modeling in a project', link: 'day6/theory?s=modeling-content-in-a-project', q: 'You changed a calculation view file in your project. What must you do so that the view in the database changes too?', o: ['Push the file with Git', 'Build the module', 'Close the editor', 'Restart SAP HANA'], a: 1,
    why: ['Git saves your files. It creates nothing in the database.', 'Build reads the files and creates or changes the objects in the container.', 'Closing the editor changes nothing.', 'A restart does not read your project files.'] },
  { area: 'Modeling in a project', link: 'day6/theory?s=modeling-content-in-a-project', q: 'What is an HDI container?', o: ['A backup file', 'A schema of its own for the objects of a project', 'A table for texts', 'An ABAP package'], a: 1,
    why: ['A backup is something else.', 'The build creates all tables and views of the project there.', 'Texts are stored in normal tables.', 'ABAP packages are in the ABAP system.'] },
  { area: 'Managing projects', link: 'day6/theory?s=creating-and-managing-projects', q: 'Which folder of a database module contains the tables and views?', o: ['src', 'cfg', 'node_modules', 'docs'], a: 0,
    why: ['All design-time files of the database objects are in `db/src`.', 'Here are configurations such as permissions for external objects.', 'This folder contains tools for the build.', 'Documents are not database objects.'] },
  { area: 'External data', link: 'day6/theory?s=access-to-external-data', q: 'Your project must read a table of another schema. What gives this table a name inside your container?', o: ['A synonym', 'A commit', 'A branch', 'An index'], a: 0,
    why: ['The synonym points to the table. You also need the permission to read it.', 'A commit saves files in Git.', 'A branch is a line of work in Git.', 'An index makes reading faster.'] },
  { area: 'Git', link: 'day6/theory?s=git-within-sap-web-ide', q: 'Your colleague cannot see your commit yet. What did you forget?', o: ['Stage', 'Push', 'Clone', 'Fetch'], a: 1,
    why: ['Without staging there would be no commit.', 'A commit exists only on your side until you push it.', 'You clone once at the start.', 'Fetch brings news to you, not to your colleague.'] },
  { area: 'Migration', link: 'day6/theory?s=migrating-modeling-content', q: 'What replaces a script-based calculation view after the migration?', o: ['An Excel file', 'A table function', 'A row store table', 'A Fiori app'], a: 1,
    why: ['Excel has nothing to do with this.', 'The script moves into a table function. A graphical calculation view can use it.', 'A table stores data, it contains no script.', 'An app shows data, it does not replace a view.'] },
  { area: 'Methods', link: 'day6/methods?s=the-four-kinds-of-parameters', q: 'A method has exactly one result, and you want to use it inside an expression. Which kind of parameter do you choose?', o: ['IMPORTING', 'RETURNING', 'CHANGING', 'RAISING'], a: 1,
    why: ['This is for input.', 'There can be only one, and it must be passed with `VALUE( )`.', 'This is for values that go in and out.', 'This lists exceptions, not results.'] },
  { area: 'Exceptions', link: 'day6/methods?s=three-kinds-of-exception-classes', q: 'What happens to the other lines inside TRY after an exception was raised?', o: ['They run as usual', 'They are skipped', 'They run twice', 'They run after CATCH'], a: 1,
    why: ['ABAP leaves the block at once.', 'ABAP jumps to the matching `CATCH`.', 'Nothing is repeated by itself.', 'After `CATCH` the program goes on behind `ENDTRY`.'] },
  { area: 'AMDP errors', link: 'day6/errors', q: 'Which exception class catches every error of an AMDP call?', o: ['CX_AMDP_ERROR', 'CX_SY_ZERODIVIDE', 'ZCX_D6_PRICE_00', 'CX_AMDP_VERSION_MISMATCH'], a: 0,
    why: ['It is the parent of all AMDP exceptions.', 'This one is for a division by zero in ABAP.', 'This is our own class for a wrong price.', 'This is only one special case.'] },
  { area: 'AMDP in CDS', link: 'day6/consume?s=yesterday-s-table-function-in-a-view', q: 'A CDS view reads a table function with the parameter p_client. What do you write?', o: ['Nothing, CDS fills it', 'p_client : $session.client', 'p_client = sy-mandt', ':p_client'], a: 1,
    why: ['Only ABAP SQL fills it by itself.', 'In CDS you pass the session variable yourself, with a colon.', 'CDS does not know ABAP system fields.', 'This is how SQLScript reads the value.'] }
];
