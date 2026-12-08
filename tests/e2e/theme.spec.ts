import { test, expect } from '@playwright/test';

test.describe('Theme preferences', () => {
  test('follows the system preference and persists manual selections across reloads', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveClass(/light/);

    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await page.getByRole('menuitem', { name: 'Oscuro', exact: true }).click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);

    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await page.getByRole('menuitem', { name: 'Claro', exact: true }).click();
    await expect(html).toHaveClass(/light/);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveClass(/light/);

    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await page.getByRole('menuitem', { name: 'Sistema', exact: true }).click();
    await expect(html).toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveClass(/light/);
  });
});
