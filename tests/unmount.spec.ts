import { test, expect } from '@playwright/test'

test('unmounting a component mid-fetch leaves useAsyncData stuck in a non-terminal state', async ({ page }) => {
  await page.goto('/unmount')

  // The child's client-side fetch is in-flight (handler resolves after 1500ms).
  await expect(page.getByTestId('child-status')).toContainText('pending')

  // Unmount the child while the fetch is still pending.
  await page.getByTestId('unmount').click()
  await expect(page.getByTestId('child-gone')).toBeVisible()

  // Wait well past when the fetch would have resolved.
  await page.waitForTimeout(2500)

  // BUG (Nuxt >= 4.5.0): status is stuck at 'pending', data and error both empty.
  // EXPECTED after the proposed fix: status settles to 'idle' and `limbo` is not shown.
  await expect(page.getByTestId('observed-status')).toContainText('pending')
  await expect(page.getByTestId('observed-data')).toContainText('null')
  await expect(page.getByTestId('observed-error')).toContainText('null')
  await expect(page.getByTestId('limbo')).toBeVisible()
})

test('control: without unmounting, the exact same fetch settles to success', async ({ page }) => {
  // Proves the fetch mechanism works and the resource exists - so the limbo above is caused purely
  // by the teardown, not by a fetch that never runs.
  await page.goto('/unmount')
  await expect(page.getByTestId('child-status')).toContainText('pending')
  await expect(page.getByTestId('observed-status')).toContainText('success', { timeout: 10_000 })
  await expect(page.getByTestId('settled')).toBeVisible()
})
