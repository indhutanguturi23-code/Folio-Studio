# Folio Studio • Windows quick start

1. Stop the earlier server with Ctrl+C. Extract this archive to a separate folder. Keep the old folder as your backup.
2. Optional migration for the original local version only. Before starting Studio, copy the entire old data folder beside the new package.json. Keep both apps stopped while copying. Skip this step for a fresh demo. Never commit data to Git.
3. Use Node 24. Double-click Start-Folio.cmd or use npm.cmd ci followed by npm.cmd start. Wait for Ready, then visit http://localhost:3000.
4. Select a role to fill the demo email. Enter the first-run password. If you copied your database, use your original password. If lost, stop the server in the new folder, run npm.cmd run reset-demo, save the NEW local demo password and run npm.cmd start again. Reset affects all five seeded accounts only and is disabled for hosted PostgreSQL and production.
5. New student registration creates a student with zero courses. Join any public short course in Catalogue. For a private course, sign out, log in as admin, choose Courses, expand a course, tick the new student and save. Sign back in as that student. Use fictional details and a unique test password.

## What to try

- Student → Materials → Mark as read. Return to Overview to see progress. Toggle dark mode in the header.
- Student → Assessments → Practice. Choose an answer, flag a question and navigate by number. Review the unanswered count before confirming. Answers persist on the server. Flags and the current question are temporary and reset on leaving the quiz.
- Instructor → Assessments → Close and release. Refresh as student to see the updated pass rate. Under Reports, filter and sort, then export the visible results as CSV.
- features.jsx contains the new login, analytics, assessment and reporting components. Registration is open and does not verify email. This version is for demonstration. Add registration controls and rate limits before using it with real users.

# Folio | Student learning and performance analytics

DIGIT IT internship development project. Read SUBMISSION.md before using this work. The assignment requires individual implementation and disclosure. Review, adapt, implement your own changes and verify the work independently.

## Run locally

Use Node.js 24 with npm. Extract the ZIP and open a terminal in the folder containing package.json. Internet access is needed for dependency installation.

    npm ci
    npm start

Visit http://localhost:3000 and save the random demo password shown in the terminal on the **first startup only**. All seeded accounts use it. Alternatively set DEMO_PASSWORD in the process environment before the first start. Changing the environment variable later will not reset an existing database.

| Role | Email |
| --- | --- |
| Admin | admin@demo.test |
| Instructor | instructor@demo.test |
| Student | student@demo.test |
| Other fictional students | meera@demo.test, ravi@demo.test |

Stop with Ctrl+C. The default PostgreSQL engine is PGlite, which persists in ./data. Use one process per directory. To start with a new dataset without deleting old records, set DATA_DIR to a new folder. Run npm test for a separate in-memory API integration test. No key or external AI service is necessary.

## Walkthrough

1. As student, open Database foundations. The baseline shows SQL at 0% and Keys at 100%. Check the suggested reading and Reports. Search for SQL. Switch to Web development. Computer networks is restricted to Meera.
2. As admin, create or disable a student. Open Courses and change an enrolment or assign an instructor. Save. Changes apply upon the next server request.
3. As instructor, select Database foundations. Add notes in Materials as plain text or upload a .txt or .md file. Use a short English reading with several factual sentences. The seeded SQL reading works immediately.
4. Open Assessments and create a draft with a title, 1–180 minutes and pass percentage. Select SQL and difficulty. Generate questions. Review each stem, options, topic and correct option. Save and approve each change before publishing. Discard unsuitable items. Use Write a question for original questions. Publishing freezes the saved versions.
5. In a separate browser profile, sign in as student and start the new test. Answer and reload the page. Reopen the course and Assessments to resume. Submit once. Return to the instructor profile, refresh, then close and release. This ends all open attempts for that assessment. Refresh the student view to see answers, scores, recommendations and printable reports.

## Design

