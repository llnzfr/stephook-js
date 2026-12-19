import { expect, test } from '@playwright/test';
import { expectJourney, openJourneyLink, runJourney } from '@stephook/sdk/testing';

// The file the pull command wrote. Nothing is fetched while the test runs.
const journeys = './journeys.json';

test('a visitor gets a quote', async ({ page }) => {
  await page.goto('/quote');

  // Performs the journey as a test, and presses the site's own button at the confirm.
  const run = await runJourney(page, 'get-quote', { zip: '10001', cover: 'full' }, { journeys });

  expectJourney(run).toComplete();
  expectJourney(run).toMeetGoal();
  expect(run.results?.price).toBeTruthy();
});

test('the person can say no at the confirm', async ({ page }) => {
  await page.goto('/quote');
  const run = await runJourney(
    page,
    'get-quote',
    { zip: '10001', cover: 'full' },
    { journeys, confirm: 'decline' },
  );
  expectJourney(run).toBeDeclined();
});

test('a link fills the form and stops at the confirm', async ({ page }) => {
  const opened = await openJourneyLink(page, '/quote#sh.journey=get-quote&sh.zip=10001', {
    fields: { zip: '10001' },
  });
  expect(opened.stoppedAt).toBe('quote-confirm');
});
