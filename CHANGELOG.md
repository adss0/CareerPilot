# Changelog

All notable changes to CareerPilot. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.12.0] - 2026-12-30

From a full user test of every page.

### Added

- **LinkedIn people on each job.** Add someone you've asked to connect with, by pasting their link (it fills in the name) or typing it, with a note about what to say. CareerPilot asks after two days whether they've accepted, reminds you to message them once they have, checks a week later whether they replied, and reminds you to get back to them. Reminders show your note on the Dashboard, on every page's "Coming up" banner, and as a Windows notification if you allow those. It never touches your LinkedIn account.
- **The day you applied**, in the side panel and on the job's Details & timeline tab. It's filled in when you mark a job as applied, and you can add or correct it, for example for jobs you imported.
- **A time on tests and interviews**, such as "due 25 Nov, 17:00", shown in the sheet, reminders, calendar and Excel export.
- **Sort by "What's due next"**: the nearest test, interview or closing date at the top.
- **"No reply for 34 days"** on jobs where you've heard nothing for three weeks or more, so you know who to chase.
- **Undo** when you delete a job. It goes straight to the recycle bin, without a question first.
- **Animations:** the side panel slides in and out, the line under tabs slides across, search results appear one after another, the Dashboard's numbers count up the first time you open it, and a tick with a burst of colour marks an application or an offer. They're short, and calmer if Windows is set to show fewer animations.
- **A warning before you lose unsaved edits.** Leaving your profile, a job's details, a cover letter, a tailored CV or the settings with unsaved changes now asks first. Before, they just disappeared.
- **Esc closes the side panel** on Applications and Find jobs.
- "Show every job" when your search or filters hide everything, and "Find the next job" once you've applied.

### Changed

- The Dashboard's main buttons are now Find jobs and Add job. Import is still in the menu.
- **Applications and the Calendar keep your place too.** Your search, filters, sort order, open job and month are still there when you come back from another page, until you close the app.
- The sheet fits a normal laptop window: Status shows in full instead of "App" or "Reje", and Next step no longer runs off the edge.
- Next step is smarter: a job whose closing date has passed says so instead of "Apply by" an old date, and a job at interview says to prepare for the interview instead of waiting for an earlier test.
- For jobs you've already applied to, the side panel's main button is now a quieter "Apply page".
- "Build both with Gemini" is now "Build both with AI", as it uses whichever AI you chose. The key pages in Settings are links you can click.

### Fixed

- A page that crashed, or a bad link, showed a technical error with no way back. It now explains and offers "Try again" and the dashboard.
- Deleting a job from its own page said it couldn't be undone. It goes to the recycle bin for 30 days, with an Undo button.
- A change in the sheet that couldn't be saved now says so in a pop-up you can see from anywhere on the page.
- "Continue applying" no longer points to a job you've deleted.

### Security

- Updated the library that reads PDFs (pypdf 7.2.0), which had a known security problem.

## [1.11.0] - 2026-12-24

### Added

- **When each test or interview was due, and when you did it.** Every stage now keeps both dates. Marking one Done, Passed or Didn't pass fills in today's date by itself (or the interview's own date, if it has passed), and you can change it. The due date stays.
- **A "Tests & interviews" table** in the job's side panel and on its Details & timeline tab: what it was, due, done and result, one line each, with "2 days early" or "1 day late" for tests. **Mark done** does it in one click.
- **"What was it?"** on every stage, for a note like "SHL numerical, 40 min".

### Changed

- The chips in the sheet show the day a stage was done, and the calendar shows a finished stage on that day. The Excel export includes both dates and the note.
- Stages finished before this version have no done date, so it shows "–" until you add one.

### Fixed

- **Find jobs keeps your place.** Clicking Apply on a listing, or opening any other page, used to lose the search. Coming back now shows the same results, page and open listing, scrolled to where it is in the list, until you close the app.
- A job you've just added from Find jobs no longer still offers "Add to tracker".

## [1.10.4] - 2026-11-20

### Fixed

- **Automatic updates install again.** The app's engine runs as two processes, and before an update the app stopped only one of them. The other kept its file in use, so the installer couldn't replace it: the update failed, the old version stayed, and the app didn't reopen. The installer now closes the whole engine before copying files (which also rescues apps still on an older version), and the app stops all of it before updating.
- When an update fails, the message now says why (in the notification and in Settings → Updates) instead of only "try again later".

## [1.10.3] - 2026-11-20

### Security

- **Only documents can be saved to, or opened from, your Downloads folder.** The app saves CVs, letters, exports and backups there and can open them for you. It now refuses any other kind of file (programs, scripts, shortcuts, web pages, Office files with macros), so the feature could never be used to start a program.
- **Other websites can't run job searches with your keys.** A page you visit could make the app search the job boards in the background (it couldn't see the results, but it used up your Reed, Adzuna and Jooble allowance). Searching and job details now only answer CareerPilot itself.
- **Pasted job links can't be redirected to your own network.** The app already refused links to this computer or your home network; it now also checks the address it actually connected to, so a site can't pass the check and then switch its address to a local one.
- The engine no longer accepts requests addressed to "testserver", a name only the tests use.

