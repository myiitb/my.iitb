# MyIITB — Faculty Portal demo

Clickable prototype of the **Faculty Portal** in IIT Bombay's MyIITB intranet redesign: a faculty member's profile,
teaching, student guidance, projects, research outputs, services, outreach and annual reports.

**Live:** https://myiitb.github.io/my.iitb/

Static HTML, CSS and JavaScript. There is no backend: the data is sample data, kept in each visitor's own browser
(`localStorage`). Personal details in the sample are masked: IDs, dates of birth, students, interns, amounts and
report text are placeholders.

## Run locally

Serve the folder over HTTP, then open `http://127.0.0.1:8765/`:

```
npx serve -l 8765
```
