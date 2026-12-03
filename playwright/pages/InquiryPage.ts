import { expect, type Locator, type Page } from '@playwright/test';

export const VALID_LEAD = {
  firstName: 'QA Candidate - Belen',
  lastName: 'Automation',
  email: 'qa.candidate+belen@gmail.com',
  postalCode: '10001',
  phone: '+12025550123'
};

export class InquiryPage {
  readonly form: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly postalCode: Locator;
  readonly phone: Locator;
  readonly countrySelector: Locator;
  readonly consent: Locator;
  readonly smsOptIn: Locator;
  readonly submit: Locator;
  readonly submitControl: Locator;
  readonly summary: Locator;
  readonly timeDropdown: Locator;
  readonly daysDropdown: Locator;
  readonly nameErrors: Locator;
  readonly emailErrors: Locator;
  readonly postalErrors: Locator;
  readonly phoneError: Locator;
  readonly consentError: Locator;
  readonly followUpForm: Locator;
  readonly nameGroup: Locator;
  readonly emailGroup: Locator;
  readonly postalGroup: Locator;
  private cookieHandlerInstalled = false;

  constructor(readonly page: Page) {
    // Stable application ID scopes out a second hidden membership form whose
    // generated IDs overlap. Every structural fallback lives in this class.
    this.form = page.locator('#pardot-short-form');
    this.firstName = this.form.getByRole('textbox', { name: 'Name*', exact: true });
    // Last and phone lack associated labels in the current page.
    this.lastName = this.form.getByPlaceholder('Last', { exact: true });
    this.email = this.form.getByRole('textbox', { name: 'Email*', exact: true });
    this.postalCode = this.form.getByRole('textbox', { name: 'Postal Code*', exact: true });
    this.phone = this.form.getByRole('textbox', { name: 'Enter a phone number', exact: true });
    this.countrySelector = this.form.getByRole('button', { name: 'Country Code Selector', exact: true });
    this.consent = this.form.getByRole('checkbox', { name: /^I expressly consent/ });
    this.smsOptIn = this.form.getByRole('checkbox', { name: /^Stay in the know/i });
    this.submit = this.form.getByRole('button', { name: 'Submit', exact: true });
    // Its accessible name changes while loading. The observed loading name
    // distinguishes this button from the nested follow-up form's submit.
    this.submitControl = this.form.getByRole('button', { name: 'Sending...', exact: true });
    this.summary = this.form.getByText('There was a problem with your submission. Please review the fields below.', { exact: true });
    // The custom dropdowns have no combobox role or correctly bound label.
    this.timeDropdown = this.form.locator('.formkit-outer').filter({ hasText: 'Preferred Time of Day' }).locator('.custom-select');
    this.daysDropdown = this.form.locator('.formkit-outer').filter({ hasText: 'Preferred Days' }).locator('.custom-select');
    this.nameGroup = this.form.locator('.formkit-outer').filter({ has: page.getByPlaceholder('First', { exact: true }) });
    this.emailGroup = this.form.locator('.formkit-outer').filter({ has: page.getByRole('textbox', { name: 'Email*', exact: true }) });
    this.postalGroup = this.form.locator('.formkit-outer').filter({ has: page.getByRole('textbox', { name: 'Postal Code*', exact: true }) });
    this.nameErrors = this.nameGroup.locator('.formkit-message');
    this.emailErrors = this.emailGroup.locator('.formkit-message');
    this.postalErrors = this.postalGroup.locator('.formkit-message');
    this.phoneError = this.form.locator('.phone-group .error');
    this.consentError = this.form.locator('[id="form_basic-terms_agreement-FormA_AgreementMobile-rule_required"]');
    this.followUpForm = page.locator('#pardot-membership-form');
  }

