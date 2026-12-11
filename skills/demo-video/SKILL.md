---
name: demo-video
description: Record a demo video of a web app flow, with a native cursor, click markers and user-paced typing. Use when the user asks for a demo, flow or before/after video, or to validate a flow end to end.
---

Demo videos run on the Playwright pinned in the repo holding this skill (`$DEMOS`: `realpath <this skill's folder>/../..`), never on the project's own Playwright, so any project works whatever Playwright version it uses. The recorder is `$DEMOS/demo.ts` (the `user` fixture) and `$DEMOS/playwright.config.ts` (env vars documented at its top); read them rather than restating them.

On a fresh clone, run `pnpm -C $DEMOS install` and `pnpm -C $DEMOS exec playwright install chromium` once.

## Record a flow

1. **Serve the app** the way the project serves it for its own e2e tests: its Playwright config's `webServer` and `baseURL`, its README and agent docs. Run its prerequisites first (an e2e build, a backend stack), then map the serve step onto `DEMO_SERVER_COMMAND`, `DEMO_SERVER_DIR` and `DEMO_BASE_URL`. When the app already runs, set `DEMO_BASE_URL` alone. When the backend answers errors on the flow's endpoints, tell the user rather than resetting their data.
2. **Write throwaway files** in `<scratch>/demo-specs/<topic>/`, where `<scratch>` is the project's scratch folder per its rules (else the session scratchpad):
   - `fixtures.ts`, when the flow needs seeding, cookies, mocks or test credentials: import `test as base` and `expect` from `$DEMOS/demo` by absolute path, and extend `test` with only the fixtures the flow needs, copied from the project's e2e fixtures. Specs import `test` and `expect` from `./fixtures` (or from `$DEMOS/demo` when there is no fixtures file), since the project's fixtures and `@playwright/test` would load the project's own Playwright.
   - `<scenario>.spec.ts`, at the pace of a power user, every interaction through the `user` fixture, one call per gesture: `user.open(path, ready)` to start the flow, where `ready` is the locator of the first element the flow needs (the video starts once it is visible and the page has settled), `user.click`, `user.type` for what a person would type, `user.paste` for values nobody types (a generated email). Extra calls on the same element (a `hover` before a click) draw extra click markers. Seeding stays direct.
   - Typed inputs short: first name `Ann`, emails `a<4 random digits>@example.com`, the shortest valid answer for each question.
   - Selectors and seeding from the project's own spec for the same flow, when one exists.
   - End on an assertion on visible content that proves the outcome (a heading, a text), then `await page.waitForTimeout(1500)` so the final state stays on screen.
   - Test data: generated values and placeholder names (`test-user`), never real people or customer data.
3. **Run it**, one folder per run:
   `DEMO_SPECS=<spec folder> DEMO_OUT=<scratch>/demo-results/<run> <server vars from step 1> pnpm -C $DEMOS exec playwright test`
4. **Collect**: copy each `<run>/<test folder>/video.webm` to `<scratch>/videos/<prefix-><scenario>.webm`.
5. **Watch every video** before reporting, with Playwright's bundled ffmpeg (`$ff` = `"$(ls -d ~/Library/Caches/ms-playwright/ffmpeg-*/ffmpeg-mac ~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux 2>/dev/null | sort -V | tail -1)"`; it has no `fps` or `tile` filter):
   - a frame every 3 s: `$ff -i <webm> -r 0.33 -vf scale=640:-1 <scratchpad>/<name>/%02d.png`
   - the final frame: `$ff -sseof -0.5 -i <webm> -frames:v 1 -vf scale=640:-1 <scratchpad>/<name>/last.png`

   Read them all. Done when each video shows the cursor travelling to each target, text appearing key by key, no text overlay, and the final frame shows the outcome the video claims. A passing spec is not enough: a URL assertion passes over an error page.

Report the webm paths in full, one caption line per video for the PR body.

## Before/after pair

When the change needs proof that it fixes something, record the same spec twice:

- _Before_: `DEMO_SERVER_DIR` points at a build of the base branch in a separate worktree (where the project's rules put worktrees), `DEMO_EXPECT_TIMEOUT=5000` so the failing assertion ends the video quickly, `DEMO_OUT=.../before`, collected with prefix `before-`.
- _After_: the branch build, `DEMO_OUT=.../after`, prefix `after-`.

Both builds usually serve on the same port, so run the two one after the other.

## Upgrading Playwright

Set the exact new version in `$DEMOS/package.json` (at least 7 days old), then run `pnpm -C $DEMOS install` and `pnpm -C $DEMOS exec playwright install chromium`. Recheck the `screencast.start` and `showActions` options in `node_modules/.pnpm/playwright-core@<version>/node_modules/playwright-core/types/types.d.ts` against the `user` fixture in `demo.ts`, rerun a recording and watch it, then commit.
