# CV block specification

A CV starts with a header. Each section then groups one or more blocks of the same type under a single heading. For example, two jobs share one Work Experience heading. Choose the sections and their order for each CV, and omit empty sections. Use the order supplied for entries and bullet points.

The examples below form one fictional CV for Alex Morgan. The tables describe placement on the page. Their borders and column labels are documentation only.

## Global formatting

| Element | Style |
| --- | --- |
| Page | A4, single column, 12 mm margins on all sides |
| Typeface | Helvetica or a similar sans serif, black throughout |
| Name | 23 pt, bold, left-aligned |
| Section headings | 12 pt, bold, uppercase, with a thin rule underneath |
| Body | 11 pt, approximately 12.7 pt between baselines |
| Block spacing | Add 4 pt between consecutive blocks in the same section |
| Alignment | Start at the left margin unless a field is explicitly right-aligned. Never centre text. |
| Date range | Three-letter English month and four-digit year, separated by a spaced en dash, e.g. Sep 2019 – Jun 2022. Use Present for an ongoing role. |
| Single date | Month and year, e.g. Mar 2025 |
| Links | Black, underlined, clickable, with a readable address |
| Bullets | Use a round bullet at the left margin. Align wrapped lines with the first word of the bullet text. |

Keep each left and right pair on one line when space allows. If the fields would overlap, wrap the left field while keeping the right field aligned to the top right. A one-line summary is a short sentence that can wrap naturally. Keep all content as selectable text in reading order, with left fields before right fields.

## CV header

Place the full name on the first line. Directly beneath it, put the email address, LinkedIn profile and GitHub profile on one left-aligned line. Separate available links with vertical bars. Omit missing links and their separators.

