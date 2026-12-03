# Exploratory session notes

## Charter

Explore whether a prospective member can enter legitimate contact details, understand/recover from invalid input, choose contact preferences and proceed once with required consent. Pay particular attention to input replacement/paste behavior, international data, accessibility and mobile layout. Keep live submissions to a handful across the assignment.

## Environment and evidence boundaries

- Date: 2 December 2026; connected in-app Chromium on macOS.
- Desktop and temporary 375 x 812 CSS-pixel viewport. Original viewport restored afterwards.
- Candidate-reported manual exploration: 1 December 2026, 10:30-11:20 AM (50 minutes; timezone not recorded). This preceded the assisted implementation on 2 December. An additional assisted interactive pass lasted approximately 20 minutes.
- No intentionally valid live lead was submitted by the assistant. Empty/invalid validation attempts were performed. The candidate independently supplied one successful real submission capture.
- UI state, DOM attributes and console output were available. Network request interception was not exposed in the interactive browser interface; the actual submit contract came from the candidate's DevTools capture.

## Observed behavior

| Area | Probe | Observation |
| --- | --- | --- |
| Initial form | Inspect fields and unchecked consent/SMS | First/Last are separate. Initially hidden dropdowns are conditional, not absent. |
| Required validation | Touch/clear First, submit empty | General summary and field errors appear. Last Name is also required. Consent message exists but is hidden (BUG-03). |
| Names | Whitespace; 50/51/1,000 characters | Whitespace rejected as required; 50 accepted; >50 receives an explicit length validation error. |
| International names | Élodie; O'Connor-Smith; 李 and 王 | No name validation error after blur for these examples. |
| XSS | img/onerror payload in First | Rejected as not an allowed value; no dialog; no inserted img[onerror] in form. Local surface only. |
| Email | foo@; foo.com; example-domain QA email; synthetic Gmail-format QA email | Malformed values rejected. Reserved example-domain value rejected by custom validation. Synthetic Gmail-format value cleared the error after validation. Custom validation is asynchronous; its implementation/service dependency was not established. |
| Phone | abcd on empty field | Letters removed; empty/required error on blur. |
| Phone | International +591 and +1 examples | Accepted/normalized; country selector changes. Input has no bound persistent label/required/error state (BUG-02). |
| Postal | US 10001; ZIP+4; SW1A 1AA; K1A 0B1 | No validation error for these formats. |
| Postal | !!!; 21-character input | Punctuation rejected; long value receives a 1-15 character validation error. |
| Radios | Phone/Text/Email | Checked state changes exclusively. Phone reveals availability dropdowns. Text contact does not automatically opt into promotional SMS. |
| Dropdowns | Focus then Enter/Space/ArrowDown vs pointer | Keyboard did not open/select; pointer opened options. Missing custom-control semantics/label targets (BUG-01). |
| Mobile | 375px reload and layout inspection | Form remained within viewport; document scrollWidth equaled clientWidth. Sticky header/navigation needs follow-up; not counted as a confirmed form defect. |
| Error recovery semantics | Inspect active element and field attributes after invalid submit | Focus remained on Submit. Phone error was not associated; consent feedback hidden. |
| Console | Read warnings/errors | Hydration mismatch reported, without demonstrated user-facing impact. |
| DOM structure | Inspect generated IDs and hidden follow-up form | Some generated IDs overlap; use a stable form scope for automation. |

## Additional exploration to complete and record

Use remaining time for an actual clipboard paste (including mixed characters), server-error/offline recovery with approved interception, back navigation after success, rapid repeated submission under an intercepted slow response, and a VoiceOver/NVDA spot check. Do not submit attack payloads into the live CRM. Do not claim browser-stub or DOM checks establish server-side enforcement or downstream security.

## Candidate manual session - 1 December 2026

Time: 10:30-11:20 AM; duration: 50 minutes. Timezone was not specified by the candidate.

Scope: primarily the initial personal/contact-information form, trying different input combinations; also the next employer-information form, trying a broad range of combinations. Exact datasets and submission counts were not recorded, so this is not claimed as exhaustive combination coverage or as a specific number of requests.

Observation OBS-01: the candidate noticed intermittent delays after submitting a form, sometimes estimated at more than 20 seconds. No timestamped Network capture or timing breakdown was retained. It is not yet established whether the delay is server response time, network latency, client processing or a dependent request. Treat as a performance observation requiring reproduction, not a confirmed backend latency defect.

Follow-up: during an approved limited session, preserve DevTools Network timing for the affected request, note the form/step, browser, connection and time, and compare request duration with the visible loading period. Check loading feedback and protection against repeated submission. Do not infer frequency, p95 or an SLA breach from this qualitative observation.
