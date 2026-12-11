# MyIITB — intranet redesign demo

Clickable prototype of IIT Bombay's MyIITB intranet redesign:

- **Role launcher** (the home page): pick a role, and it opens in a new tab. Every tab shares the same data.
- **Role landings** (`home/<role>/`): Today, Campus and the role's own tab, for faculty, the Dean's office, IRCC desks,
  accounts, project staff, candidates and students.
- **DRONA** (`drona/`): research administration: projects, MOUs, IPR and staff hiring.
- **Faculty Portal** (`faculty-portal/`): a faculty member's profile, teaching, student guidance, projects, research
  outputs, services, outreach and annual reports.

**Live:** https://myiitb.github.io/my.iitb/

Static HTML, CSS and JavaScript. There is no backend: the data is sample data, kept in each visitor's own browser
(`localStorage`). Phone numbers are fake; projects, clients and the student are fictional. In the Faculty Portal,
IDs, dates of birth, students, interns, amounts and report text are placeholders.

## Run locally

Serve the folder over HTTP, then open `http://127.0.0.1:8765/`:

```
npx serve -l 8765
```
