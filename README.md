# Cairn

**The cold outreach ledger. Marks every contact, never loses one.**

Cairn is a single-page web app that runs as a [Claude](https://claude.ai) artifact. It keeps one clean record of every law-firm contact used for cold outreach, and generates the send lists for each campaign from that record, so the same person is never emailed twice, never emailed after unsubscribing, and never emailed while their firm is a client.

The whole app is one file: [`src/index.html`](src/index.html). There is no server and no build step. **This repository contains code only: no contacts, no ledger data, no backups.**

---

## What it does

| Area | What you get |
| --- | --- |
| **Dashboard** | Live totals, a diagram of how the law-firm lists connect (General, Mid-size, New, Priority for Vertical A / Vertical B, Team Leads, ranked-firm groups), and charts of who each campaign goes to. |
| **Import contacts** | CSV / Excel import with column mapping, one-contact form, paste box for messy text ("Jane Doe and Sam Lee - jane@… and sam@…"), B2B / B2C classification, city backfill, JSON restore. Every new row is checked against the ledger and the do-not-email list first. |
| **Clean up a sheet** | Takes any spreadsheet of people (wide sheets, several people per row, names and emails in one column) and reshapes it into one person per row, holding back rows where the name and email do not match. |
| **Generate / view lists** | Pick categories, B2B / B2C, Priority filter (any / only Priority firms / exclude Priority firms) and list size; get capped, numbered lists to export as CSV, Excel, or a Google Sheet. Ready-made campaign presets (Campaign A, Campaign A without Priority, Campaign B, Priority, Vertical B, Vertical A) plus your own saved presets. |
| **Outreach plan** | Plans sends over time and puts entries on a Google Calendar. |
| **Email script** | Stores the outreach email and generates a Google Apps Script mail-merge for it. |
| **Do-not-email** | Block a person or a whole firm by domain, keep the existing-client domain list, see recently blocked, download the lists. |
| **Browse ledger** | Search and filter every contact and see every tag. |
| **Change log** | Every change, with before / after counts that are checked to reconcile. |
| **Integrity check** | Audits the ledger for broken rules (duplicates, mixed B2B / B2C at a firm, clients not blocked, …) and offers fixes. |
| **Ask Cairn** | Answers questions about the ledger and its rules from live counts and the built-in documentation; no AI guessing at run time. |
| **How it works** | Full in-app documentation, change history and QA table (also in [`docs/how-it-works.md`](docs/how-it-works.md)). |
| **Branding** | Logo / name, plus the rebuild prompt (also in [`docs/rebuild-prompt.md`](docs/rebuild-prompt.md)). |

### The rules it enforces

- **One record per email address.** Re-importing someone adds tags; it never duplicates them.
- **One B2B / B2C value per firm.** A firm is either B2B or B2C across all its people. Vertical A is always B2B; Vertical B is always B2C.
- **A current client is a whole firm.** Adding a client domain blocks and tags everyone at that firm, now and on future imports.
- **The Priority filter works on firms, not people.** "Exclude Priority firms" also removes untagged colleagues at a Priority firm.
- **Do-not-email always wins.** Blocked people never appear in a generated list, whatever filters are set.
- **Extra tags sit on a parent list.** E.g. *Mid-size Firms* on *General Firms*; ticking the extra tag ticks the parent.
- **Every change is logged and reconciled.** Each bulk change writes one change-log entry whose totals must add up.

---

## How it runs

Cairn is built for the Claude artifact runtime. It calls `window.claude.use(name)` for:

| Capability | Used for |
| --- | --- |
| `db` | The ledger database (see data model below). |
| `downloads` | Saving CSV / Excel / JSON files. |
| `mcp` | Google Drive (send lists to Google Sheets, backups) and Google Calendar (outreach plan) through the opener's own connected accounts. |
| `assets` | Storing the uploaded logo. |

External libraries are loaded from cdnjs: PapaParse 5.4.1 and SheetJS (xlsx) 0.18.5.

### Data model (collections in `db`)

| Collection | Holds |
| --- | --- |
| `contacts` | One document per email: name, firm domain, city, `status` (`active` / `do_not_email`), `categories`, `categoryMeta` (per-category segment B2B / B2C, date added, Priority vertical). |
| `changelog` | Every change, with type, counts, verification. |
| `meta` | Settings: `categories`, `categoryInfo`, `clientDomains`, `blockedDomains`, `branding`, `emailScript`, `presetPrefs`, `sheetsExport`, `backupBundle`, `cairnBuild`. |
| `presets` | Saved list filters (filters only, never emails). |
| `pushes`, `plans`, `audits` | Google Sheets pushes, outreach plans, integrity-check runs. |

---

## Setup

### 1. Configure

At the top of the main script in `src/index.html`:

```js
var CAIRN_CONFIG = {
  calendarId: '',              // Google Calendar ID for outreach entries (blank: your primary calendar)
  calendarName: 'Team Workspace',
  timeZone: 'America/New_York',
  backupFolderId: '',          // Google Drive folder ID for backups (blank: the root of your Drive)
  emailAttachmentFileId: ''
};
```

Fill in your own calendar and Drive folder IDs. None of the original IDs are included in this repository.

### 2. Publish as a Claude artifact

Ask Claude to publish `src/index.html` as an artifact with the `db`, `downloads`, `mcp` (Google Drive and Google Calendar connectors) and `assets` capabilities. The database starts empty; import contacts from the **Import contacts** tab.

### 3. Or run it locally for development

```bash
npm install
npm run preview      # writes dist/local.html
```

Open `dist/local.html` in a browser. It uses [`dev/mock-claude-runtime.js`](dev/mock-claude-runtime.js), a stand-in for the Claude runtime that keeps data in that browser's `localStorage`. Google Drive / Calendar features are not available locally and fail with a clear message. Reset local data with `localStorage.removeItem('cairn-dev-db')`.

---

## Development

```bash
npm install
npm run lint     # extracts the main script to build/app.js and runs ESLint
npm test         # runs every tests/*.test.js against src/index.html in jsdom
npm run docs     # regenerates docs/*.md from the page
```

- **Tests** load the page in jsdom with an in-memory database ([`tests/harness.js`](tests/harness.js)) and drive the real UI: import, rules (client firms, Priority filter), categories and extra tags, presets, campaign lists and charts. All test data is fictional. Run one file with `node tests/run-all.js presets`, or test a different copy of the page with `PAGE=path/to/index.html npm test`.
- **Documentation rule:** any change to behaviour is documented in the page's *How it works* tab and rebuild prompt in the same change, then `npm run docs` refreshes the Markdown copies.

## Repository layout

```
src/index.html                 the app (HTML, CSS and script in one file)
dev/mock-claude-runtime.js     local stand-in for window.claude.use
scripts/extract-script.js      pulls the main script out for linting
scripts/make-local-preview.js  builds dist/local.html
scripts/export-docs.js         builds docs/*.md from the page
tests/                         jsdom harness and test scripts
docs/how-it-works.md           the in-app documentation, change history and QA table
docs/rebuild-prompt.md         the full specification for rebuilding Cairn
```

## Data and privacy

This repository contains no contact data and no identifying details: people, company, client, campaign and publication names have been replaced with neutral placeholders (for example *Campaign A*, *Campaign B*, *Newsletter List*, *Ranked 200*, *Colleague* / *Owner* on the outreach plan), and the email script ships with a placeholder email. No contact data belongs in this repository. `.gitignore` excludes CSV / Excel files, backups and exports. The ledger itself lives only in the artifact's database.