## [1.10.2] - 2026-11-20

### Fixed

- **Jobs saved from the browser extension appear in the app straight away.** The app now notices anything saved outside its own window (the extension, the background email queue, replies found in your inbox) and refreshes the jobs list, dashboard, calendar and emails within a couple of seconds, with no reload. It only checks while the window is showing.
- This release also brings everything in 1.10.1 below, which was never published: a mistake in the release script stopped it.

## [1.10.1] - 2026-11-19

### Fixed

- **Installing a new version can't wipe your data by accident.** Installing over an older version runs the old uninstaller, whose window has a "Delete the application data" box. If it's ticked, CareerPilot now asks once more before deleting your jobs, CVs, letters and keys, and "No" is the default. Updates never touch your data.
- Releases now ship only the one Windows installer (`setup.exe`). The extra `.msi` installer kept its own record in Windows, so installing both could leave two copies.
- Follow-up dates on the dashboard and dates in the recycle bin are read as UTC like everywhere else, so they can't show the wrong day late in the evening.

### Changed

- Dependency updates: FastAPI, uvicorn, Alembic, React 19.3, Tailwind 4.3, Vitest 5, Prettier 3.10, jsdom 31 and more. sqlmodel stays where it is, because newer versions refuse the dates already saved.

## [1.10.0] - 2026-11-19

### Added

- **Smoother, calmer motion.** The start-up screen eases in (the logo, the name, then a slim progress bar) and fades away as the app settles in behind it. Pages arrive with a short fade, the dashboard's numbers come in one after another, the PDF preview and the stage editor open with a small pop, and buttons respond to a press. Everything stays short so the app never feels slow, and with Windows' "reduce motion" setting on it's simple fades only.
- **Save to CareerPilot browser extension** (Chrome and Edge, in `extension/`): one click on any job page adds the job to your tracker. It reads the ad from the page you're on, so it works on sites you're signed in to like LinkedIn, fills in the company and role from the page's job record, and warns you if the job is already in your tracker. See [extension/README.md](extension/README.md).

### Fixed

