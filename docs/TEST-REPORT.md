# Testing report

Date: 30 December 2026. Browser: Chromium, opened from `index.html` without a server.

## Result

| Test | Checks | Failed |
| --- | --- | --- |
| All pages at 1440, 820 and 375 pixels, light and dark | 3580 | 0 |
| Internal links | 133 | 0 |
| Search results and quiz links | 332 | 0 |
| Features (list below) | 353 | 0 |
| Day 4 module | 407 | 0 |
| Browser console errors and warnings | none | |

Features tested: menu, quick navigation, breadcrumb, back button, search with filters, annotation and type filters, line explanations, copy, reset, own student number, folds, 71 diagram interactions, every quiz question with its right answer, wrong answers, retry, score, progress after a reload, reset, dark mode, larger text, phone menu, and text contrast (WCAG AA) on 14 pages in both themes.

## Problems found and fixed

- Escape in the search box cleared the text but did not close the search.
- The practical challenges in the quiz did not start.
- Three pages were wider than a phone screen.
- The progress link in the top bar was too small for touch.
- A selected code line lost its colour while the mouse was over it.

## Code examples

- **89 ABAP and CDS examples** were parsed with abaplint for release 7.58. No errors. The table definitions, some access controls and service definitions have no parser there, so they were compared with the SAP documentation only.
- **31 ABAP programs**, including the quiz questions "What does this code write?", were run in an ABAP emulator with a small database. The output matched the output shown on the site. Two of them read stand-in tables in place of the CDS views.
- **Not run on a real SAP system.** The CDS views, access controls, extensions and the Day 4 programs need a check there. Expected previews were calculated from the sample data.

## Where the site differs from the brief

SAP's documentation for release 7.58 is stricter than the brief in a few places. The site follows SAP.

- A CDS view entity has no `ORDER BY`. Sorting is shown in the ABAP `SELECT`.
- Conditions in a view entity have no `IN`. The site shows `or` and `between` there, and `IN` in ABAP SQL.
- `REFRESH` is obsolete. It is shown as old code, with `CLEAR` as the replacement.
- `INSERT ... FROM TABLE` with an existing key raises an exception. The fill class handles it.
- Virtual elements and compositions need more than a simple view. They are marked as advanced.
