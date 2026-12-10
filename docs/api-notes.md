# Observed submit contract and API approach

## Baseline evidence

I captured a successful first-step browser submission in DevTools on 2 December 2026.

| Item | Observed value |
| --- | --- |
| URL | https://public-site.stage.exclusiveresorts.com/submit-form/ |
| Method | POST |
| Request Content-Type | application/x-www-form-urlencoded |
| Body representation | A raw JSON object with `values` containing a URL-encoded string and `form` set to SHORT_FORM |
| Status | 200 OK |
| Response body shape | `{"data":{"id":<positive integer>}}` |
| Browser result | The follow-up form appeared on the same /inquire/ URL |

The actual record ID is omitted; the reusable response example and browser mock use synthetic ID 900000001. Browser cookies, tracking identifiers and personal contact values from the supplied cURL are not included in the collection or repository.

Anonymized wire example:

```json
{
  "values": "Email=qa.candidate%2Btest%40example.com&Phone=%2B591+70000000&FirstName=QA+Candidate+-+Belen&LastName=Automation&ZIP=10001&termsAgreement=true&FBID=&GCLID=&msclkid=&C_SFDCLastCampaignID=&C_Page_URL=https%3A%2F%2Fpublic-site.stage.exclusiveresorts.com%2Finquire%2F&smsOptIn=&preferredTime=&preferredDays=&preferredContactType=Email&Braze_Campaign_ID=&Referrer_URL=",
  "form": "SHORT_FORM"
}
```

I reproduced the captured envelope by parsing the outer JSON and decoding the inner values string once. For example, `%2B` is a literal international `+`, while an unescaped `+` represents a space. The local parser checks specifically cover this distinction.

## Collection scenarios

| ID | Assertion / scope | Evidence status |
| --- | --- | --- |
| API-01 | Valid lead: observed status 200 and JSON body | Browser baseline returned 200/JSON. Newman replay returned 403/HTML. |
| API-02 | Omit FirstName: 4xx and JSON identifying the invalid field | Proposed expectation; server behavior unverified |
| API-03 | Malformed Email: 4xx and email-specific validation feedback | Proposed expectation; server behavior unverified |
| API-04 | Omit termsAgreement: 4xx and consent-specific validation feedback | Proposed expectation; server enforcement unverified |
| API-05 | Bounded SQL probe: safe data acceptance or 400/422 rejection, with no database/stack disclosure | Proposed expectation; does not prove sanitization or injection resistance |
| API-06 | GET on submit endpoint: 405 | Proposed method contract; not assumed observed |
| API-07 | Ten isolated-environment POSTs: individual latency and nearest-rank p95 below 2,000 ms | Not run; blocked on live Exclusive Resorts infrastructure |
| API-08 | Success JSON has object data with positive integer id | Implemented within API-01 and performance responses. Newman baseline failed because its response was HTML. |

The baseline response is the only observed API response contract. Negative field-level response shapes were not provided, so their assertions intentionally use a JSON object with field-identifying feedback rather than inventing a precise `errors` schema. A 4xx bot/permission page without relevant JSON feedback does not pass validation coverage. A 200 response for invalid inputs would fail the proposed rejection assertions.

Every scenario also checks a configurable response-time ceiling and absence of common database/stack error signatures. These checks are deliberately bounded, not a comprehensive information-disclosure scan.

## Environment and execution

Only `base_url` changes the target origin; the `/submit-form/` path is part of the captured contract. No cookies, credentials or CSRF token are assumed necessary based solely on the browser baseline. My replay omitted personal browser cookies, which are excluded from the public repository.

The exported environment has placeholders and writes disabled. Use Newman 6.1+ (6.2.1 recommended for reproducibility) so `pm.execution.skipRequest()` is available. The request URL stays on a disabled local address until preflight succeeds. A skipped request is **not** evidence of a passing API test.

For an intentional limited live run: create a local environment copy, enter a dedicated QA inbox/phone, and explicitly set `allow_live_posts` to `true`. Running Core scenarios once can create up to five lead POSTs if the backend accepts invalid variants, so coordinate the test data and do not repeatedly rerun it. The API collection is not in CI.

For performance: obtain a separate isolated endpoint, change `base_url`, set both write flags to `true`, and run only the performance folder with exactly 10 iterations. Every exclusiveresorts.com hostname, including the supplied hostname containing `stage`, remains blocked for this scenario. For 10 samples, nearest-rank p95 is the largest sample; this is a small directional check, not a statistically robust load benchmark or an SLA conclusion.

## Final Newman execution

I ran the Core scenarios folder with Newman 6.2.1 and `--bail`.

One POST was sent after the local preflight checks passed. Response: 403 Forbidden, HTML body (JSON parser encountered the opening DOCTYPE), 477 ms, 919 body bytes reported. The expected 200/JSON/data.id assertions failed. Subsequent negative and method scenarios did not execute. CRM effects were not inspected.

My browser baseline returned 200 with JSON data.id. My direct Newman replay, with personal browser cookies omitted, returned 403/HTML. A request-context or access/protection difference is a possible explanation. The responsible layer remains unconfirmed. I stopped the replay after the baseline failure.

## Limitations and further investigation

I would request a documented API/session flow or disposable staging endpoint and compare the required headers and authorized browser/API contexts. Playwright APIRequestContext could support that investigation with suitable access. Negative validation, server-side consent enforcement and performance remain unverified. The collection retains the expected 200/JSON success assertions, which failed on the observed 403 response.
