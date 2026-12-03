# Execution record

Date: 2 December 2026. This file distinguishes checks actually run from proposed tests and candidate-supplied evidence. Do not interpret test discovery as successful execution.

| Check | Result | Evidence / limitation |
| --- | --- | --- |
| Live exploratory UI/DOM pass | Performed, shorter than requested timebox | Connected Chromium; desktop and 375px; three reproduced findings. See bug report and session notes. |
| Real successful baseline | Candidate-supplied evidence | DevTools cURL: POST /submit-form/, 200, JSON data.id; candidate reported additional form on same URL. No assistant replay. |
| npm clean installation | Passed | Lockfile-based offline npm ci installed the cached dependencies. |
| TypeScript | Passed | npm run typecheck, exit 0. |
| Local encoding/preflight checks | Passed | npm run test:contracts: 10 passed, 0 failed. Checks parser behavior and Postman script syntax/generation/guards; does not run Newman or a browser. |
| Playwright discovery | Passed | npx playwright test --list: 46 test/project combinations, including two opt-in demo combinations. 44 tagged regression combinations. |
| Chromium smoke attempt | Infrastructure failure before assertions | Browser launch failed: macOS MachPortRendezvous bootstrap_check_in Permission denied (1100). First case failed at setup; remaining cases stopped by max-failures. |
| WebKit smoke attempt | Infrastructure failure before assertions | Browser process aborted at launch (Abort trap 6). First case failed at setup; remaining case stopped. |
| Full UI regression | Passed in candidate Terminal | 44 executions in approximately 2 minutes: 38 ordinary passes + 6 expected failures, no unexpected failures. Chromium and WebKit. |
| Direct API replay / negatives | Baseline replay blocked; negatives not executed | Candidate Newman 6.2.1 sent one POST: 403/HTML, 477 ms. Expected 200/JSON assertions failed; --bail stopped remaining scenarios. Browser baseline separately returned 200/JSON. |
| API performance | Not executed | Requires an isolated endpoint; intentionally blocked on the supplied live host. |
| GitHub workflow | Committed, not remotely exercised | No GitHub repository/pipeline execution was created from this workspace. |

## Exploratory session record

The candidate reports a manual session on 1 December 2026 from 10:30 to 11:20 AM (50 minutes; timezone unspecified), before assisted implementation. It covered combinations in the initial personal/contact form and the following employer-information form. This meets the requested duration based on the candidate's report; there is no retained timestamped session recording. An additional assisted interactive pass was approximately 20 minutes.

The candidate observed occasional post-submit delays estimated above 20 seconds. This is tracked as OBS-01, pending request-level measurement and attribution. It is separate from the later Newman 403 response measured at 477 ms, which is not a comparable successful submission.

## Local verification handoff

Run from the project root:

```bash
npm run test:smoke -- --project=chromium --workers=1 --max-failures=1
npm run test:regression
```

Record the command, browser, counts and any failures below. Diagnose product failures separately from locator/environment problems; do not change assertions just to hide a valid defect.

| Candidate follow-up | Status |
| --- | --- |
| Chromium smoke | 2 passed in 9.1s |
| Chromium + WebKit regression | 38 ordinary passes + 6 expected failures; no unexpected failures; approximately 2 minutes |
| Limited direct API scenarios | One baseline POST: 403/HTML in 477 ms; remaining cases not run because --bail stopped execution |
| Candidate manual exploration | Reported 1 December 2026, 10:30-11:20 AM; 50 minutes; personal/contact and employer-information forms |

## Candidate-run verification update

The candidate supplied the final complete regression output after locator and readiness corrections. Both browser projects completed. Playwright displays the six known-issue reproductions with failure symbols but counts their declared expected outcomes as passing. This is not evidence that the three product defects were fixed. The suite now waits for form initialization before entering data, operates styled radios/consent with the keyboard, checks native invalid-email rejection without requiring an extra summary, and identifies the loading submit button by its observed Sending... name. API/CI and exploratory-timebox limitations remain unchanged.

## Intentional failure demo verified

Candidate ran DEMO_FAILURE=1 npm run test:demo-failure in Chromium. The form loaded and the test failed on the deliberately nonexistent accessible button name Submit - intentionally broken after the configured 3-second assertion timeout (7.1-second test duration). Screenshot, video and trace were generated locally. This is the intended demonstration, not a regression or launch failure. Normal regression excludes @demo.
