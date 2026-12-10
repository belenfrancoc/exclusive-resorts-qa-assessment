# 15-minute walkthrough

## Demonstration scope

I present the risk-based test plan, the network-isolated UI flow, a confirmed accessibility finding and the API evidence. The demonstration uses the UI smoke suite and the separate intentional selector-failure test. The API discussion uses the recorded browser baseline and Newman response. The agenda takes approximately 15 minutes.

| Time | Demo | Talking points |
| --- | --- | --- |
| 0:00-2:00 | Test plan | The product is a commercial lead funnel. I explain the priority given to valid submission, payload accuracy, consent and duplicates, together with the access required for CRM and broader security/performance checks. |
| 2:00-5:00 | Fixture + page object | Context-level write guard; page-level submit stub installed before navigation; real envelope/response shape; scoped user-facing locators and documented fallbacks. |
| 5:00-8:00 | Chromium smoke + report | I demonstrate the captured synthetic lead payload, the follow-up form on /inquire/, and the empty optional SMS value. The submission response is intercepted. |
| 8:00-10:00 | BUG-01 live reproduction | I demonstrate keyboard activation and pointer behavior and connect the result to the missing role, label association and expanded state. |
| 10:00-12:00 | Postman baseline + negative example | I explain the JSON envelope under a form-urlencoded header, the data.id assertion and the proposed missing-consent case. I present the browser 200 and Newman 403/HTML results, with the remaining API scenarios unverified. |
| 12:00-14:00 | Intentional selector failure | I demonstrate the verified selector failure and explain the accessible-name mismatch using the error and report. |
| 14:00-15:00 | Limitations / next day | Actual execution counts; local/CI verification; API server contract/cleanup; broader recovery/accessibility work. |

Smoke command:

```bash
npm run test:smoke -- --project=chromium --workers=1
```

Intentional failure command:

```bash
DEMO_FAILURE=1 npm run test:demo-failure
```

I verified the demo in Chromium. After the form loaded, the assertion failed on the deliberately nonexistent `Submit - intentionally broken` accessible name after three seconds. The test is isolated from the Page Object and selected with `@demo`.

## Design decisions

- **Why a POM?** One place for field mapping, conditional controls, structural fallbacks and success behavior. Test bodies express intent and assertions.
- **Why the form ID?** The page contains a second form and overlapping generated IDs. I scoped locators to a stable form identifier and used role/label/placeholder locators within it.
- **Why a phone placeholder fallback?** The live input lacks a bound label; the fallback is documented, with the accessibility issue tested separately. The locator reflects the available DOM semantics.
- **Why a context guard and a page route?** The broad guard blocks unexpected writes/new tabs; the specific page route responds only to the observed submit endpoint. Page routes take precedence. A changed endpoint fails safely instead of creating live leads.
- **Why block service workers?** They can intercept requests before normal Playwright routing. This is test-context configuration, not an application change.
- **Why decode twice conceptually?** I parse the outer JSON and decode the values string with URLSearchParams, preserving literal plus signs in phone/email values.
- **Why not assert a fixed real lead ID?** It changes on each accepted request. The contract is a positive integer ID; the UI mock uses a clearly synthetic value.
- **Why not wait for networkidle?** Marketing analytics can keep a page busy. I used visible controls and auto-retrying assertions for readiness.
- **Why only one CI retry?** I configured one CI retry for transient failures and two workers to keep concurrency modest. Failure traces support investigation.
- **How is double-click tested?** A promise holds the intercepted response in-flight; a real double-click is dispatched; request count and disabled state are checked; finally releases the response. This proves a browser-side property, not server idempotency.
- **Why expected failures?** I marked the three confirmed defect reproductions as expected failures. They are explicitly identified, and an unexpected pass triggers review instead of silently staying obsolete.
- **What does the XSS check prove?** Only that the tested payload is rejected/inert on the local field/error surface. It does not cover stored CRM rendering or all encodings/contexts.
- **What does API-05 prove?** Only bounded handling and absence of specific leaked errors for that request. An accepted apostrophe/string is not proof of either SQL injection or sanitization.
- **Why no API writes in CI?** Each accepted request is a real CRM lead. A controlled manual run and isolated staging are appropriate until disposable data/cleanup are available.

## Project summary

"I treated this as a lead-funnel quality problem. My main priorities were preserving valid inquiries, enforcing consent, avoiding duplicate submissions, and keeping the form usable. I separated observed behavior from assumptions, and I kept automated submissions isolated from the live CRM."

## Keyboard accessibility finding

"The availability dropdowns are focusable but not keyboard-operable. I verified that the control had focus and the options stayed hidden after keyboard activation, then compared that with a pointer click. The DOM also lacks the expected role and label association. I would prefer native selects here, then retest the keyboard behavior and accessibility state."
