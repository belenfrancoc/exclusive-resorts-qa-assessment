import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const collection = JSON.parse(fs.readFileSync(new URL('../postman/collection.json', import.meta.url), 'utf8'));
const environment = JSON.parse(fs.readFileSync(new URL('../postman/environment.json', import.meta.url), 'utf8'));
const preflight = collection.event.find(event => event.listen === 'prerequest').script.exec.join('\n');

function runPreflight({ method = 'POST', name = 'API-01 Valid lead', values = {}, iterationCount = 1 } = {}) {
  const env = Object.fromEntries(environment.values.map(item => [item.key, item.value]));
  Object.assign(env, values);
  const locals = new Map();
  const failures = [];
  let skipped = false;
  const stop = Symbol('skipRequest');
  const pm = {
    environment: { get: key => env[key] },
    variables: { set: (key, value) => locals.set(key, value) },
    collectionVariables: { set() {} },
    request: { method },
    info: { requestName: name, iteration: 0, iterationCount },
    test(title, callback) { try { callback(); } catch (error) { failures.push({ title, error }); } },
    expect(actual, message) { return { to: { equal(expected) { assert.equal(actual, expected, message); } } }; },
    execution: { skipRequest() { skipped = true; throw stop; } }
  };
  try { vm.runInNewContext(preflight, { pm, console: { warn() {} } }, { timeout: 1000 }); }
  catch (error) { if (error !== stop) throw error; }
  return { locals, failures, skipped };
}

const contacts = { qa_email: 'qa.candidate+test@example.com', qa_phone: '+591 70000000' };

test('Postman export scripts compile', () => {
  const visit = node => {
    for (const event of node.event ?? []) new vm.Script(event.script.exec.join('\n'));
    for (const child of node.item ?? []) visit(child);
  };
  visit(collection);
});

test('default environment skips POSTs and never activates the live request URL', () => {
  const result = runPreflight();
  assert.equal(result.skipped, true);
  assert.match(result.locals.get('request_url'), /^http:\/\/127\.0\.0\.1:1\//);
  assert.equal(result.locals.has('request_body'), false);
});

test('POST opt-in alone cannot send placeholder contact values', () => {
  const result = runPreflight({ values: { allow_live_posts: 'true' } });
  assert.equal(result.skipped, true);
  assert.equal(result.locals.has('request_body'), false);
});

test('configured baseline preserves plus signs and the observed JSON/form encoding', () => {
  const result = runPreflight({ values: { ...contacts, allow_live_posts: 'true' } });
  assert.equal(result.skipped, false);
  assert.equal(result.failures.length, 0);
  const envelope = JSON.parse(result.locals.get('request_body'));
  const fields = new URLSearchParams(envelope.values);
  assert.equal(envelope.form, 'SHORT_FORM');
  assert.equal(fields.get('Email'), contacts.qa_email);
  assert.equal(fields.get('Phone'), contacts.qa_phone);
  assert.equal(fields.get('smsOptIn'), '');
  assert.equal(fields.get('termsAgreement'), 'true');
});

test('negative scenarios mutate only their intended payload fields', () => {
  const fieldsFor = name => {
    const result = runPreflight({ name, values: { ...contacts, allow_live_posts: 'true' } });
    return new URLSearchParams(JSON.parse(result.locals.get('request_body')).values);
  };
  assert.equal(fieldsFor('API-02 Missing FirstName').has('FirstName'), false);
  assert.equal(fieldsFor('API-03 Invalid email').get('Email'), 'foo@');
  assert.equal(fieldsFor('API-04 Missing consent').has('termsAgreement'), false);
  assert.match(fieldsFor('API-05 SQL probe').get('FirstName'), /OR '1'='1/);
});

test('bulk tests remain blocked on the provided live host despite both opt-ins', () => {
  const result = runPreflight({
    name: 'API-07 Response time sample', iterationCount: 10,
    values: { ...contacts, allow_live_posts: 'true', allow_bulk_posts: 'true' }
  });
  assert.equal(result.skipped, true);
  assert.match(result.locals.get('request_url'), /127\.0\.0\.1:1/);
});

test('performance requires isolated host and exactly ten iterations', () => {
  const settings = { ...contacts, base_url: 'http://127.0.0.1:8080', allow_live_posts: 'true', allow_bulk_posts: 'true' };
  const invalid = runPreflight({ name: 'API-07 sample', values: settings, iterationCount: 1 });
  assert.equal(invalid.skipped, true);
  const valid = runPreflight({ name: 'API-07 sample', values: settings, iterationCount: 10 });
  assert.equal(valid.skipped, false);
  assert.equal(valid.failures.length, 0);
});

test('GET scenario works without enabling writes or providing contact data', () => {
  const result = runPreflight({ method: 'GET', name: 'API-06 Method' });
  assert.equal(result.skipped, false);
  assert.equal(result.failures.length, 0);
  assert.equal(result.locals.get('request_url'), 'https://public-site.stage.exclusiveresorts.com/submit-form/');
});
