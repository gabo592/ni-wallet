import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

test.use({ trace: 'off' });
test.describe('Categories with local Supabase', () => {
  test.skip(
    process.env.LOCAL_CATEGORIES_E2E !== '1',
    'Requires a local build and isolated Auth fixtures',
  );
  test('creates, edits, archives and restores a private category', async ({
    page,
  }) => {
    const url = 'http://127.0.0.1:54321';
    const key = process.env.LOCAL_SUPABASE_TEST_KEY;
    if (process.env.NEXT_PUBLIC_SUPABASE_URL !== url || !key)
      throw Error('Expected local Supabase configuration');
    const admin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }).auth.admin;
    const email = crypto.randomUUID() + '@example.test';
    const password = crypto.randomUUID() + 'Ab1!';
    const { data } = await admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (!data.user) throw Error('Could not create a local fixture');
    try {
      await page.goto('/auth/login');
      await page.locator('#login-email').fill(email);
      await page.locator('#login-password').fill(password);
      await page.locator('#login-submit').click();
      await page.getByRole('link', { name: 'Categorías' }).click();
      await expect(
        page.getByText('Alimentación', { exact: true }),
      ).toBeVisible();
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 880 });
        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme });
          await expect(page.locator('#category-new')).toBeVisible();
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
          await page.screenshot({
            path: test.info().outputPath(width + '-' + colorScheme + '.png'),
            fullPage: true,
          });
        }
      }
      await page.locator('#category-new').click();
      await page.locator('#category-name').fill('Mascotas');
      await page.locator('#category-submit').click();
      const button = (name: string) =>
        page.getByRole('button', { name, exact: true });
      await button('Editar Mascotas').click();
      await page.locator('#category-name').fill('Veterinaria');
      await page.locator('#category-submit').click();
      await button('Archivar Veterinaria').click();
      await button('Archivar').click();
      await button('Restaurar Veterinaria').click();
      await button('Restaurar').click();
      await expect(button('Archivar Veterinaria')).toBeVisible();
      await page.reload();
      await expect(button('Archivar Veterinaria')).toBeVisible();
    } finally {
      const { error } = await admin.deleteUser(data.user.id);
      if (error) throw Error('Failed to clean up local fixture');
    }
  });
});
