# Mission 004 — Anniversary Production Release

**Completed December 27, 2026, America/Chicago.** John accepted Mission 003 and explicitly authorized this production release. No release-blocking issue was found. No application, content, dependency, or design changes were made during Mission 004.

Production anniversary: <https://johnliter.github.io/mylovehp/anniversaries/nineyearanniversary/>

Production archive: <https://johnliter.github.io/mylovehp/>

## Release identity and upstream verification

| Reference | Commit |
| --- | --- |
| Owner-approved feature baseline | `ff1105d60c8f9b5443bf5e9b0e43997d608388e6` |
| Pre-release production / rollback baseline | `835825f3f94be6a0457fd27de1f6d2867eaed248` |
| Production release merge | `a8711c20ec4311f668e582ccda62d9c21c078f60` |
| Approved and merged Git tree | `8b11face82efac213fcbd268d0695975ed35bdcf` |

The worktree was clean and `feature/anniversary-2026` was exactly the approved commit. `git fetch origin` found no upstream changes: remote and local `main` still identified the expected pre-release baseline. The baseline was an ancestor of the feature branch. The merge completed without conflicts, with the pre-release baseline as first parent and the approved feature commit as second parent. A full diff between the merge and `ff1105d` was empty before pushing.

Local annotated rollback references were created: `anniversary-2026-before` points to the pre-release baseline; `anniversary-2026-release` points to the release merge. These tags remain local. The release merge was pushed successfully to GitHub `main`.

## GitHub Pages publication

Verified Pages configuration: legacy branch publication from `main`, repository root `/`, no custom domain.

GitHub Pages reported `built`, no build error, for the exact release merge at **10:10:29 AM CST** (`2026-12-27T16:10:29Z`). The deployment workflow completed successfully at **10:10:34 AM CST**.

Deployment evidence: [pages build and deployment, run 52135362893](https://github.com/johnliter/mylovehp/actions/runs/52135362893).

This report is recorded in a subsequent documentation-only commit on `main`. That commit adds only this report; the published application files remain identical to the approved release.

## Live production verification

The accepted Playwright suite was run against the real HTTPS production origin, with no local server. **108 browser tests passed; three documented Firefox checks were skipped; zero failures and zero flaky tests.** Duration: 133.6 seconds.

| Browser | Passed | Skipped |
| --- | ---: | ---: |
| Desktop Chromium | 37 | 0 |
| Firefox | 34 | 3 |
| Pixel 7 / mobile Chromium | 37 | 0 |

The suite's localhost-only network watcher was excluded for production. Separate live desktop and mobile checks replaced it; both completed with zero console errors, page errors, failed resources, HTTP errors, or external requests. Live opening and reader screenshots were captured and inspected.

Production checks confirmed:

- All nine approved letter titles and paragraphs match the supplied copy exactly, appear visibly in their readers, and retain reading progress. The final anniversary message, salutation, signature, and date match the approved copy.
- Photographs and artwork load. All four wedding-photo variants, the cover, fonts, HTML, CSS, scripts, JSON data, earlier pages, and their assets were checked directly: **59 public files returned HTTP 200 and matched the approved Git bytes exactly**.
- Normal ring drawing and tree growth finish; all nine stars appear. Reduced motion, four seasonal transitions, and current-chapter navigation work.
- Layout checks pass at 320, 375, 390, 430, 768, 1280, 1440, and 1920 pixels without horizontal scrolling.
- Internal anchors, archive return links, archive ledger links, all letter controls, keyboard skip link, modal focus containment/restoration, arrow navigation, Escape, backdrop dismissal, and wraparound navigation work.
- No-JavaScript reading, unsupported-dialog fallback, and malformed-reading-progress handling work. America/Chicago anniversary arithmetic and date wording pass.
- The print button invokes printing, print styles show only the final anniversary message, and every approved final paragraph remains visible.
- All eight executed WCAG-tagged axe scans report zero violations.
- The archive shows the Chapter IX card with the correct title, date, cover, path, and anniversary filter. Its data and offline fallback integrate correctly.

The three existing Firefox skips cover service-worker lifecycle emulation, offline emulation with service workers, and axe with an aborted enhancement module. Safari/WebKit coverage remains unavailable because this host lacks the required system libraries; Mission 004 does not claim Safari testing. The approved Mission 003 unit results remain seven passed; application source was unchanged.

## Actual returning-visitor service-worker refresh

A browser session was opened on production **before deployment**, and its installed cache was confirmed as `our-story-v2`. The same session remained open through publication. After updating its existing service-worker registration:

1. The old cache was removed and the active cache became `our-story-v4`.
2. Reloading the archive displayed the new Chapter IX card.
3. Opening that card showed the approved first letter, with visible reader content.
4. After loading the anniversary online, switching the context offline and reloading still displayed Chapter IX and its approved letter title.

Separate production regression tests also confirmed network-first HTML/JSON overrides deliberately stale cached responses, v3 cache eviction, navigation-only offline fallback, and refusal to cache HTTP errors. The established model is preserved: the archive registers the worker; a direct anniversary visit alone does not install it.

## Previous experiences

All six previous experiences remain linked in the archive and return HTTP 200:

| Experience | Production path |
| --- | --- |
| 31st birthday | `birthdays/thirtyfirst/index.html` |
| Just Because poem | `poems/poem10012024.html` |
| Seventh anniversary | `anniversaries/sevenyearanniversary/index.html` |
| Valentine's Day | `holidays/valentines/index.html` |
| Mother's Day | `mothersday/index.html` |
| 32nd birthday | `birthdays/thirtysecond/32bday.html` |

All 19 tracked files belonging to those experiences remain unchanged from the pre-release baseline. Their published bytes were included in the live file comparison.

## Evidence and rollback

Detailed local evidence is stored in the Git-ignored `verification/results/mission-004/` directory: production browser JSON/log, asset SHA-256 comparisons, build metadata, before/after returning-visitor results, network-check results, temporary verification scripts/configuration, and desktop/mobile production captures. This report is the committed release record.

If John authorizes rollback, use the recorded merge SHA so rollback does not depend on retaining local tags:

```bash
set -e
cd /home/johnliter/Projects/mylovehp
test -z "$(git status --porcelain)"
git switch main
git pull --ff-only origin main
git revert -m 1 a8711c20ec4311f668e582ccda62d9c21c078f60
git push origin main
gh api repos/johnliter/mylovehp/pages/builds/latest --jq '{status,commit,error}'
```

Review any later production commits before executing rollback. This creates a new revert commit, preserves history and prior experiences, removes the anniversary integration, and restores the previous worker/cache version. Verify the resulting Pages build and archive afterward. No rollback was performed.
