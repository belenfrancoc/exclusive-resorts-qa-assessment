import { test as base, expect } from '@playwright/test';
import { InquiryPage } from '../pages/InquiryPage.js';
import { decodeSubmission, SUBMIT_PATH, SUCCESS_RESPONSE, type Submission } from '../support/submit-contract.js';

export interface CapturedSubmission extends Submission {
  contentType: string;
}

export class SubmitMock {
  readonly calls: CapturedSubmission[] = [];
  readonly errors: string[] = [];
  private gate: Promise<void> = Promise.resolve();
  private releaseGate: (() => void) | undefined;

  holdResponse(): void {
    this.gate = new Promise<void>(resolve => { this.releaseGate = resolve; });
  }

  releaseResponse(): void { this.releaseGate?.(); }
  async waitUntilReleased(): Promise<void> { await this.gate; }
}

type Fixtures = { inquiry: InquiryPage; submitMock: SubmitMock };

export const test = base.extend<Fixtures>({
  submitMock: [async ({ context, page, baseURL }, use, testInfo) => {
    if (!baseURL) throw new Error('BASE_URL must be configured');
    const origin = new URL(baseURL).origin;
    const mock = new SubmitMock();

    // Context guard also covers new tabs. A changed submit endpoint is blocked,
    // rather than silently creating real leads. Install BEFORE navigation.
    await context.route('**/*', async route => {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) {
        await route.abort('blockedbyclient');
        return;
      }
      await route.continue();
    });

    // Page routes take precedence over context routes. Only this known endpoint
    // receives a synthetic response; the production submit is NEVER continued.
    await page.route(url => url.origin === origin && url.pathname === SUBMIT_PATH, async route => {
      const request = route.request();
      if (request.method() !== 'POST') { await route.fallback(); return; }
      try {
        const decoded = decodeSubmission(request.postData());
        mock.calls.push({ ...decoded, contentType: request.headers()['content-type'] ?? '' });
        await mock.waitUntilReleased();
        await route.fulfill({ status: 200, contentType: 'application/json', json: SUCCESS_RESPONSE });
      } catch (error) {
        mock.errors.push(String(error));
        await route.abort('failed');
      }
    });

    try { await use(mock); }
    finally {
      mock.releaseResponse();
      // Attach only fields this suite enters. Do not retain cookies or tracking IDs.
      const keys = ['FirstName', 'LastName', 'Email', 'Phone', 'ZIP', 'termsAgreement',
        'smsOptIn', 'preferredContactType', 'preferredTime', 'preferredDays'];
      await testInfo.attach('mocked-submissions', {
        contentType: 'application/json',
        body: JSON.stringify({
          calls: mock.calls.map(call => ({
            form: call.form,
            contentType: call.contentType,
            fields: Object.fromEntries(keys.map(key => [key, call.fields[key]]))
          })), errors: mock.errors
        }, null, 2)
      });
      expect(mock.errors, 'The submit payload must match the observed envelope').toEqual([]);
    }
  }, { auto: true }],
  inquiry: async ({ page, submitMock }, use) => {
    void submitMock;
    const inquiry = new InquiryPage(page);
    await inquiry.open();
    await use(inquiry);
  }
});

export { expect };
