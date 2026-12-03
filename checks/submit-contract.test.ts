import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeSubmission, normalizePhone } from '../playwright/support/submit-contract.ts';

test('decodes the observed double encoding without turning an international + into a space', () => {
  const result = decodeSubmission(JSON.stringify({
    form: 'SHORT_FORM',
    values: 'FirstName=QA+Candidate+-+Belen&Email=qa.candidate%2Btest%40example.com&Phone=%2B591+70000000&termsAgreement=true&smsOptIn='
  }));
  assert.equal(result.fields.FirstName, 'QA Candidate - Belen');
  assert.equal(result.fields.Email, 'qa.candidate+test@example.com');
  assert.equal(normalizePhone(result.fields.Phone), '+59170000000');
  assert.equal(result.fields.termsAgreement, 'true');
  assert.equal(result.fields.smsOptIn, '');
  assert.equal(normalizePhone('+1 (202) 555-0123'), '+12025550123');
  assert.equal(normalizePhone('+591abc70000000'), '+591abc70000000');
});

test('fails on a changed wire format instead of silently asserting an empty payload', () => {
  for (const raw of [null, '', 'Email=test', '{}', '{"form":"OTHER","values":""}', '{"form":"SHORT_FORM","values":{}}']) {
    assert.throws(() => decodeSubmission(raw));
  }
});
