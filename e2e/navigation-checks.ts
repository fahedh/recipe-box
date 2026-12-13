import type { Locator } from '@playwright/test';

export async function followLink(link: Locator): Promise<void> {
  await link.click();
  // Click waits for navigation to commit, but module preloads can still be
  // loading. Finish this document before a later navigation/reload replaces it,
  // so the asset monitor does not report cancellations caused by the check.
  await link.page().waitForLoadState('load');
}
