import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

test.use({ trace: 'off' });
test.describe('Movements with local Supabase', () => {
  test.skip(
    process.env.LOCAL_MOVEMENTS_E2E !== '1',
    'Requires a local build and isolated Auth fixtures',
  );
  test('serializes concurrent debits and preserves converted amounts', async ({
    page,
  }) => {
    test.setTimeout(120000);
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
      const db = createClient(
        url,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } },
      );
      const login = await db.auth.signInWithPassword({ email, password });
      if (login.error) throw Error('Local login failed');
      const account = crypto.randomUUID();
      const { error: failure } = await db.from('accounts').insert({
        id: account,
        name: 'Efectivo',
        opening_cents: 10000,
        currency: 'NIO',
        icon: 'wallet',
        color: 'blue',
        kind: 'cash',
      });
      expect(failure).toBeNull();
      const { data: category } = await db
        .from('categories')
        .select('id')
        .eq('name', 'Alimentación')
        .single();
      const debit = () =>
        db.rpc('save_transaction', {
          p_id: crypto.randomUUID(),
          p_revision: 0,
          p_data: {
            account,
            category: category!.id,
            date: '2025-01-15',
            kind: 'expense',
            original: 7000,
            applied: 7000,
            currency: 'NIO',
            description: 'Compras',
          },
        });
      const outcomes = await Promise.all([debit(), debit()]);
      expect(outcomes.map((o) => o.error?.code ?? 'ok').sort()).toEqual([
        'PT402',
        'ok',
      ]);
      expect(
        (await db.from('account_balances').select('balance_cents').single())
          .data?.balance_cents,
      ).toBe('3000');
      await page.goto('/auth/login');
      await page.locator('#login-email').fill(email);
      await page.locator('#login-password').fill(password);
      await page.locator('#login-submit').click();
      await page.getByRole('link', { name: 'Movimientos' }).click();
      await page.locator('#movement-new').click();
      await page.locator('#movement-category').click();
      await page.getByRole('menuitem', { name: 'Alimentación' }).click();
      await page.locator('#movement-date').fill('2025-01-15');
      await page.locator('#movement-currency-USD').click();
      await page.locator('#movement-original').fill('0.50');
      if (process.env.VERIFY_BCN === '1')
        await expect(page.locator('#movement-rate')).toHaveValue('36.6243', {
          timeout: 15000,
        });
      await page.locator('#movement-applied').fill('18.25');
      await page.locator('#movement-description').fill('Café');
      await expect(page.locator('#movement-rate')).toHaveValue('36.5');
      await page.locator('#movement-submit').click();
      await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 20000 });
      await page.getByRole('tab', { name: 'Gastos' }).click();
      await expect(page.getByRole('tab', { name: 'Gastos' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await page.getByRole('button', { name: 'Filtros' }).click();
      await expect(
        page.getByRole('dialog', { name: 'Filtros de movimientos' }),
      ).toHaveAttribute('data-swipe-direction', 'right');
      await page.locator('#filter-day').fill('2025-01-15');
      await page.locator('#filter-search').fill('Café');
      await page.locator('#filter-apply').click();
      await expect(page.getByText(/1 movimiento ·/)).toBeVisible();
      await expect(page.getByText('Café', { exact: true })).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual({
        day: '2025-01-15',
        kind: 'expense',
        search: 'Café',
      });
      await page.reload();
      await page.setViewportSize({ width: 390, height: 880 });
      await page.getByRole('button', { name: 'Filtros' }).click();
      const mobileFilters = page.getByRole('dialog', {
        name: 'Filtros de movimientos',
      });
      await expect(mobileFilters).toHaveAttribute(
        'data-swipe-direction',
        'down',
      );
      await expect(
        mobileFilters.locator('[data-slot="drawer-swipe-handle"]'),
      ).toBeVisible();
      await expect(mobileFilters.getByLabel('Buscar')).toHaveValue('Café');
      await mobileFilters
        .getByRole('button', { name: 'Cerrar filtros' })
        .click();
      await page.goto('/transactions?month=2025-01');
      await expect(page.getByText('Café', { exact: true })).toBeVisible();
      await expect(page.getByText('− C$ 18.25')).toBeVisible();
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 880 });
        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme });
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
      await page.getByRole('button', { name: 'Editar Café' }).click();
      await expect(page.locator('#movement-applied')).toHaveValue('18.25');
      await expect(page.locator('#movement-rate')).toHaveValue('36.5');
      await page.locator('#movement-description').fill('Cena');
      await page.locator('#movement-submit').click();
      await page.getByRole('button', { name: 'Eliminar Cena' }).click();
      await page.locator('#movement-submit').click();
      await expect(page.getByText('Cena', { exact: true })).toHaveCount(0);
      await page.goto('/accounts');
      await expect(page.getByText('C$ 30.00').first()).toBeVisible();
    } finally {
      const { error } = await admin.deleteUser(data.user.id);
      if (error) throw Error('Failed to clean up local fixture');
    }
  });
});
