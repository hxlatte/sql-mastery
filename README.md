# SQL Mastery – From Zero to Interview Ready

A SQL learning and interview-preparation site that runs entirely in your browser. Queries execute against a real SQLite database (WebAssembly). No server, account, API key or payment.

**Live site:** https://hxlatte.github.io/sql-mastery/

## Features

- **Roadmap** of 35 topics in five levels, each with an explanation, syntax, runnable examples, sample tables, common mistakes, interview tips and practice questions.
- **Question bank** of 282 problem-solving questions (84 Easy, 137 Medium, 61 Hard) with filters, hints and solutions that stay hidden until you ask.
- **Real grading:** each submission runs on the sample data and on two modified copies of it, and compares result sets (or the resulting database state), not query text.
- **SQL playground** with syntax highlighting, autocomplete, multiple statements, schema browser and database reset. Runaway queries are stopped after 8 seconds.
- **Mock tests** (15, 30 and 60 minutes): random questions, countdown, auto-submit, score and topic-wise report.
- **Daily challenge** with streaks, and a **dashboard** with charts and weak topics.
- **Company-style practice sets** for ten employers.
- Light and dark themes, mobile layout, and progress backup/restore.

### About the company sets

They are practice questions written for this project and grouped by topics commonly expected in such assessments. They are **not** actual or verified previous-year questions, and the project is not affiliated with any company.

## Screenshots

| Solving a question | Dashboard (after one submission) |
|---|---|
| ![Question page](docs/question.png) | ![Dashboard](docs/dashboard.png) |
| **Playground** | **Roadmap** |
| ![Playground](docs/playground.png) | ![Roadmap](docs/roadmap.png) |

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # development server
npm run verify     # run every reference solution and lesson example
npm run build      # type-check and build into dist/
npm run preview    # serve the build
```

## Technology

React, TypeScript, Vite, Tailwind CSS, CodeMirror 6, sql.js (SQLite WASM in a Web Worker), Recharts, React Router.

## Adding questions

Add an entry in `src/data/questions/`, then run `npm run verify`. It rejects solutions that fail, return nothing, depend on unspecified row order, or can be passed by doing nothing. Question ids are positional within a topic, so **append new questions at the end of a topic** to keep saved progress matched.

## Limitations

- The engine is SQLite. It has no stored procedures or SQL-defined functions; those lessons show MySQL syntax and the exercises practise the equivalent logic. Date functions differ between databases.
- Progress lives in this browser's local storage. Use the dashboard's backup button to move it.
- Reference solutions ship with the site, so a determined reader can find them in the source. It is a self-study tool, not a proctored exam.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which verifies the questions, builds, and publishes to GitHub Pages (free for public repositories).
