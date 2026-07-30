import { test, expect } from '@playwright/test'

test('navigating away from a page mid-fetch leaves the shared useAsyncData in limbo', async ({ page }) => {
  // The router - not a synthetic v-if - performs the teardown here. This is the realistic trigger:
  // a user (or a redirect) navigates away from a page whose data is still loading.
  await page.goto('/loading')

  // The shared fetch started by /loading is in-flight.
  await expect(page.getByTestId('child-status')).toContainText('pending')

  // Navigate to /result BEFORE the fetch resolves. This unmounts /loading, aborting the shared fetch.
  await page.getByTestId('go-result').click()

  // On the result page, the shared key is stuck non-terminal.
  await expect(page.getByTestId('observed-status')).toBeVisible()
  await page.waitForTimeout(2500)

  // BUG (Nuxt >= 4.5.0): status is stuck at 'pending', data and error both empty.
  // EXPECTED after the proposed fix: status is 'idle' and `limbo` is not shown.
  await expect(page.getByTestId('observed-status')).toContainText('pending')
  await expect(page.getByTestId('observed-data')).toContainText('null')
  await expect(page.getByTestId('observed-error')).toContainText('null')
  await expect(page.getByTestId('limbo')).toBeVisible()
})