  async open(): Promise<void> {
    const cookies = this.page.getByRole('button', { name: 'Accept All', exact: true });
    if (!this.cookieHandlerInstalled) {
      await this.page.addLocatorHandler(cookies, async () => { await cookies.click(); });
      this.cookieHandlerInstalled = true;
    }
    await this.page.goto('/inquire/', { waitUntil: 'domcontentloaded' });
    await expect(this.firstName).toBeVisible();
    // SSR renders the inputs before the client form is ready. Submit starts
    // disabled and becomes enabled after initialization; wait before entering
    // data so hydration does not replace filled inputs with empty controls.
    await expect(this.submit).toBeEnabled();
    // Cookie notice is asynchronous; the handler dismisses it before an action
    // it would obstruct. Do not wait for analytics/networkidle.
  }

  async fillValid(overrides: Partial<typeof VALID_LEAD> = {}, consent = true): Promise<void> {
    const lead = { ...VALID_LEAD, ...overrides };
    await this.firstName.fill(lead.firstName);
    await this.lastName.fill(lead.lastName);
    await this.email.fill(lead.email);
    await this.postalCode.fill(lead.postalCode);
    await this.phone.fill(lead.phone);
    await expect(this.firstName).toHaveValue(lead.firstName);
    await expect(this.lastName).toHaveValue(lead.lastName);
    await expect(this.email).toHaveValue(lead.email);
    await expect(this.postalCode).toHaveValue(lead.postalCode);
    await this.chooseContact('Email');
    await this.setConsent(consent);
    if (overrides.email === undefined) {
      await expect(this.emailGroup).toHaveAttribute('data-complete', 'true');
      await expect(this.emailErrors).toHaveCount(0);
    }
  }

  async chooseContact(method: 'Phone' | 'Text' | 'Email'): Promise<void> {
    const radio = this.contact(method);
    // The styled native input is positioned outside the clickable viewport.
    // Space uses its real keyboard behavior without forcing a pointer click.
    await radio.press('Space');
    await expect(radio).toBeChecked();
  }

  contact(method: 'Phone' | 'Text' | 'Email'): Locator {
    return this.form.getByRole('radio', { name: method, exact: true });
  }

  async setConsent(checked: boolean): Promise<void> {
    // Like the radios, this styled native input sits outside the pointer viewport.
    // Space toggles a checkbox, so first compare its current state.
    if (await this.consent.isChecked() !== checked) await this.consent.press('Space');
    if (checked) await expect(this.consent).toBeChecked();
    else await expect(this.consent).not.toBeChecked();
  }

  async blur(control: Locator): Promise<void> { await control.press('Tab'); }

  async submitWithKeyboard(): Promise<void> { await this.submit.press('Enter'); }

  async expectSuccess(): Promise<void> {
    // Successful first-step submission opens the observed follow-up form on the
    // SAME /inquire/ URL. Stop here: never submit the second form.
    await expect(this.followUpForm).toBeVisible();
    await expect(this.followUpForm.getByText('Share a Referral or Club Connection', { exact: true })).toBeVisible();
  }

  dropdownOptions(dropdown: Locator): Locator { return dropdown.locator('.items > div'); }
  dropdownOption(dropdown: Locator, name: string): Locator { return dropdown.locator('.items').getByText(name, { exact: true }); }
  dropdownPopup(dropdown: Locator): Locator { return dropdown.locator('.items'); }

  async phoneAccessibility(): Promise<{ required: boolean; errorAssociated: boolean }> {
    return this.phone.evaluate(element => {
      const input = element as HTMLInputElement;
      const ids = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      return {
        required: input.required || input.getAttribute('aria-required') === 'true',
        errorAssociated: ids.some(id => document.getElementById(id)?.textContent?.includes('required'))
      };
    });
  }

  async hasNoHorizontalOverflow(): Promise<boolean> {
    return this.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  }

  async controlsFitViewport(): Promise<boolean> {
    const controls = [this.firstName, this.lastName, this.email, this.postalCode, this.phone, this.submit];
    for (const control of controls) {
      const fits = await control.evaluate(element => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.left >= -1 && rect.right <= document.documentElement.clientWidth + 1;
      });
      if (!fits) return false;
    }
    return true;
  }
}
