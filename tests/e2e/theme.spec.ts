import { test, expect } from '@playwright/test';

test.describe('Theme preferences', () => {
  test('follows the system preference and persists manual selections across reloads', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/auth/login');
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#171717');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#171717');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveClass(/light/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#ffffff');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#ffffff');

    await page.locator('[data-test-id="theme-toggle"]').click();
    await page.getByRole('menuitem', { name: 'Oscuro', exact: true }).click();
    await expect(html).toHaveClass(/dark/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#171717');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#171717');
    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#171717');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#171717');

    await page.locator('[data-test-id="theme-toggle"]').click();
    await page.getByRole('menuitem', { name: 'Claro', exact: true }).click();
    await expect(html).toHaveClass(/light/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#ffffff');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#ffffff');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveClass(/light/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#ffffff');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#ffffff');

    await page.locator('[data-test-id="theme-toggle"]').click();
    await page.getByRole('menuitem', { name: 'Sistema', exact: true }).click();
    await expect(html).toHaveClass(/dark/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#171717');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#171717');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveClass(/light/);
    await expect(
      page.locator('meta[name="theme-color"]').first(),
    ).toHaveAttribute('content', '#ffffff');
    await expect(
      page.locator('meta[name="theme-color"]').last(),
    ).toHaveAttribute('content', '#ffffff');
  });
});
