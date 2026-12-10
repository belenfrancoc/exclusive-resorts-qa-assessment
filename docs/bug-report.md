# Exploratory findings

Target: https://public-site.stage.exclusiveresorts.com/inquire/  
I explored the forms on 1 December 2026 and supplemented the assessment with UI/DOM checks on 2 December in Chromium on macOS, at desktop size and a 375 x 812 CSS-pixel viewport. The three findings below concern keyboard operation and accessible validation feedback.

| ID | Title | Severity | Steps | Expected | Actual |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | Contact preference dropdowns cannot be operated with the keyboard | Medium | Select Phone; Tab to Preferred Time of Day or Preferred Days; try Enter, Space and ArrowDown; compare with a pointer click. | Keyboard users can open, navigate, choose and close options; assistive technology can identify the control and its state. | Focus reaches the custom div, but the keyboard does not open options. Pointer click opens them. No combobox/listbox semantics, accessible label association or expanded state is exposed. |
| BUG-02 | Required phone state and validation error are not programmatically associated with the input | Medium | Leave Phone empty, or enter abcd and blur; inspect the visible Phone* text, input accessibility attributes and required error. | The input exposes its required state; its persistent label and current validation error are programmatically associated. | Phone* is a separate div. The input has no associated label, no native required or aria-required, and empty aria-describedby, including while the required error is visible. |
| BUG-03 | Required consent validation message is hidden | Medium | Touch and clear First Name; activate Submit while consent is unchecked; inspect the consent error. | A visible, understandable consent error explains the blocked submission and is available to assistive technology. | A validation message exists, but its computed display is none and its size is 0 x 0. It is absent from the rendered/accessibility text. The general error summary does not identify the consent problem. |

## BUG-01 evidence and impact

Both preference controls use this structure:

```html
<label for="preferredTime">Preferred Time of Day</label>
<div class="custom-select" tabindex="0">
  <div class="placeholder selected">Select</div>
  <div class="items" style="display:none;">...</div>
</div>
```

No element with ID `preferredTime` or `preferredDays` was found. The keyboard attempt left `.items` invisible while the custom control was the active element. A pointer click opened the options. The same keyboard behavior was reproduced for Preferred Days.

Impact: a keyboard-only user can reach these optional fields but cannot set their contact availability. A focusable control is not necessarily operable. This relates to [WCAG keyboard access](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) and [name, role and value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html).

Suggested fix: use a native labeled select, or implement a complete accessible custom control with a bound label, appropriate roles, expanded state, option focus/selection and keyboard handling. Recheck both mouse and keyboard after the change.

## BUG-02 evidence and impact

Relevant observed input:

```html
<input type="tel" id="" name="telephone"
       placeholder="Enter a phone number" maxlength="25"
       aria-describedby="">
```

`input.labels.length` was 0. The required attribute was present on a wrapping div, not on the actual input. The visible required message is a separate paragraph without an associated ID. The accessible name falls back to the placeholder; this is **not** a claim that the input has no accessible name at all. The specific problem is the missing persistent-label association and required/error information.

Impact: someone using assistive technology may not learn that Phone is required or which error explains the rejection. Last Name also relies on its placeholder rather than a bound visible label; this is a related observation, not a separately inflated bug count.

Suggested fix: associate Phone* with the input using a stable ID; expose `required` or `aria-required`; connect help and error text with `aria-describedby`; update `aria-invalid` when validation fails.

## BUG-03 evidence and impact

Observed message:

```text
ID: form_basic-terms_agreement-FormA_AgreementMobile-rule_required
Text: TermsAgreement is required.
Computed display: none
Bounding rectangle: width 0, height 0
```

The consent field's container becomes invalid and the error is created. This supports a missing-feedback finding; it does **not** demonstrate a consent enforcement bypass. Server enforcement still requires API verification.

Suggested fix: show a human-readable error such as "Please agree to the privacy policy to continue", associate it with the checkbox, and announce the validation result. A red border alone is insufficient feedback for many users.

## Observations not promoted to defects

- The brief describes one Name field; the live form requires First Name and Last Name. Both are tested.
- Preference dropdowns appear for Phone contact. Their initial absence when no method/Email is selected is conditional behavior, not a missing-field defect.
- A 1,000-character first name is retained in the input but rejected by a 50-character validation rule. Retaining a value while displaying an error is not itself a defect.
- The XSS probe was rejected locally, with no dialog or inserted executable image. Downstream stored/reflected XSS was not assessed.
- A console hydration-mismatch error was observed without established user impact.
- Generated IDs overlap between the short form and the hidden follow-up form. The automation scopes locators to the short form; no separate user-facing defect was proven.
- At 375px, the form fit without document-level horizontal scrolling. The sticky header showed clipped navigation during responsive checks; broader navigation behavior needs separate investigation and is not counted above.

## OBS-01 - Intermittent post-submit delay

During my manual exploration on 1 December 2026, I noticed that submissions sometimes appeared to take more than 20 seconds. The session covered the initial personal-information form and the following employer-information form; the affected request/step was not captured precisely. Timing is an estimate without retained Network evidence. Severity and root cause remain unassigned pending reproduction. A controlled follow-up would capture request Timing alongside the visible loading duration to establish the responsible step and source of the delay.
