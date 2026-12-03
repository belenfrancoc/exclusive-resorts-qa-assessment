import { test, expect } from '../fixtures/inquiry.fixtures.js';
import { VALID_LEAD } from '../pages/InquiryPage.js';
import { normalizePhone } from '../support/submit-contract.js';

test('TC-01 form exposes the core controls @smoke @regression', async ({ inquiry, submitMock }) => {
  for (const control of [inquiry.firstName, inquiry.lastName, inquiry.email,
    inquiry.postalCode, inquiry.phone, inquiry.consent, inquiry.smsOptIn, inquiry.submit]) {
    await expect(control).toBeVisible();
  }
  await expect(inquiry.consent).not.toBeChecked();
  await expect(inquiry.smsOptIn).not.toBeChecked();
  expect(submitMock.calls).toHaveLength(0);
});

test('TC-02/12 valid lead opens the follow-up form with optional SMS unchecked @smoke @regression', async ({ inquiry, submitMock }) => {
  await inquiry.fillValid();
  await expect(inquiry.smsOptIn).not.toBeChecked();
  await inquiry.submit.click();
  await inquiry.expectSuccess();
  expect(submitMock.calls).toHaveLength(1);
  const [call] = submitMock.calls;
  expect(call.form).toBe('SHORT_FORM');
  expect(call.contentType).toContain('application/x-www-form-urlencoded');
  expect(call.fields).toMatchObject({
    FirstName: VALID_LEAD.firstName,
    LastName: VALID_LEAD.lastName,
    Email: VALID_LEAD.email,
    ZIP: VALID_LEAD.postalCode,
    termsAgreement: 'true',
    smsOptIn: '',
    preferredContactType: 'Email',
    preferredTime: '',
    preferredDays: ''
  });
  expect(normalizePhone(call.fields.Phone)).toBe(VALID_LEAD.phone);
});

test('TC-03 empty submission shows required errors without a POST @negative @regression', async ({ inquiry, submitMock }) => {
  // The initial SSR submit is disabled; touching and clearing a field allows
  // normal client-side validation without force-clicking a disabled control.
  await inquiry.firstName.fill('QA');
  await inquiry.firstName.clear();
  await inquiry.blur(inquiry.firstName);
  await inquiry.submitWithKeyboard();
  await expect(inquiry.summary).toBeVisible();
  await expect(inquiry.nameErrors).toHaveText('This field is required.');
  await expect(inquiry.emailErrors).toHaveText('This field is required.');
  await expect(inquiry.postalErrors).toHaveText('This field is required.');
  await expect(inquiry.phoneError).toHaveText('This field is required');
  await expect(inquiry.form.getByText('Please select your preferred contact method', { exact: true })).toBeVisible();
  expect(submitMock.calls).toHaveLength(0);
});

for (const email of ['foo@', 'foo.com']) {
  test(`TC-04 rejects malformed email ${email} @negative @regression`, async ({ inquiry, submitMock }) => {
    await inquiry.fillValid({ email });
    await inquiry.blur(inquiry.email);
    await expect(inquiry.emailErrors).toContainText(/valid email|not valid/i);
    await inquiry.submitWithKeyboard();
    // Native email constraint validation can stop submission before FormKit's
    // general summary is created. Assert the rejection, not that extra banner.
    await expect(inquiry.emailErrors).toBeVisible();
    expect(await inquiry.email.evaluate(element => (element as HTMLInputElement).validity.typeMismatch)).toBe(true);
    await expect(inquiry.followUpForm).not.toBeVisible();
    expect(submitMock.calls).toHaveLength(0);
  });
}

test('TC-05 non-numeric phone input is filtered @negative @regression', async ({ inquiry, submitMock }) => {
  // fill replaces the value as a single input operation, covering the paste-like
  // path rather than relying exclusively on per-key event filters.
  await inquiry.phone.fill('abcd');
  await inquiry.blur(inquiry.phone);
  await expect(inquiry.phone).toHaveValue('');
  await expect(inquiry.phoneError).toHaveText('This field is required');
  expect(submitMock.calls).toHaveLength(0);
});

test('TC-06 unchecked consent blocks an otherwise valid lead @negative @regression', async ({ inquiry, submitMock }) => {
  await inquiry.fillValid({}, false);
  await inquiry.submit.click();
  await expect(inquiry.summary).toBeVisible();
  // Enforcement and error visibility are separate checks. BUG-03 covers the
  // hidden error; its visibility must not mask whether submission is blocked.
  await expect(inquiry.consentError).toBeAttached();
  await expect(inquiry.consentError).toHaveText('TermsAgreement is required.');
  await expect(inquiry.followUpForm).not.toBeVisible();
  expect(submitMock.calls).toHaveLength(0);
});

test('TC-07 XSS probe is rejected and not inserted as HTML @negative @regression', async ({ inquiry, page, submitMock }) => {
  const dialogs: string[] = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  const payload = '<img src=x onerror=alert("QA-XSS")>';
  await inquiry.firstName.fill(payload);
  await inquiry.blur(inquiry.firstName);
  await expect(inquiry.firstName).toHaveValue(payload);
  await expect(inquiry.nameErrors).toContainText('is not an allowed value');
  expect(await inquiry.form.evaluate(form => form.querySelectorAll('img[onerror]').length)).toBe(0);
  expect(dialogs).toEqual([]);
  expect(submitMock.calls).toHaveLength(0);
});

