# Exploratory testing report

## Objective and session

I explored whether a prospective member could enter contact details, recover from invalid input, choose contact preferences and proceed with required consent. I prioritized input combinations, validation feedback and the transition to the next form.

My initial session ran on **1 December 2026 from 10:30 to 11:20 AM, for 50 minutes**. It covered the personal/contact-information form and the following employer-information form. I tried a broad range of input combinations. Exact datasets and submission counts were not retained.

I supplemented the initial session with UI/DOM checks during implementation on 2 December, including desktop and a 375 x 812 CSS-pixel viewport in Chromium on macOS. I captured a successful submission through browser DevTools to establish the request format and response contract. The findings below combine exploratory observations and those implementation checks.

## Findings and observed behavior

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
| DOM structure | Inspect generated IDs and hidden follow-up form | Some generated IDs overlap. The automation uses a stable form scope. |

## Intermittent submission delay

I noticed occasional delays after submitting a form, sometimes estimated above 20 seconds. I recorded this as OBS-01. The affected request and form step were not captured precisely, and no Network timing breakdown was retained. Root cause and frequency remain open questions.

## Limitations and further investigation

The session covered selected input combinations. The observations above describe the examples actually checked. Automated replacement input covers a paste-like event path. Additional clipboard-specific coverage, offline/server-error recovery, back navigation and a VoiceOver/NVDA spot check would extend the assessment.

For OBS-01, further investigation would compare request Timing with the visible loading period and record the affected step, browser and connection. The test suite already checks repeated submission while a mocked response is pending. Measuring live latency and assessing server-side duplicate protection require suitable access and test data.
