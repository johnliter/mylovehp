# Chapter IX release and rollback

Prepared for December 27, 2026, America/Chicago. **Execute publishing steps only after John's final acceptance.** No publishing commands were executed during Mission 003.

GitHub Pages settings were read directly on December 26: legacy branch publishing from `main`, repository root `/`, no custom domain. Production is `https://johnliter.github.io/mylovehp/`. Remote `main` is `835825f3f94be6a0457fd27de1f6d2867eaed248`.

## Review locally

The owner preview is running at:

`http://127.0.0.1:4173/mylovehp/anniversaries/nineyearanniversary/`

Archive preview: `http://127.0.0.1:4173/mylovehp/`

Restart if needed:

```bash
cd /home/johnliter/Projects/mylovehp/tests
PORT=4173 node server.mjs
```

Reproduce release checks using the existing development dependencies:

```bash
cd /home/johnliter/Projects/mylovehp/anniversaries/nineyearanniversary
node ../../tests/unit/art.test.mjs
node ../../tests/unit/dates.test.mjs
node ../../tests/node_modules/@playwright/test/cli.js test --config=verification/playwright.config.mjs
node verification/capture.mjs
```

Screenshots use December 27 at noon in Chicago and reduced motion to capture completed artwork. The separate normal-motion checks verify drawing and growth. Images and PDFs stay in the ignored local `verification/screenshots/` folder; raw browser results stay in ignored `verification/results/`. Copy those artifacts with the release report for long-term storage. `verification/test-summary.json` is the committed compact result record.

## Publish after approval

Run in a shell where an unsuccessful precondition stops execution. The remote-main check intentionally stops if the baseline changes; review those changes before adapting this plan. Tags are local rollback references; they are not pushed by the commands below.

```bash
set -e
cd /home/johnliter/Projects/mylovehp
test -z "$(git status --porcelain)"
git switch feature/anniversary-2026
git fetch origin
test "$(git rev-parse origin/main)" = 835825f3f94be6a0457fd27de1f6d2867eaed248
git diff --stat origin/main...feature/anniversary-2026
git switch main
git pull --ff-only origin main
git tag -a anniversary-2026-before -m "Production before Chapter IX"
git merge --no-ff feature/anniversary-2026 -m "Release Chapter IX — Still Becoming Us"
git tag -a anniversary-2026-release -m "Approved Chapter IX release"
git push origin main
git rev-parse HEAD
gh api repos/johnliter/mylovehp/pages/builds/latest --jq '{status,commit,error}'
```

The push to `main` triggers the configured Pages build. Repeat the read-only build-status command until it reports `built` for the printed merge commit. Then inspect the anniversary URL and archive, open a letter, confirm printing, and check `https://johnliter.github.io/mylovehp/service-worker.js` contains `our-story-v4`.

Review returning-visitor behavior by loading the archive, allowing the worker to activate, then opening Chapter IX. Pages and archive JSON use network-first fetching; static resources refresh in the background. Offline reading is supported after visiting through the archive while online and loading the relevant content. Direct anniversary visits do not themselves register the archive's worker.

## Roll back after approval

This reverts the entire release merge through a new commit and triggers a Pages build. It preserves history and all pages that existed before Chapter IX. Review any later production commits before applying it. The local release tag must still identify the merge created above.

```bash
set -e
cd /home/johnliter/Projects/mylovehp
test -z "$(git status --porcelain)"
git switch main
git pull --ff-only origin main
git show --no-patch --format=fuller anniversary-2026-release
git revert -m 1 anniversary-2026-release
git push origin main
git rev-parse HEAD
gh api repos/johnliter/mylovehp/pages/builds/latest --jq '{status,commit,error}'
```

After the rollback build reports `built`, inspect the archive and seventh-anniversary page. The archive will no longer advertise Chapter IX. The previous service-worker version and cache name are restored as part of the same revert. Keep the release screenshots, approved copy, and local branch for recovery.
