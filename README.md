# ABAP Learning Visualizer

Interactive lessons for ABAP Dictionary, internal tables, ABAP classes and Core Data Services (CDS). Plain HTML, CSS and JavaScript. No build, no server code, no account.

## Open it

- **Simplest:** double-click `index.html`.
- **With a local server:** run `python3 -m http.server 8080` in this folder and open `http://localhost:8080`.
- **On Vercel:** import the repository, choose the framework preset **Other**, leave the build command empty and deploy. The output directory is the root folder.

## What is inside

| Area | Content |
| --- | --- |
| Lessons | 12 modules with 81 topics, including calculation views, Day 4: Advanced CDS, Day 5: SQLScript for ABAP developers, and Day 6: AMDP II and modeling projects. The roadmap lists them by class day. |
| Explorers | 21 annotations and 26 data types, with filters |
| Practical Lab | The Book Shop project in 13 steps, and 18 common errors |
| Code Reference | Every example, with an explanation for each line |
| Quiz | 76 questions and 5 practical challenges in three levels |

Type a student number into the **Your number** box at the top. All object names and all copied code then end with that number, so a whole class can work in one system.

Progress is stored only in the browser of the student.

## Release

The code follows ABAP release 7.58 (SAP S/4HANA 2023). Each lesson links to the SAP documentation it was checked against.

## Change the content

Lessons are data. See `docs/CONTENT.md`.

## Tests

```
npm install
npm test            # browser test of the whole site
npm run test:abap   # syntax check of the ABAP and CDS examples
```

The last results are in `docs/TEST-REPORT.md`.

The "72" fonts in `assets/fonts` are by SAP. Their licence is in the same folder.
