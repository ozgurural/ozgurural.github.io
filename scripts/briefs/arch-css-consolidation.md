# Brief: consolidate the strategy page's CSS without changing a pixel

Repo: `C:\Avion_Git\ozgurural.github.io`. Branch: `qoder/arch-css-consolidation`.
Page: `enterprise-ai-architecture.html` (standalone, not built by Jekyll; it is
served as is).

## Why

The page is 379 KB and about 10,900 lines. Roughly 9,000 of them are one
`<style>` block that grew as layers: each redesign appended a new layer that
overrides the previous ones with `!important` (1,190 of them) instead of
editing them. `#arch-nodes-layer .arch-node` alone is defined at least five
times (lines ~184, ~2902, ~4050, ~4688, ~5054), and the last layer, dated
2026-11-28, sits just before `</style>`. Every change now means finding which
of five rules wins. The goal is one coherent stylesheet that renders the page
identically, so the next edit touches one rule.

## The rule that matters most

**No visual change, at any width, in any state.** This is a refactor. If a
screenshot differs, the refactor is wrong, even if the new look seems better.
Do not "fix" anything you notice; list it in the report instead.

## Method

1. **Baseline first, before editing anything.** Serve the repo root statically
   (any static server on a free port, e.g. `npx http-server -p 4077 -c-1 .`)
   and write `scripts/arch-visual-baseline.js` (puppeteer, already a
   devDependency) that captures full-page screenshots at widths 320, 375, 414,
   600, 720, 721, 800, 1024, 1280, 1440, 1920, in these states:
   - initial load, each of the three scenarios (`.arch-scenario-pill`);
   - flow seeked to the middle and to the end (the page exposes a
     deterministic seek; see `scripts/test-architecture-flow.js`, test
     "flow seek is deterministic", for how to reach it);
   - a node's detail drawer open (click a node), on desktop and at 375;
   - `prefers-reduced-motion: reduce`.
   Pause or seek animations to fixed times so captures are deterministic.
   Save to `dist/reviews/arch-css/baseline/`. Run it twice and confirm the two
   runs are pixel-identical; if not, fix the nondeterminism before going on.
2. **Also record computed styles.** For every element in the page, record
   `getComputedStyle` for a fixed list of properties (display, position,
   box size and offsets, margin, padding, font-family/size/weight/style,
   line-height, letter-spacing, text-transform, color, background, border,
   opacity, transform, z-index, grid/flex properties). Screenshots miss hover
   and hidden states; computed styles catch them. Same widths and states.
3. **Consolidate.** For each selector, compute what actually wins today and
   write that once. Delete dead rules (selectors matching nothing in the HTML
   or in the JS template strings that build nodes: search the script for class
   names before deleting). Merge media queries by breakpoint. Remove
   `!important` wherever specificity alone now gives the same result; keep it
   only where inline styles set by JS must be beaten, and comment why.
   Keep the CSS custom properties (`--ds-*`, `--amber-light`, etc.).
4. **Compare after every few hundred lines**, not once at the end. Use
   pixelmatch (add as a devDependency) with threshold 0 against the baseline;
   any differing pixel is a regression. Compare the computed-style dumps too.
5. **Run the page's own tests:** `FILM_BASE=http://localhost:4077 node
   scripts/test-architecture-flow.js` must stay 13/13.

## Constraints

- Change only the `<style>` block. Do not touch the HTML text, the JS, the
  data (`ARCH_LAYOUT`, scenarios), or any claim on the page.
- Keep the file's line endings as git stores them (check with
  `git diff --ignore-cr-at-eol --stat` vs `git diff --stat`; they must match).
- No em-dashes in anything visible (comments are fine).
- Fonts and icons are subsetted (`scripts/vendor-webfonts.js --target=arch`,
  `scripts/vendor-page-icons.js`). If you remove a font-family or icon rule,
  do not re-run those scripts; just report it.
- Commit in steps (one commit per consolidated region), each with the pixel
  diff result in the message. Push the branch; do not merge to master.

## Done means

- Zero differing pixels and identical computed styles in every captured state.
- 13/13 architecture tests.
- A short report in the last commit message: size before and after (raw and
  gzip), `!important` count before and after, and anything that looked like a
  bug but was left alone.
- `scripts/arch-visual-baseline.js` committed, so the next person can rerun it.