test('TC-08 international phone retains country code in the payload @regression', async ({ inquiry, submitMock }) => {
  await inquiry.fillValid({ phone: '+59170000000' });
  await inquiry.submit.click();
  await inquiry.expectSuccess();
  expect(submitMock.calls).toHaveLength(1);
  expect(normalizePhone(submitMock.calls[0].fields.Phone)).toBe('+59170000000');
});

for (const postalCode of ['10001', '10001-1234', 'SW1A 1AA', 'K1A 0B1']) {
  test(`TC-09 accepts postal format ${postalCode} @regression`, async ({ inquiry, submitMock }) => {
    await inquiry.postalCode.fill(postalCode);
    await inquiry.blur(inquiry.postalCode);
    await expect(inquiry.postalCode).toHaveValue(postalCode);
    await expect(inquiry.postalGroup).toHaveAttribute('data-complete', 'true');
    await expect(inquiry.postalErrors).toHaveCount(0);
    expect(submitMock.calls).toHaveLength(0);
  });
}

test('TC-09 rejects punctuation-only postal code @negative @regression', async ({ inquiry, submitMock }) => {
  await inquiry.postalCode.fill('!!!');
  await inquiry.blur(inquiry.postalCode);
  await expect(inquiry.postalErrors).toContainText('not an allowed value');
  expect(submitMock.calls).toHaveLength(0);
});

test('TC-10 contact radios are exclusive and Phone exposes documented dropdown options @regression', async ({ inquiry }) => {
  const methods = ['Phone', 'Text', 'Email'] as const;
  for (const selected of methods) {
    await inquiry.chooseContact(selected);
    for (const method of methods) {
      if (method === selected) await expect(inquiry.contact(method)).toBeChecked();
      else await expect(inquiry.contact(method)).not.toBeChecked();
    }
  }
  await expect(inquiry.timeDropdown).not.toBeVisible();
  await inquiry.chooseContact('Phone');
  await inquiry.timeDropdown.click();
  await expect(inquiry.dropdownOptions(inquiry.timeDropdown)).toHaveText(['Morning', 'Afternoon', 'Evening', "I'm Flexible"]);
  await inquiry.dropdownOption(inquiry.timeDropdown, 'Morning').click();
  await inquiry.daysDropdown.click();
  await expect(inquiry.dropdownOptions(inquiry.daysDropdown)).toHaveText(['Monday-Friday', 'Saturday-Sunday', "I'm Flexible"]);
});

test('TC-11 initial text fields and phone are keyboard reachable in order @regression', async ({ inquiry }) => {
  await inquiry.firstName.focus();
  const order = [inquiry.lastName, inquiry.email, inquiry.postalCode, inquiry.countrySelector, inquiry.phone];
  let current = inquiry.firstName;
  for (const next of order) {
    await current.press('Tab');
    await expect(next).toBeFocused();
    current = next;
  }
});

test('TC-13 form controls fit a 375px viewport @regression', async ({ page, inquiry }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await inquiry.open();
  for (const control of [inquiry.firstName, inquiry.lastName, inquiry.email, inquiry.postalCode, inquiry.phone, inquiry.submit]) {
    await expect(control).toBeVisible();
  }
  expect(await inquiry.hasNoHorizontalOverflow()).toBe(true);
  expect(await inquiry.controlsFitViewport()).toBe(true);
});

test('TC-14 name boundary accepts 50 characters and rejects 51 @negative @regression', async ({ inquiry }) => {
  await inquiry.firstName.fill('A'.repeat(50));
  await inquiry.blur(inquiry.firstName);
  await expect(inquiry.nameGroup).toHaveAttribute('data-complete', 'true');
  await expect(inquiry.nameErrors).toHaveCount(0);
  await inquiry.firstName.fill('A'.repeat(51));
  await inquiry.blur(inquiry.firstName);
  await expect(inquiry.nameErrors).toContainText('less than or equal to 50 characters');
});

test('TC-15 double click while response is pending produces one request @regression', async ({ inquiry, submitMock }) => {
  await inquiry.fillValid();
  submitMock.holdResponse();
  try {
    // One genuine double-click action; the route remains pending until released.
    await inquiry.submit.click({ clickCount: 2 });
    await expect.poll(() => submitMock.calls.length).toBe(1);
    await expect(inquiry.submitControl).toBeDisabled();
  } finally { submitMock.releaseResponse(); }
  await inquiry.expectSuccess();
  expect(submitMock.calls).toHaveLength(1);
});

test('TC-11 BUG-01 custom time dropdown supports keyboard opening @known-issue @regression', async ({ inquiry }) => {
  await inquiry.chooseContact('Phone');
  await inquiry.timeDropdown.press('Enter');
  test.fail(true, 'BUG-01: focusable custom dropdown does not open with Enter');
  await expect(inquiry.dropdownPopup(inquiry.timeDropdown)).toBeVisible();
});

test('TC-11 BUG-02 phone exposes required state and associated error @known-issue @regression', async ({ inquiry }) => {
  await inquiry.phone.fill('abcd');
  await inquiry.blur(inquiry.phone);
  await expect(inquiry.phoneError).toBeVisible();
  test.fail(true, 'BUG-02: required/error state is not exposed on the phone input');
  expect(await inquiry.phoneAccessibility()).toEqual({ required: true, errorAssociated: true });
});

test('TC-06 BUG-03 consent validation error is visible @known-issue @regression', async ({ inquiry }) => {
  await inquiry.fillValid({}, false);
  await inquiry.submit.click();
  await expect(inquiry.consentError).toBeAttached();
  test.fail(true, 'BUG-03: consent validation message has display:none');
  await expect(inquiry.consentError).toBeVisible();
});
