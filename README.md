# Exclusive Resorts inquiry form - QA assessment

I assessed the live membership-inquiry form using a risk-based approach. The submission includes 15 test cases, three reproduced accessibility/validation-feedback findings, Playwright UI checks, a Postman collection based on a captured real request, and a 15-minute walkthrough guide.

**Final results.** I completed the Chromium smoke run with 2 passing tests and the Chromium/WebKit regression with 38 ordinary passes and 6 expected failures reproducing BUG-01/02/03, with no unexpected failures. TypeScript and 10 local contract/preflight checks passed. My direct Newman replay returned 403/HTML in 477 ms and stopped at the baseline because `--bail` was enabled. The remaining API scenarios are unverified. The recorded GitHub Actions run completed with a failure. Full evidence is in [execution results](docs/execution-results.md).

## Deliverables

| Assessment artifact | Location |
| --- | --- |
| Exploratory findings | [Bug report](docs/bug-report.md) and [session notes](docs/exploration-session.md) |
| Scope, risks and 15 cases | [Test plan](docs/test-plan.md) |
| UI automation | [Page object](playwright/pages/InquiryPage.ts), [fixtures](playwright/fixtures/inquiry.fixtures.ts), [tests](playwright/tests/inquiry-form.spec.ts), [configuration](playwright.config.ts) |
| API automation | [Collection](postman/collection.json), [environment](postman/environment.json), [contract/limitations](docs/api-notes.md) |
| Setup, CI and walkthrough | This README, [workflow](.github/workflows/playwright.yml), [walkthrough](docs/walkthrough.md) |

## Setup

Use Node.js 22.18+ (Node 22 is used in CI), npm and Git. From the project root:

```bash
npm ci
npx playwright install chromium webkit
npm run typecheck
npm run test:contracts
```

`npm install` also works for an initial setup; the committed lockfile makes `npm ci` preferable for repeatable runs. On Linux, use `npx playwright install --with-deps chromium webkit` when OS dependencies are missing.

For API execution, install Newman 6.1+:

```bash
npm install --global newman@6.2.1
```

No application credentials are required for the public UI. Do not add browser cookies or a personal environment file to version control.

## Run browser checks

```bash
npm run test:smoke
npm run test:regression
npm run test:negative
npm run test:known-issues
npm run test:headed
npm run report
```

For a first local check:

```bash
npm run test:smoke -- --project=chromium --workers=1 --max-failures=1
```

To use another **approved** origin:

```bash
BASE_URL=https://your-approved-host.example npm run test:smoke
```

The suite has 22 regression executions per browser, including parameterized data and three expected-failure bug reproductions. Both Chromium and WebKit are configured. Smoke runs two checks per browser. The demo test is opt-in and carries no regression/smoke tag.

### Network isolation and what success means

Each test installs interception **before navigation**. A context-level guard blocks non-read requests. A page-level route handles only the observed POST `/submit-form/`, captures its JSON envelope, decodes the URL-encoded `values`, and returns synthetic `{"data":{"id":900000001}}`. It never continues that request to production. Service workers are blocked so they cannot bypass normal route interception. No real second-form submission is automated.

I verified that a successful browser submission stays on `/inquire/` and displays the follow-up form. The success assertion checks that transition. The happy-path test also checks the submitted fields, consent, country code and empty optional SMS/preferences.

This proves client behavior under an observed success contract. It does **not** prove CRM delivery, server validation or server idempotency. Unexpected write endpoints are blocked rather than forwarded; a marketing integration depending on blocked POSTs may need a narrowly scoped, documented stub after investigation.

### Known product failures

BUG-01 (keyboard dropdown), BUG-02 (phone required/error semantics) and BUG-03 (hidden consent error) use `test.fail`. Their expected failures are explicitly annotated; they are not silently skipped or claimed as fixed. The expected-failure marker is set after relevant preconditions. A future unexpected pass fails the run, prompting bug closure and removal of the marker.

The consent enforcement test is separate from its hidden-error test. A visible-message defect must not conceal a real consent enforcement regression.

## Run the Postman collection

Import both JSON files into Postman, or use Newman:

```bash
newman run postman/collection.json -e postman/environment.json
```

The exported environment deliberately contains placeholders and `allow_live_posts=false`. POSTs are blocked/skipped until explicitly configured, and preflight reports the missing opt-in. **A skipped request is not a passed test.** The GET method scenario does not require write opt-in. Performance is blocked on the live domain.

For one controlled core run, copy the environment and edit it locally:

```bash
cp postman/environment.json postman/environment.local.json
```

Set a dedicated `qa_email`, a valid `qa_phone` including country code, and `allow_live_posts=true`. These calls reach the backend and can create CRM leads, including invalid variants if enforcement is broken. Run once rather than repeatedly rerunning the whole collection:

```bash
newman run postman/collection.json -e postman/environment.local.json --folder "Core scenarios" --bail
```

Changing only `base_url` switches the target origin. The provided hostname includes `stage` but is treated as live per the assessment. Do not assume it is an isolated sandbox.

For API-07, obtain a separate isolated endpoint and environment; set `base_url`, `allow_live_posts=true` and `allow_bulk_posts=true`, then:

```bash
newman run postman/collection.json -e postman/environment.local.json --folder "Performance - isolated staging only" --iteration-count 10 --bail
```

All `exclusiveresorts.com` hosts remain blocked for performance. Ten samples give only a directional latency check, not a meaningful production load test. See [API notes](docs/api-notes.md) for observed vs proposed contracts and protection/blocker handling.

## CI

GitHub Actions runs on push, pull request or manual dispatch. It installs the lockfile dependencies and both browser engines, runs TypeScript and local contract checks, then tagged regression. It uses two workers, one retry, a 20-minute job timeout and HTML reporting. Failure screenshots, traces, video and test results are retained as a seven-day artifact. The API collection is intentionally outside CI to avoid live lead creation. The [recorded GitHub Actions run](https://github.com/belenfrancoc/exclusive-resorts-qa-assessment/actions/runs/47017506084) failed at browser/dependency installation. The type-checking, contract-check and regression steps were skipped. The final local regression results are recorded in the execution report.

## Walkthrough and intentional failure

See the [15-minute guide](docs/walkthrough.md). The isolated demo changes the Submit button's accessible-name locator without editing the real page object:

```bash
DEMO_FAILURE=1 npm run test:demo-failure
```

I verified this demo in Chromium. It loaded the form and failed on the deliberately changed locator after the configured three-second assertion timeout. Screenshots, video and a trace were generated. The demo is selected separately with `@demo`.

## Limitations and another day

- My initial exploratory session ran on 1 December 2026 from 10:30 to 11:20 AM, covering personal/contact and employer-information forms. I recorded the findings in [session notes](docs/exploration-session.md).
- OBS-01 records intermittent post-submit delays I estimated above 20 seconds. Request-level timing is needed to establish their source and frequency.
- Direct API coverage is limited by the observed 403/HTML response. Further work requires a documented access/session flow or a disposable staging endpoint, followed by validation-error and consent-enforcement checks.
- The recorded CI run failed during browser/dependency installation. Investigating that installation failure and obtaining a successful hosted run remain follow-up work.
- Further coverage would include server-error recovery, back navigation, additional mobile interactions, screen-reader checks and investigation of the sticky header/hydration warning where user impact can be reproduced.
- Server idempotency, downstream security, CRM delivery and performance sampling require suitable access and isolated test data.

I used AI assistance for implementation and review. The decisions, findings, final results and coverage limitations are documented in this submission.
