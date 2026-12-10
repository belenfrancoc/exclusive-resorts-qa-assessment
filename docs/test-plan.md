# Inquiry form test plan

## Objective and scope

Protect the commercial lead funnel: legitimate inquiries should reach the next step once, malformed input should be blocked with useful feedback, and consent should be required. Cover the live first-step inquiry UI, the observed submit wire format and success transition, selected keyboard/accessibility behavior, and a 375px viewport. Automated browser submissions are intercepted; direct API writes are a separate, deliberate activity.

The production-like hostname contains `stage`, but the brief explicitly treats it as a live CRM-connected system. Do not infer that its data is disposable.

Out of scope: sending the follow-up membership form, inspecting CRM records, exhaustive international numbering/postal rules, full penetration testing, downstream stored XSS, a full screen-reader/conformance audit, all device/OS combinations, and load testing against the live service. These require additional access, business rules or an isolated environment. A mocked UI success does not prove delivery to CRM.

## Risk and prioritization

| Risk | Business consequence | Priority and approach |
| --- | --- | --- |
| Valid lead blocked or payload corrupted | Lost sales opportunity | P0 happy path plus explicit assertions on decoded name, contact data, consent and optional values. Preserve the actual double encoding. |
| Consent unenforced | A lead enters the funnel without required permission | P0 UI rejection; independently propose a direct missing-consent API test. Distinguish enforcement from error visibility. |
| Duplicate submission | Duplicate CRM records and repeated follow-up | P1 hold the mocked response and perform a real double-click; inspect request count and in-flight state. |
| Weak validation/client-only enforcement | Unusable or manipulated lead data | P1 field validation, boundaries, international examples and direct API negatives. |
| Input interpreted as code | Potential browser or backend compromise | P0 bounded local XSS probe; bounded API SQL probe with no error disclosure. Neither alone establishes comprehensive security. |
| Accessibility or mobile friction | Some prospective members cannot complete the funnel | P1 keyboard order, custom dropdown operation, labels, required/error state and narrow-screen controls. |

P0 = core funnel/compliance/security gate. P1 = significant data quality or usability risk. P2 = lower-risk compatibility coverage. These are test priorities; bug severities describe demonstrated impact separately.

## Test cases

All tests start from a fresh browser context. Use recognizable QA data. "Mocked POST" means the browser request is captured locally and receives a synthetic response with the observed `{data:{id:<integer>}}` shape; it never reaches the production submit handler.

| ID | Scenario / category | Priority | Data and steps | Expected result | Automation |
| --- | --- | --- | --- | --- | --- |
| TC-01 | Initial form load / smoke | P0 | Open /inquire/; inspect name, email, postal, phone, radios, consent, SMS and Submit. | Core controls visible; consent/SMS unchecked by default; no lead POST. | UI, smoke |
| TC-02 | Valid inquiry / smoke | P0 | Fill First/Last, a valid email, 10001, +12025550123; choose Email; check consent; leave optional fields empty; submit with mock installed. | Exactly one SHORT_FORM POST; decoded payload matches inputs; the follow-up form becomes visible on /inquire/. | UI, smoke; payload assertions |
| TC-03 | Required fields / negative | P0 | Touch and clear First Name to enable the interactive form; submit with all fields empty. Repeat omitting each required field independently during manual exploration. | Missing First/Last, Email, Postal, Phone, method and consent block progress; actionable errors identify the missing data; no lead POST. | UI covers combined empty case; individual omissions are a manual extension |
| TC-04 | Email syntax / negative | P1 | With other fields valid, try foo@ and foo.com; blur and submit. | Invalid email error; no POST. A deliverability policy is distinct from basic syntax. | UI, parameterized |
| TC-05 | Phone typing/paste / negative | P1 | Paste alphabetic-only and mixed numeric/alphabetic strings; blur. | Alphabetic-only input cannot become a valid phone; letters are rejected/filtered; invalid/empty value blocks submit. | UI covers replacement with abcd; clipboard paste/mixed input also explored manually |
| TC-06 | Consent / compliance | P0 | Fill an otherwise valid lead; leave only consent unchecked; submit. | No POST or next-step transition; visible, associated consent error. | UI enforcement test + BUG-03 expected-failure reproduction; API-04 independently proposes server check |
| TC-07 | XSS / security | P0 | Enter `<img src=x onerror=alert("QA-XSS")>` in First Name; blur; monitor dialog and local rendering. | Payload rejected or treated as inert text; no executable node/dialog. Do not send to downstream CRM. | UI, local field/error surface only |
| TC-08 | International phone / boundary | P1 | Use +59170000000, valid other fields and mocked submit. | Accepted country prefix; normalized captured Phone remains +59170000000. | UI, captured payload |
| TC-09 | Postal formats / validation | P1 | Try 10001, 10001-1234, SW1A 1AA and K1A 0B1; compare with !!! and blank. | Documented US/international examples accepted; blank and punctuation-only values rejected. | UI, parameterized; blank also TC-03 |
| TC-10 | Contact method and dropdowns / UI | P1 | Choose Phone, Text and Email in turn; verify only one checked; return to Phone; open both dropdowns. | Radios mutually exclusive; Phone exposes Morning/Afternoon/Evening/I'm Flexible and Monday-Friday/Saturday-Sunday/I'm Flexible. Optional selections may remain blank. | UI |
| TC-11 | Keyboard and labels / accessibility | P1 | Tab through inputs; operate radios/dropdowns without pointer; inspect bound labels and required/error information. | Logical focus order and full keyboard operation; programmatic names and validation feedback. | UI tab order + BUG-01/02 expected-failure reproductions; manual DOM review |
| TC-12 | Optional SMS / functional | P1 | Leave SMS unchecked while all required fields are valid; submit with mock. | Request proceeds; smsOptIn remains empty/false and does not silently become opted-in. | UI, combined with TC-02 |
| TC-13 | 375px mobile / responsive | P1 | Load at 375 x 812; inspect each control and error; use the form. | Form controls fit the viewport and remain readable/operable without horizontal scrolling. | UI geometry + manual visual review; not a pixel-diff audit |
| TC-14 | Long and international names / edge | P1 | Compare 50 vs 51 characters; inspect a 1,000-character input; try Élodie, O'Connor-Smith and 李/王. | 50-character boundary handled consistently; over-limit value gets an error; legitimate international examples accepted. | UI 50/51 boundary; long/Unicode examples manually explored |
| TC-15 | Double submission / concurrency | P1 | Hold mocked success response; double-click Submit; inspect count/in-flight state; release response. | One request, in-flight submission guarded, one success transition. | UI; verifies browser request deduplication, not server idempotency |

## Execution approach and outcome

I began with a 50-minute exploratory session on 1 December 2026 from 10:30 to 11:20 AM. It covered combinations in the initial personal/contact form and the employer-information form. The [session report](exploration-session.md) records the scope and observations.

I prioritized Chromium smoke before the full Chromium/WebKit regression. The final local run completed with 38 ordinary passes and 6 expected failures reproducing the known defects, with no unexpected failures. The suite uses two workers and one retry in CI. Unexpected passes in known-issue tests prompt review of the corresponding finding.

I captured the real browser baseline and ran a controlled Newman replay. Its 403/HTML response stopped execution at the baseline, leaving direct negative validation and consent enforcement unverified. API writes are excluded from CI. Performance sampling requires an isolated endpoint.

The [execution report](execution-results.md) records the final results, the hosted CI failure and remaining coverage limitations. The intentional selector-failure demo was verified separately. The scope above defines the exit criteria for the assessment, with open defects and blocked API coverage explicitly recorded.
