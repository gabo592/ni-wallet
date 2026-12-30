import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

test.use({ trace: 'off' });
test.describe('Cards with local Supabase', () => {
  test.skip(
    process.env.LOCAL_CARDS_E2E !== '1',
    'Requires a local build and isolated Auth fixtures',
  );
  test('registers a branded card with an optional suffix and contextual actions', async ({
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

      await page.getByRole('link', { name: 'Tarjetas', exact: true }).click();
      await page.locator('#new-card').click();
      await page.locator('#card-field-name').fill('Viajes');
      await page.locator('#card-field-brand').click();
      await page.getByRole('option', { name: 'Mastercard' }).click();
      await page.locator('#card-field-lastFour').fill('0007');
      await page.locator('#card-field-limit').fill('3000');
      await page.locator('#save-card-operation').click();
      await expect(page.getByText(/Mastercard.*0007/)).toBeVisible();
      await page
        .getByRole('button', { name: 'Ver detalles de Viajes' })
        .click();
      await page.getByRole('button', { name: 'Editar Viajes' }).click();
      await page.locator('#card-field-name').fill('Viajes Plus');
      await page.locator('#card-field-nextCutoff').fill('2027-01-15');
      await page.locator('#card-field-nextPayment').fill('2027-02-05');
      await page.locator('#card-field-reportedUsd').fill('150');
      await page.locator('#card-field-previousUsd').fill('50');
      await page.locator('#save-card-operation').click();
      await expect(
        page.getByRole('heading', { name: 'Viajes Plus' }),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByRole('img', { name: 'Logo de Mastercard' }),
      ).toBeVisible();
      await page
        .getByRole('button', { name: 'Ver detalles de Viajes Plus' })
        .click();
      await expect(page.getByText(/US\$ 150\.00/)).toBeVisible();
      await expect(page.getByText('US$ 50.00', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Cerrar' }).click();
      await expect(page.getByText(/Mastercard.*0007/)).toBeVisible();
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const colorScheme of ['dark', 'light'] as const) {
          await page.emulateMedia({ colorScheme });
          await expect(
            page.getByRole('button', { name: 'Ver detalles de Viajes Plus' }),
          ).toBeVisible();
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
      await page.goto('/transactions');
      await page
        .getByRole('button', { name: 'Más acciones de movimientos' })
        .click();
      await page
        .getByRole('menuitem', { name: 'Registrar compra con tarjeta' })
        .click();
      await expect(page.locator('#card-field-card')).toContainText(
        'Viajes Plus',
      );
      await page.locator('#card-field-original').fill('100');
      await page.locator('#save-card-operation').click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.goto('/cards');
      await page
        .getByRole('link', { name: 'Ver historial de Viajes Plus' })
        .click();
      await expect(
        page
          .getByRole('region', { name: 'Compras del período' })
          .getByText('C$ 100.00'),
      ).toBeVisible();
      await page.getByRole('link', { name: 'Estados de cuenta' }).click();
      await expect(
        page.getByRole('region', { name: 'Período de corte' }),
      ).toBeVisible();
      await page
        .getByRole('heading', { name: 'Viajes Plus' })
        .locator('..')
        .getByRole('link', { name: 'Tarjetas', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Ver detalles de Viajes Plus' })
        .click();
      await page
        .getByRole('button', { name: 'Eliminar tarjeta', exact: true })
        .click();
      await page.getByRole('button', { name: 'Confirmar eliminación' }).click();
      await expect(
        page.getByRole('button', { name: 'Ver Viajes Plus eliminada' }),
      ).toBeVisible();
      await page
        .getByRole('button', { name: 'Ver Viajes Plus eliminada' })
        .click();
      await page.getByRole('button', { name: 'Restaurar tarjeta' }).click();
      await expect(
        page.getByRole('button', { name: 'Ver detalles de Viajes Plus' }),
      ).toBeVisible();
    } finally {
      const { error } = await admin.deleteUser(data.user.id);
      if (error) throw Error('Failed to clean up local fixture');
    }
  });
});
