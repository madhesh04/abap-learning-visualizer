# Testing report

Date: 1 January 2027. Browser: Chromium, opened from `index.html` without a server.

## Result

| Test | Checks | Failed |
| --- | --- | --- |
| All pages at 1440, 820 and 375 pixels, light and dark | 4560 | 0 |
| Internal links | 192 | 0 |
| Search results and quiz links | 513 | 0 |
| Features (list below) | 422 | 0 |
| Day 4 module | 407 | 0 |
| Day 5 module | 524 | 0 |
| Day 6, calculation views, SQL views, recap of UI annotations | 812 | 0 |
| Browser console errors and warnings | none | |

Features tested: menu, quick navigation, breadcrumb, back button, search with filters, annotation and type filters, line explanations, copy, reset, own student number, folds, 117 diagram interactions, every quiz question with its right answer, wrong answers, retry, score, progress after a reload, reset, dark mode, larger text, phone menu, and text contrast (WCAG AA) on 26 pages in both themes.

## Problems found and fixed

- Escape in the search box cleared the text but did not close the search.
- The practical challenges in the quiz did not start.
- Two pages were wider than a phone screen.
- The progress link in the top bar was too small for touch.
- A selected code line lost its colour while the mouse was over it.

## Code examples

- **117 ABAP and CDS examples** were parsed with abaplint for release 7.58. No errors. The table definitions, some access controls and service definitions have no parser there, so they were compared with the SAP documentation only.
- **36 ABAP programs**, including the quiz questions "What does this code write?", were run in an ABAP emulator with a small database. The output matched the output shown on the site. Two of them read stand-in tables in place of the CDS views.
- **Day 5.** The SQLScript blocks and the AMDP method bodies run only in SAP HANA. They were compared with SAP's SQLScript reference and AMDP documentation, not executed. The totals of the SELECT lesson were checked with the same query in SQLite. The two fill classes ran in the emulator.
- **Day 6.** The discount method with its exception class and the two data classes ran in the emulator. The AMDP classes, the table function with its views, and the hierarchy query were parsed and compared with SAP's documentation, not executed. The fees per year were checked in SQLite.
- **Calculation views and projects** are theory pages. They follow SAP's Modeling Guide and Developer Guide for SAP HANA 2.0 SPS 07. Nothing was built in SAP Web IDE.
- **Not run on a real SAP system.** The CDS views, access controls, extensions, the Day 4 programs and the Day 5 and Day 6 AMDP classes need a check there. Expected previews were calculated from the sample data.

## Where the site differs from the brief

SAP's documentation for release 7.58 is stricter than the brief in a few places. The site follows SAP.

- A CDS view entity has no `ORDER BY`. Sorting is shown in the ABAP `SELECT`.
- Conditions in a view entity have no `IN`. The site shows `or` and `between` there, and `IN` in ABAP SQL.
- `REFRESH` is obsolete. It is shown as old code, with `CLEAR` as the replacement.
- `INSERT ... FROM TABLE` with an existing key raises an exception. The fill class handles it.
- Virtual elements and compositions need more than a simple view. They are marked as advanced.