**Alex Morgan**\
[alex.morgan@example.com](mailto:alex.morgan@example.com) | [linkedin.com/in/alex-morgan-example](https://www.linkedin.com/in/alex-morgan-example) | [github.com/alex-example](https://github.com/alex-example)

## CV blocks

### Summary

Introduce the candidate’s background and focus in a short paragraph.

| Line | Left | Right |
| --- | --- | ---: |
| 1 onwards | Plain paragraph | |

**Example**

Software engineer building tools for transport planners and dispatchers. I use journey data to identify delays and help teams plan routes and shifts.

### Education

Use one block per qualification. Bullets can cover a dissertation, relevant modules, prizes or other academic work.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Institution** | Start – end |
| 2 | *Qualification and subject* | |
| 3 | One-line summary of results or specialisation | |
| 4 onwards | Bullet points | |

**Example**

| **University of Bristol** | Sep 2019 – Jun 2022 |
| :--- | ---: |

*BSc Computer Science*\
First-class honours, specialising in databases and transport modelling.

- **Dissertation:** Compared three methods for forecasting train delays using two years of arrival records.
- **Relevant modules:** Database Systems, Algorithms and Data Visualisation.

### Work Experience

Use one block per role. Describe the job in the summary and give specific contributions or results in the bullets.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Job title** | Start – end |
| 2 | *Employer* | *Location* |
| 3 | One-line role summary | |
| 4 onwards | Bullet points | |

**Example**

| **Software Engineer** | Jul 2022 – Present |
| :--- | ---: |
| *Northbank Logistics* | *Bristol, UK* |

Build routing tools for dispatchers managing 12,000 deliveries a day.

- Cut route planning time from 18 minutes to 6 by caching travel times between frequent stops.
- Prevented duplicate alerts when drivers reconnected after losing mobile coverage.
- Worked with six dispatchers to simplify the late deliveries report, saving 30 minutes per shift.

### Projects

Use one block per project. End the block with a left-aligned link to its GitHub repository.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Project name** | |
| 2 | *Comma-separated technology stack* | |
| 3 | One-line project summary | |
| 4 onwards | Bullet points | |
| Final | *Project Link:* followed by the GitHub URL | |

**Example**

**Rail Delay Explorer**\
*Rust, Axum, SQLite, JavaScript*\
Built a web application that compares delays across 40 commuter routes.

- Processed 3 GB of timetable records using less than 150 MB of memory.
- Reduced median query time from 420 ms to 35 ms by indexing station pairs and departure times.
- Added tests for cancelled services, overnight journeys and daylight saving changes.

*Project Link:* [github.com/alex-example/rail-delay](https://github.com/alex-example/rail-delay)

### Extracurricular / Volunteering

Use the Work Experience layout for each activity, with the organisation in the employer position.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Role title** | Start – end |
| 2 | *Organisation* | *Location* |
| 3 | One-line role summary | |
| 4 onwards | Bullet points | |

**Example**

| **Volunteer Ride Coordinator** | Mar 2023 – Oct 2025 |
| :--- | ---: |
| *Avon Community Cycling* | *Bristol, UK* |

Organised monthly group rides for people new to cycling in the city.

- Mapped eight low-traffic routes and recorded accessible rest stops for each ride.
- Trained 12 volunteers to lead rides and carry out pre-ride bicycle checks.

### Publications

Use one block per published work. List all authors in publication order and link to the published work on the final line.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Title of published work** | Publication date |
| 2 | Authors and co-authors | |
| 3 | *Journal or publication name* | |
| 4 | One-line summary | |
| 5 onwards | Bullet points | |
| Final | *Publication Link:* followed by the publication URL | |

**Example**

| **Forecasting Delays on Regional Rail Routes** | Nov 2023 |
| :--- | ---: |

Alex Morgan, Sam Rivera and Priya Chen\
*Journal of Regional Transport Data*\
Compared three forecasting methods for morning and evening commuter services.

- Evaluated each method against six months of previously unseen arrival records.
- Published the evaluation scripts and a guide to reproducing the results.

*Publication Link:* [example.org/publications/rail-delays](https://example.org/publications/rail-delays)

### Certifications

Use one two-line block per credential.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Certification name** | Date attained |
| 2 | Awarding institution | |

**Example**

| **Certificate in Transport Data Analysis** | Mar 2024 |
| :--- | ---: |
| Westbridge Institute of Transport | |

### Awards / Honours

Use one block per distinction. Explain what the award recognised in the summary.

| Line | Left | Right |
| --- | --- | ---: |
| 1 | **Award or honour** | Award date |
| 2 | Awarding institution | |
| 3 | One-line summary | |

**Example**

| **Community Mobility Award** | Sep 2025 |
| :--- | ---: |
| Avon Cycling Forum | |

Recognised for creating a network of beginner-friendly cycle routes across Bristol.

### Skills

Group related skills on one line per type. Repeat the line for each category, using a bold label followed by a comma-separated list in regular text.

| Line | Left | Right |
| --- | --- | ---: |
| Each category | **Skill type:** List of skills | |

**Example**

**Programming Languages:** Rust, Python, JavaScript, SQL\
**Technologies:** SQLite, Axum, Docker, Git, Linux\
**Languages:** English (native), Spanish (professional working proficiency)

## JSON contract

[cv.json](cv.json) contains a complete example with all nine sections. The root object has two required fields.

- `header` contains a nonblank `name` and optional `email`, `linkedin` and `github` strings. Omit unused contacts.
- `sections` is an ordered array. Each section has a `type` string and an `entries` array. The type selects a Rust `Section` variant and the corresponding Typst layout. Empty sections produce no heading.

For example, a CV with one ongoing role looks like this.

```json
{
  "header": { "name": "Alex Morgan" },
  "sections": [
    {
      "type": "work_experience",
      "entries": [
        {
          "title": "Software Engineer",
          "employer": "Northbank Logistics",
          "location": "Bristol, UK",
          "start": "2022-07",
          "end": null,
          "summary": "Build routing tools for dispatchers.",
          "bullets": ["Reduced route planning time by two thirds."]
        }
      ]
    }
  ]
}
```

All entry fields in the table are required. Each value is a string unless marked as an array or a nullable date. Rust rejects unknown fields and section types.

| Section type | Fields in each entry |
| --- | --- |
| `summary` | `text` |
| `education` | `institution`, `qualification`, `start`, `end`, `summary`, `bullets` |
| `work_experience` | `title`, `employer`, `location`, `start`, `end`, `summary`, `bullets` |
| `projects` | `name`, `stack`, `summary`, `bullets`, `github` |
| `volunteering` | Same fields as `work_experience`. Use `employer` for the organisation. |
| `publications` | `title`, `date`, `authors`, `journal`, `summary`, `bullets`, `url` |
| `certifications` | `name`, `date`, `institution` |
| `awards` | `name`, `date`, `institution`, `summary` |
| `skills` | `category`, `skills` |

- `bullets`, `stack`, `authors` and `skills` are ordered arrays of strings. Use `[]` for an entry without bullets.
- `date`, `start` and `end` use `YYYY-MM`. Only `end` accepts JSON `null`, displayed as Present. A dated end must be on or after the start.
- Supply absolute HTTP or HTTPS addresses for `github`, `linkedin` and `url`. Supply a bare email address without mail parameters.
- Treat all strings as plain text. Typst supplies the headings, emphasis, bullet markers and link labels.

## Generating a PDF

Preview and Export PDF run [the Rust renderer](renderer/src/pdf.rs) in a browser worker. The first render loads the Wasm module. The browser keeps CV data and font files local. Export reuses the preview when the CV and font selection are unchanged.

The editor accepts up to 2 MiB of UTF-8 JSON. The smallest complete CV is `{"header":{"name":"Alex Morgan"},"sections":[]}`. The renderer validates the [CV fields](renderer/src/cv.rs) and compiles [cv.typ](cv.typ) in memory. The Wasm export `render_pdf(cv_json, font_family, font_files)` takes JSON text, a family label and an array of Uint8Array font files. It returns PDF bytes. Native tests call `generate_pdf(input: &[u8])` with the default font.

### Fonts

Liberation Sans comes bundled with the app under the [SIL Open Font License](frontend/public/LiberationSans-LICENSE.txt). Choose **Use system fonts** to grant access to installed families in supported browsers over HTTPS or localhost. The app reads font bytes only for the chosen family. Alternatively, use **Open font files** to select .ttf or .otf files from one family together. Include regular, bold and italic faces for best results.

Drafts retain the font selection label. After a reload, grant access to system fonts again or reopen your files to restore a custom font. You can always switch to Liberation Sans. Fonts can change line breaks and page count.

### Build and deploy

Install Rust with rustup and Node.js with npm. From the repository root run

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked
cd frontend
npm ci
npm run dev
```

Restart the development server after changing Rust, the template or bundled fonts to rebuild Wasm. Run `npm run build` in `frontend` for production. Publish the contents of `frontend/dist/` on a static host. Serve .wasm files as `application/wasm` with HTTP compression enabled. Relative asset URLs support deployment under a subdirectory.

### Tests

Install Poppler for `pdftotext`, `pdfinfo` and `pdffonts`. From the repository root run

```sh
cargo test --manifest-path renderer/Cargo.toml
cd frontend
npm test
npx playwright install chromium
npm run e2e
```

The browser tests build and serve the production site without a PDF API.