- The stage editor in the tracker could close by itself if the table scrolled slightly as it opened. It now only closes when its chip really moves.
- Pop-ups positioned on the window (the stage editor, the PDF preview, the profile's save bar) are drawn outside the page, so a page's animation can't put them in the wrong place.

## [1.9.0] - 2026-11-18

### Added

- **The desktop app updates itself.** When it opens and finds a new version it installs it and restarts, with a backup first if the update changes the database. While it's open it checks again every few hours, but then asks before restarting. Turn it off in **Settings → Updates**.
- **New versions are published by themselves:** merging a version bump into `main` builds the installer and publishes the release once every check has passed. Releases used to be left as drafts, which installed apps couldn't see, so they never found an update.
- **Stricter checks on every change:** CI now checks that the version matches in every file, fails on lint warnings, type-checks separately, raises the coverage gate to 92%, audits dependencies, and ends in one "CI passed" check that has to be green before merging. Dependabot opens monthly update PRs.

### Fixed

- The end-to-end test still expected the old lowercase stage labels, so CI had been failing on `main` since 1.8.1.

## [1.8.1] - 2026-11-17

### Added

- **Stages have an in-between result:** **Done** means you've taken it (an online test, say) and are waiting for the result, next to Upcoming, Passed and Didn't pass. Next step says "Wait for the online test result". Imported trackers that say "Done" now become Done rather than Passed.

## [1.8.0] - 2026-11-14

### Added

- **Auto-fill for employers' application forms:** the Apply page makes an auto-fill button for your browser's bookmarks bar. Click it on an application form and it fills your name, email, phone, location, LinkedIn, GitHub, university and degree. It only fills empty boxes and never submits.
- **Edit your CV beside the finished PDF:** the Tailored CV tab shows a live preview next to the editor that redraws as you type and says when it runs past one page.
- **Ctrl+N adds a job from any page**, and the Add job form can **read a job from its link**: paste the link and the company, role, description, deadline and sponsorship are filled in.
- **Duplicate warning:** adding a job you already have (the same link, or the same company and role) shows the existing one first.

### Fixed

- **The main cover letter is now followed as written.** It was treated as a style example: the opening line and sign-off were replaced, it was cut to 350 words, and anything not in the profile was dropped. It is now treated as your own letter or template: your paragraphs and wording are kept, gaps in [square brackets] are filled from the job ad, one of any listed options is chosen, and notes to yourself are left out.
- Jobs added from Find jobs or from a pasted link now get their sponsorship read from the ad.

## [1.7.0] - 2026-11-14

### Added

- **One-page CVs in the Jake's Resume layout:** the tailored CV is always one page. The AI is told to keep it short, the least relevant points are trimmed from the end if it still runs over, and the text shrinks slightly as a last step. Choose the layout (**your main CV's section order** or **Jake's Resume**) and which of your uploaded CVs it's **based on**.
- **Main cover letter:** paste a letter you're happy with in Profile. New letters follow its structure, length and voice, rewritten for each job.
- **Visa sponsorship:** a Yes / No / Unsure column in the tracker, read from the job ad when it says, and "Unsure" when it doesn't.
- **Clickable totals:** click Applied, Rejected, Assessments done, In progress or Interviews above the tracker to see just those jobs.
- **Add job from anywhere on the page:** an Add job button stays in the corner of the tracker. It opens a short form (Applied by default) that stays open for the next job, with **Add and build my CV** to go straight to the Apply page.
- **Continue applying:** leave the Apply page to check your profile and a link in the sidebar brings you back. Editing the CV or letter from the Apply page now returns to it.
- **A backup before every update:** when a new version changes the database, a full backup is saved first.

### Changed

- **Documents are saved only when you apply, as PDF only.** Clicking **I've applied** saves the CV and cover letter straight into `CVs` and `Cover Letters` (no folder per company, no Word copies, nothing saved for drafts).
- **A calmer look:** a light sidebar, softer colours, lighter shadows and no glow. Dark mode is still there.
- Adding a job by hand sets it to **Applied**.
- Long job descriptions and job panels scroll inside their own box instead of stretching the page.
- Find jobs explains what a job-board key is when none is saved, and says which board failed when one doesn't answer.

### Fixed

- **Bullet points in CV PDFs** read back as text in every PDF reader (the standard PDF bullet came out as a control character in some, which can confuse applicant-tracking systems).

## [1.6.0] - 2026-11-14

### Added

- **ATS check on every CV:** each time a CV is tailored, edited or opened it gets a score out of 100 and a checklist: readable by applicant-tracking systems (the real PDF is read back as text), the job's keywords it covers (and which ones are in your profile but missing from this CV), contact details, standard sections, length, bullet points, measurable results and dates. Rule-based: instant, free, the same every time.
- **Preview mode:** a Preview button on the cover letter and the tailored CV shows exactly what the finished PDF will look like, including edits you haven't saved.
- **Download confirmations:** every download (CV, cover letter, exports, backups) says it worked. In the desktop app the file goes to your Downloads folder, with **Open** and **Show in folder** buttons.
- **Updates in Settings:** see your version, check for updates and install with one click (in addition to the automatic check when the app opens).

## [1.5.0] - 2026-11-13

### Added

- **The calendar fills itself in:** every dated interview stage (online tests, video and phone interviews, assessment centres, finals) and every closing date appears automatically, colour-coded, with ✓ / ✗ once you've recorded the result.
- **"Coming up" reminders:** tests and interviews today or in the next 3 days show in a banner on every page (hide it until tomorrow), plus a Windows notification once a day if you've allowed notifications.
- **A new app icon:** a teal paper plane on deep navy, matching the app, for the window, taskbar, Start menu, installer and browser tab.

### Fixed

- **Jobs looked "gone" right after opening the desktop app:** for the few seconds its engine takes to start, pages showed empty instead of waiting. CareerPilot now shows "Starting…" until your data is ready, and never shows "empty" when it simply couldn't load yet.
- **Gemini stalling or "busy" (503):** the default model is now `gemini-3-flash-preview`, and when Google says a model is busy, too slow or retired, CareerPilot automatically tries `gemini-flash-lite-latest`, then `gemini-3.1-flash-lite`. A wrong key still stops straight away with a clear message.

## [1.4.0] - 2026-11-13

### Added

- **Interview stages:** one **Stages** column in the sheet with small chips (Online test, Video interview, Phone screen, Technical, Assessment centre, Final, or your own), each with a date and upcoming / passed / didn't pass. **+** suggests the next likely stage. Next step, Due this week and the totals follow the stages. Existing pre-assessments became "Online test" stages automatically.
- **Deleting:** tick rows and **Delete selected**; **Delete all** (type DELETE; a full backup is saved first); and a **Recycle bin** that keeps deleted jobs, with their letters, tailored CV and history, for 30 days, so you can restore them.
- **Add a job from just its link:** CareerPilot reads that one page (using the site's standard job data when it has it) and fills in the company, role, salary, location, closing date and the ad. Sites that need a login (like LinkedIn) still need the text pasted.
- **Auto-updates:** the desktop app checks GitHub Releases for a new signed version and installs it with one click.

### Fixed

- Job links didn't open in the desktop app: Tauri's shell plugin caught the click first and wasn't allowed to open it. Links now open in your browser.

### Changed

- The sheet's Pre-assessment and Assessment deadline columns are replaced by Stages; the Excel export has a Stages column.

## [1.3.0] - 2026-11-13

### Added

- **Jooble** as a third job board (free key), next to Reed and Adzuna.
- **Search on other sites:** one click searches Gradcracker, The Trackr, Bright Network, Prospects or TARGETjobs for your keywords (they have no public API, so this opens a web search of the site).
- **Add a job from any site:** paste a job's link and its ad; AI fills in the company, role, salary, location and closing date and summarises it, then the Apply page opens.
- **Shortlist:** star jobs in Find jobs to look at later without adding them to your tracker. It's kept between restarts, with its AI summary.
- **Deadlines and assessments due:** the tracker shows "Closes in 3 days" / "Assessment due tomorrow" chips, and the dashboard has a **Due this week** card.
- **Hide closed:** one tick hides rejected and withdrawn jobs from the tracker (the totals stay complete).
- Settings has boxes for the Reed, Adzuna and Jooble keys.

### Changed

- **A new look:** a deep navy sidebar, an electric-teal accent, a bold typeface (Plus Jakarta Sans, bundled so it works offline), cards with depth, colour-coded statuses (blue applied, green moving, amber waiting on you, coral closed) and a colour-coded totals bar. Light and dark.
- The dashboard's "Sent" tile is now "Applied".

### Fixed

- Settings had no boxes for the Reed and Adzuna keys that Find jobs asked for.
- Two screens loading at the same moment on a brand-new database could crash creating the profile.
- CV reading: kerning gaps inside words ("T ypeScript", "JP A"), ".NET" losing its dot, "Name | tech Coursework" project lines, and "&" section headings such as "LEADERSHIP & ACTIVITIES".

## [1.2.0] - 2026-11-13

### Added

- **Find jobs:** search UK job boards (Reed, with its graduate filter, and Adzuna) through their official free APIs. Each job opens in a side panel with an AI summary: what the job is, salary, location, must-haves, your match score, why you fit and the gaps. **Apply** saves it to your tracker and opens the Apply page.
- **Apply page:** build the tailored CV and cover letter with Gemini in one click, preview the exact PDFs you'll upload, download Word or PDF, save both to your documents folder or make the CV your main CV, then open the employer's page with your details ready to copy (name, email, phone, links, degree, letter) and mark the job as applied.
- **A tracker like your own spreadsheet:** totals at the top (total, applied, rejected, assessments done, in progress, interviews) and the columns Company, Role, Application deadline, Status, Pre-assessment, Assessment deadline and Next step. Edit any cell in place; rejected, pending and done are colour-coded. Click a job for a side panel with its summary and an Apply button. The Excel export uses the same columns.
- **Next step** for every job, worked out from its status and assessment ("Do the assessment by 25 Nov", "Wait for a reply", "Apply by 30/11/2026"…).
- Import now reads **Pre-assessment** (Done/Pending) and **Assessment deadline** columns into real fields.
- `npm run demo` starts a safe demo with a fake AI and a fake job board.

### Changed

- Status names match a job hunter's tracker: "Imported" is now **To apply** and "Sent" is now **Applied**.
- The Applications page is the simple tracker; email sending stays available on each job's Apply tab.

### Fixed

- **CVs made with LaTeX templates** (small-capital headings) were read as `U/n.sc/i.sc/v.sc…`: the PDF reader returned glyph names. They're now turned back into letters, along with ligatures (ﬁ) and kerning gaps ("Y ear").
- The built-in CV reader now splits undated projects, takes skills from project lines when there's no Skills section ("Java, Spring Boot, JPA"), ignores an "Extra-curricular" section, keeps ".Net", and reads education where the university comes before the degree.

## [1.1.0] - 2026-11-13

### Added

- **Tailored CV for every job:** the AI rewrites your summary and bullet points and puts the most relevant skills, experience and projects first, using only what's in your profile (job titles, employers, dates, education and the skill list itself are copied from your profile in code, so nothing can be invented). Edit it, download it as Word or PDF, and it's attached to the application email instead of your uploaded CV.
- **Pick what to highlight** in a cover letter: tick skills, projects or jobs from your profile and the letter is built around them.
- **Saved documents folder:** every tailored CV and cover letter is saved as Word + PDF in `Documents\CareerPilot\CVs\<Company>` and `Documents\CareerPilot\Cover Letters\<Company>` (follows OneDrive). Change the folder, turn auto-save off, or open it in File Explorer from Settings or the job.
- **Keys & passwords in Settings:** paste your Gemini key, Groq key or email App Password in the app. They're saved to the `.env` file only, take effect straight away and are never shown again.
- **Import your own tracker:** the table is found even under a title and a totals block, a **Status** column (Applied, Rejected, Interview, Offer…) and an **Application deadline** column are imported, and any other columns are kept in each job's notes.

### Fixed

- An "Application Deadline" column was guessed as the job link, so every "Rolling" was reported as a bad URL.

## [1.0.0] - 2026-11-12

The first full release.

### Added

- **Import:** Excel and CSV import with automatic column matching, cleaning, duplicate detection, a template, and export back to Excel.
- **Profile:** CV upload (PDF, Word, text) with an offline reader and an optional AI reader; several CV versions.
- **Cover letters:** written by Gemini, Groq or Ollama in three tones, with guardrail flags, a match score, an email subject and message, versions, PDF and Word export, and background bulk writing.
- **App:** dashboard charts, a sortable table, bulk actions, a Kanban board, job editing, notes, a timeline and dark mode.
- **Email:** approve-then-send over SMTP with an App Password, test mode on by default, a review screen, a send queue with random gaps and a daily limit, retry and cancel, and assisted apply for job portals.
- **Tracking:** follow-ups sent in the same thread, IMAP reply detection with a suggested status, interview dates, a calendar, insights by tone and CV, and desktop notifications.
- **Desktop:** an installable Windows app (Tauri) with the backend bundled inside it.
- **Backup and restore:** one `.zip` with all your data and CVs (never your keys); restores happen on restart, and your current data is kept first.
- **Docs:** a [user guide](docs/USER_GUIDE.md).

### Security

- The local server rejects requests from other websites (a required `X-CareerPilot` header) and from non-local host names (DNS rebinding), and sends security headers.
- Dependencies updated to versions without known vulnerabilities (Starlette, FastAPI, python-multipart, React Router, Vite and dev tools).

### Testing

- 174 backend tests (95% coverage; CI fails under 85%), 52 frontend tests, and an end-to-end browser test of import → letter → approve → send against a fake AI and a local test mail server.

[1.8.1]: https://github.com/adss0/CareerPilot/releases/tag/v1.8.1
[1.8.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.8.0
[1.7.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.7.0
[1.6.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.6.0
[1.5.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.5.0
[1.4.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.4.0
[1.3.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.3.0
[1.2.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.2.0
[1.1.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.1.0
[1.0.0]: https://github.com/adss0/CareerPilot/releases/tag/v1.0.0
