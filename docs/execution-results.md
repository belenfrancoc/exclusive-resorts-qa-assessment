# Final execution results

I completed manual exploration on 1 December 2026 and local verification on 2 December 2026. The table records the final outcome for each area.

| Check | Final result | Evidence and scope |
| --- | --- | --- |
| Manual exploration | Completed, 50 minutes | 1 December, 10:30-11:20 AM. Personal/contact and employer-information forms. Timezone was not recorded. |
| Browser submission baseline | HTTP 200 with JSON data.id | I captured the request in DevTools and verified that the follow-up form appeared on the same /inquire/ URL. |
| TypeScript | Passed | npm run typecheck completed successfully. |
| Local contract/preflight checks | 10 passed | Parser, Postman script syntax, payload generation and preflight guards. |
| Chromium smoke | 2 passed | Completed in 9.1 seconds. |
| Chromium and WebKit regression | 38 ordinary passes, 6 expected failures, 0 unexpected failures | 44 executions completed in approximately 2 minutes. The six expected failures reproduce three known defects in both browsers. |
| Direct Newman replay | Baseline blocked by 403/HTML | Newman 6.2.1 sent one POST, received a response in 477 ms, and failed the expected 200/JSON/data.id assertions. --bail stopped the remaining scenarios. |
| API negatives and GET method scenario | Unverified | Execution stopped at the baseline. |
| API performance | Unexecuted | The collection requires an isolated endpoint for ten-request sampling. |
| Intentional selector failure demo | Verified | Chromium loaded the form and failed on Submit - intentionally broken after the three-second assertion timeout. Test duration was 7.1 seconds. |
| GitHub Actions | Completed with failure | Hosted run for commit 5320bdc failed at npx playwright install --with-deps chromium webkit. TypeScript, contract checks and regression were skipped. The final local regression passed. |

Playwright reported “44 passed” because the six known-issue tests failed as declared by test.fail(). BUG-01, BUG-02 and BUG-03 remain open product findings. The deliberate demo failure is a separate execution.

[GitHub Actions execution](https://github.com/belenfrancoc/exclusive-resorts-qa-assessment/actions/runs/47017506084)

## Coverage limits

The UI regression uses the live frontend with intercepted submission responses. Its assertions verify client behavior and outgoing payloads. Backend validation, CRM persistence and server idempotency require direct integration evidence.

The successful browser baseline and the Newman 403 are different request contexts. The exact cause of the access difference remains unconfirmed. I retained the expected success assertions and recorded the blocker.

OBS-01 describes occasional post-submit delays estimated above 20 seconds during manual exploration. No request-timing capture was retained, so attribution, frequency and performance percentiles remain unmeasured.
