import { test, expect } from '../fixtures/inquiry.fixtures.js';

test('Intentional selector failure for walkthrough @demo', async ({ inquiry }) => {
  test.skip(process.env.DEMO_FAILURE !== '1', 'Opt in with DEMO_FAILURE=1; excluded from regression/smoke');
  // Intentional mutation is isolated here: the real POM stays unchanged.
  await expect(inquiry.form.getByRole('button', { name: 'Submit - intentionally broken', exact: true }))
    .toBeVisible({ timeout: 3_000 });
});