- app.jsx uses React. esbuild compiles the browser bundle in memory on startup. Node serves the client and a same-origin JSON POST endpoint at /api. The action field selects the operation. server.mjs checks session, role and course membership before mutating records and builds a filtered response. Passwords use salted scrypt. Session IDs are opaque HTTP-only cookies with a 24-hour server expiry.
- PostgreSQL table classroom stores one JSONB document for this small demonstration. It nests users, courses, student enrolment IDs, materials, tests, questions and attempts. seed.mjs populates an empty database. Transactions lock the row before checking and writing an attempt. A repeated submission sees the committed status and fails.
- Each attempt records a server deadline and saved choices. Expiry is enforced on the next request, including the countdown refresh. Unanswered items earn zero. The server computes percent correct from saved answers and applies the inclusive pass mark. Dashboards average attempt percentages. Topic totals pool correct answers over all graded questions in the course. Students see released results only. A topic below 50% triggers a review suggestion and matching reading when available.
- model.mjs fits a local latent semantic analysis model to the reading. TF-IDF weights rank terms and topic-relevant sentences. Truncated singular value decomposition creates term vectors. Hard mode prefers distractors close in vector similarity and word length. Easy reverses this order. Medium uses source order. A template masks a salient word and inserts the answer at a random position. This is extractive NLP, not a hosted generative language model. It handles up to 15,000 characters and considers the first 60 qualifying sentences. Short or repetitive notes may produce poor distractors or no questions. Approval is mandatory.

## Hosting and GitHub

Create a private GitHub repository during development. Keep secrets, data files and logs out of Git. Check git status before committing.

    git init
    git add .
    git commit -m "Add Folio learning platform"
    git branch -M main
    git remote add origin YOUR_PRIVATE_REPOSITORY_URL
    git push -u origin main

Use a Node 24 web service with npm ci as build command and npm start as start command, or deploy the included Dockerfile. Configure a persistent PostgreSQL database with a dedicated empty schema and permission to create tables. Set DATABASE_URL to its provider-issued connection string, DEMO_PASSWORD to a fresh demo-only password and NODE_ENV to production in the hosting secret settings. Use HTTPS for secure cookies. PORT defaults to 3000. Run one app instance. Confirm that the database retains data after restart. Verify all links from a private browser window, then make the repository public at submission. Share demo credentials privately with evaluators. Never share database or hosting credentials.

## Limitations

This is a small classroom demo. The single locked JSONB row limits throughput. Sessions are in memory and reset on restart. Changes by another user require a refresh. Uploaded readings are text only. Topic matching uses exact labels. There is one attempt per assessment. Reports support browser printing and PDF export. Demo users share an initial password. Use only fictional data. Add rate limiting, password recovery, independent account credentials, backups and a normalized schema before institutional use. Hosted PostgreSQL and deployment require separate verification.

## Studio • course catalogue and tutor

Student → Catalogue → select a track and level → Enrol & study → AI Tutor. Try “What is risk?” in Risk-based test strategy. Each of the 36 public micro-courses has a short concept explanation, example and exercise. Three levels per track are suggested in order. There are no prerequisite gates. The original three courses and new admin-created courses remain private. Only catalogue entries permit self-enrolment. Removing a student from a public course does not prevent rejoining. Keep private content in private courses.

The installer in catalogue.mjs adds missing course IDs on first successful application request and assigns them to the seeded instructor. Existing records are retained. To add subjects, append rows without reordering the existing entries.

The tutor in tutor.jsx performs English TF-IDF cosine retrieval over the selected course's readings in your browser. It returns relevant source excerpts, not newly written answers. Use specific topic words. It may miss synonyms or return irrelevant passages. Key points show opening sentences. The study plan uses weak topics or unread readings. Chat, practice answers and self-check scores are temporary. Practice uses model.mjs and has no effect on official grades. Instructors must approve generated questions for formal assessments. No API key required. This is an open-study demo, not a locked exam browser.
