# 15-minute walkthrough

## Preparation

Run smoke before the call and keep its HTML report open. Have the bug report, page object, fixture and Postman collection ready. Use the current execution record; explain any unexecuted work plainly. Do not run the whole live API collection during the walkthrough.

| Time | Demo | Talking points |
| --- | --- | --- |
| 0:00-2:00 | Test plan | The product is a commercial lead funnel. Prioritize valid submission, accurate payload, consent and duplicates. Explain why CRM delivery and broad security/performance need extra access. |
| 2:00-5:00 | Fixture + page object | Context-level write guard; page-level submit stub installed before navigation; real envelope/response shape; scoped user-facing locators and documented fallbacks. |
| 5:00-8:00 | Chromium smoke + report | Show a captured fake lead payload and follow-up form. Explain why remaining on /inquire/ is expected. Show optional SMS stays empty. No automated lead reaches CRM. |
| 8:00-10:00 | BUG-01 live reproduction | Select Phone; focus dropdown; Enter/Space fail; pointer works. Explain why tabindex alone is insufficient. Show missing role/label/expanded state. |
| 10:00-12:00 | Postman baseline + negative example | Show the unusual JSON envelope under a form-urlencoded header. Show data.id assertion and missing-consent case. Separate candidate-observed 200 from unexecuted negative expectations. |
| 12:00-14:00 | Intentional selector failure | Run the opt-in demo below. Show the accessible-name mismatch in error/report. Explain how a real label change is diagnosed and updated centrally. |
| 14:00-15:00 | Limitations / next day | Actual execution counts; local/CI verification; API server contract/cleanup; broader recovery/accessibility work. |

Smoke command:

```bash
npm run test:smoke -- --project=chromium --workers=1
```

Intentional failure command:

```bash
DEMO_FAILURE=1 npm run test:demo-failure
```

The demo deliberately uses `Submit - intentionally broken` as the button's accessible name. It should fail on locator resolution after the real form loads. It is isolated from the real POM and absent from smoke/regression. An OS/browser launch failure is a different issue and is not a successful demo.

## Be ready to explain

- **Why a POM?** One place for field mapping, conditional controls, structural fallbacks and success behavior. Test bodies express intent and assertions.
- **Why the form ID?** The page contains a second form and overlapping generated IDs. Scope once to a stable application identifier, then use role/label/placeholder locators inside it.
- **Why a phone placeholder fallback?** The live input lacks a bound label; the fallback is documented, with the accessibility issue tested separately. Do not pretend getByLabel works where no associated label exists.
- **Why a context guard and a page route?** The broad guard blocks unexpected writes/new tabs; the specific page route responds only to the observed submit endpoint. Page routes take precedence. A changed endpoint fails safely instead of creating live leads.
- **Why block service workers?** They can intercept requests before normal Playwright routing. This is test-context configuration, not an application change.
- **Why decode twice conceptually?** First parse the outer JSON, then decode URLSearchParams in values. Do not parse the whole body as form data. Preserve a literal plus in the phone/email.
- **Why not assert a fixed real lead ID?** It changes on each accepted request. The contract is a positive integer ID; the UI mock uses a clearly synthetic value.
- **Why not wait for networkidle?** Marketing analytics can keep a page busy. Use visible controls and auto-retrying assertions for meaningful readiness.
- **Why only one CI retry?** Capture transient infrastructure failures without repeatedly hiding real bugs. Inspect the first failure/trace and keep workers modest.
- **How is double-click tested?** A promise holds the intercepted response in-flight; a real double-click is dispatched; request count and disabled state are checked; finally releases the response. This proves a browser-side property, not server idempotency.
- **Why expected failures?** Reproduce known defects while keeping unrelated failures visible. They are explicitly identified, and an unexpected pass triggers review instead of silently staying obsolete.
- **What does the XSS check prove?** Only that the tested payload is rejected/inert on the local field/error surface. It does not cover stored CRM rendering or all encodings/contexts.
- **What does API-05 prove?** Only bounded handling and absence of specific leaked errors for that request. An accepted apostrophe/string is not proof of either SQL injection or sanitization.
- **Why no API writes in CI?** Each accepted request is a real CRM lead. A controlled manual run and isolated staging are appropriate until disposable data/cleanup are available.

## Suggested opening

"I treated this as a lead-funnel quality problem. My main priorities were preserving valid inquiries, enforcing consent, avoiding duplicate submissions, and keeping the form usable. I separated observed behavior from assumptions, and I kept automated submissions isolated from the live CRM."

## Suggested finding explanation

"The availability dropdowns are focusable but not keyboard-operable. I verified that the control had focus and the options stayed hidden after keyboard activation, then compared that with a pointer click. The DOM also lacks the expected role and label association. I would prefer native selects here, then retest the keyboard behavior and accessibility state."
