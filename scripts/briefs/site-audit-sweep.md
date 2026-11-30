# Brief: run every site audit and fix what is a real defect

Repo: `C:\Avion_Git\ozgurural.github.io`. Branch: `qoder/site-audit-sweep`.
Read `CLAUDE.md` first, all of it: the house rules there bind this work.

## Setup

Serve the site with the dev config layered on (otherwise pages link the
production CSS and every measurement is of the wrong files):

```
bundle exec jekyll serve --port 4001 --force_polling --config _config.yml,_config.dev4001.yml
```

(Ruby is at `C:\Ruby33-x64\bin`; use PowerShell.) Use port 4001 and pass
`FILM_BASE=http://localhost:4001` to every tool, since another agent may own
4000. Confirm the server is yours: add a throwaway comment to a page and grep
the served HTML for it. Never run `jekyll build` while `serve` runs.

## Run, in this order, and save every output under `dist/reviews/audit-sweep/`

```
npm run check:liquid
npm run audit:site
npm run check:layout
npm run check:scholar
npm run verify:icons
npm run check:links
node scripts/page-shots.js / /publications/ /projects/ /lab/ /talks/ /services/ /projects/avion-assistant/ /enterprise-ai-architecture.html
```

## What to fix and what not to

Fix: broken internal links, missing alt text, heading order, contrast
failures, tap targets under 24px, sideways scroll, clipped text, metadata
gaps, invalid JSON-LD or BibTeX, an icon that does not survive the subset
(then `npm run build:icon-fonts`).

Do not fix, only list in the report:
- anything that changes wording, a claim, a title, a date or a number;
- anything about the films (`assets/js/lab-films/`, `assets/js/cinema/`);
- external links that answer 403 (that is the checker being refused, see
  `CLAUDE.md`); only 404 and 410 count as dead, and for those list a
  replacement URL rather than editing it, unless the new location is the same
  document at an obviously moved address (http to https, a renamed path on the
  same host);
- `enterprise-ai-architecture.html` (another task covers its CSS; screenshot it, but do not edit it).

## Constraints

- No em-dashes in visible text (`grep -rn '—' _pages _posts _publications`
  must stay empty).
- Keep line endings as git stores them; `git diff --ignore-cr-at-eol --stat`
  must equal `git diff --stat`.
- Do not touch `cv/*.pdf` (CI builds them) or anything under `dist/`
  other than the review output.
- One commit per kind of fix, message saying what the audit reported and what
  changed. Push the branch; do not merge.

## Done means

Every audit rerun after the fixes, its before/after counts in the final
commit message, and a `dist/reviews/audit-sweep/REPORT.md` listing what was
left alone and why.

## Status: done on 2026-11-30

Three of Qoder's five commits are on master: width and height on the deck's
inlined images, one h1 on the deck, and a larger tap area on its closing link.
Two were not taken. Removing the `redirect_from` aliases from four posts
cleared a loop that exists only on the local WEBrick server, and would have
made their slash URLs 404 on the live site again (see CLAUDE.md). The report
had been force-added under the ignored `dist/`; it is kept locally in
`dist/reviews/audit-sweep/`.
