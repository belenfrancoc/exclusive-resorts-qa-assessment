export const SUBMIT_PATH = '/submit-form/';

// Observed production response shape; the ID here is synthetic.
export const SUCCESS_RESPONSE = { data: { id: 900000001 } };

export interface Submission {
  form: string;
  fields: Record<string, string>;
}

/** The body is JSON despite the observed form-urlencoded Content-Type. */
export function decodeSubmission(raw: string | null): Submission {
  if (!raw) throw new Error('Submit request has no body');
  const envelope: unknown = JSON.parse(raw);
  if (typeof envelope !== 'object' || envelope === null ||
      !('form' in envelope) || envelope.form !== 'SHORT_FORM' ||
      !('values' in envelope) || typeof envelope.values !== 'string') {
    throw new Error('Expected { form: SHORT_FORM, values: <URL-encoded string> }');
  }
  return { form: envelope.form, fields: Object.fromEntries(new URLSearchParams(envelope.values)) };
}

export function normalizePhone(phone: string): string {
  // Remove presentation punctuation only. Keep letters/unexpected characters
  // so a corrupt payload cannot become a passing assertion through cleanup.
  return phone.replace(/[\s().-]/g, '');
}
