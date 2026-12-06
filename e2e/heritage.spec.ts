import { expect, test } from '@playwright/test';

test.describe('Taj Mahal Palace 360° Heritage Experience', () => {
  test('loads the editorial hero, opens heritage suites, submits reservation hold, and opens AI concierge', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/The Taj Mahal Palace, Mumbai/i);
    await expect(page.getByText('Since 1903')).toBeVisible({ timeout: 10_000 });

    // Open Suites modal from the top header navigation
    await page.getByRole('button', { name: 'Suites' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /Luxury Rooms & Suites/i })).toBeVisible();

    // Switch to Reservations tab and submit a stay inquiry
    await dialog.getByRole('tab', { name: 'Reservations' }).click();
    await dialog.getByRole('button', { name: /Check Live Availability/i }).click();
    await expect(dialog.getByText(/Reference TAJ-1903-/i)).toBeVisible();

    // Close modal with Escape
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Open Taj AI Bot drawer
    await page.getByRole('button', { name: /Open Taj AI Bot/i }).click();
    const drawer = page.getByRole('dialog', { name: /Taj AI Bot/i });
    await expect(drawer).toBeVisible();

    await drawer.getByRole('button', { name: /Tell me about the 1903 Grand Staircase/i }).click();
    await expect(drawer.getByText(/Grand Staircase/i).nth(1)).toBeVisible();
  });
});
