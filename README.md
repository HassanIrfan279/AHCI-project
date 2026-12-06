# Internship Readiness and Application Workspace

[Open the live application](https://internship-readiness-workspace-group23.damonsalvatore2112.chatgpt.site) and [watch the captioned demo](https://internship-readiness-workspace-group23.damonsalvatore2112.chatgpt.site/demo).

Group 23, CS3014 Applied HCI. Responsive, browser-local workspace for saving internship opportunities, assessing readiness and recording applications.

## Run locally

Run `python -m http.server 8080 --directory dist` from this folder. Open http://localhost:8080 in a current browser. You can also open `dist/index.html` directly for the working forms. Serve over HTTP on localhost or HTTPS to test offline caching.

There is no test account. Choose **Explore sample data** to practice, or agree to local browser storage on the setup screen to keep changes across reloads. Example organizations and URLs are illustrative. The app records applications already made by the student.

## Walk through the main workflows

1. Choose **Add opportunity**. Try saving a blank form. Enter a role title and a deadline, optionally add a source URL, and save.
2. From **Opportunity Details**, open **Check eligibility**. Add or classify a criterion as Unsure. Save the gap to the checklist and tick the new task.
3. Open **Plan application**. Choose a CV version and save. Open **Record submission**, select Applied, supply the actual date and channel, and confirm. Verify the saved stage in **Tracker**. In **Deadline Calendar**, open the role's deadline and correct the date.

The application includes 16 routes. Filters, tracking, snapshots of document metadata, interview notes, follow-up reminders, data export, draft recovery, and confirmed removal with short-lived Undo work in the browser. The service worker caches the app shell after the first online visit. The fixture query `?preview=1&state=empty#roles` shows the designed empty state reproducibly. Use a regular URL for normal persistence.

## Files

- `dist/index.html` contains the application shell and native dialog.
- `dist/style.css` contains the layout and accessible component styles.
- `dist/app.js` contains route rendering, validation, sample data, local persistence and event handling.
- `dist/Inter-Latin.woff` contains the bundled Inter font subset under its accompanying Open Font License.
- `dist/sw.js` caches the application shell on secure origins.

## Project credits

Individual contributions and student identifiers are recorded in the course report. ChatGPT assisted with application code, design production, browser verification and report preparation. The prototype extends the earlier Group 23 wireframes.
