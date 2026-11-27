# MyIITB — UX demo

Clickable prototype of IIT Bombay's MyIITB intranet redesign and **DRONA**, its research-administration app
(projects, MOUs, IPR, staff hiring).

**Live:** https://myiitb.github.io/my.iitb/

Static HTML, CSS and JavaScript. There is no backend: the data is sample data, kept in each visitor's own browser
(`localStorage`). Pick a role on the sign-in page; open several roles in separate tabs to walk a scenario between them.

Phone numbers and extensions are made up (extensions starting with 0 are not real IITB lines).

## Run locally

Serve the folder over HTTP, then open `http://127.0.0.1:8765/`:

```
npx serve -l 8765
```
