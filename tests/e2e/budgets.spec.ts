import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';

test.use({ trace: 'off' });
test.describe('Budgets with local Supabase', () => {
  test.skip(
    process.env.LOCAL_BUDGETS_E2E !== '1',
    'Requires a local build and isolated Auth fixtures',
  );

  test('creates and edits a budget using posted purchases and excluding card payments', async ({
    page,
  }) => {
    const url = 'http://127.0.0.1:54321';
    const adminKey = process.env.LOCAL_SUPABASE_TEST_KEY;
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (process.env.NEXT_PUBLIC_SUPABASE_URL !== url || !adminKey || !publicKey)
      throw Error('Expected local Supabase configuration');
    const auth = { persistSession: false, autoRefreshToken: false };
    const admin = createClient<Database>(url, adminKey, { auth }).auth.admin;
    const email = crypto.randomUUID() + '@example.test';
    const password = crypto.randomUUID() + 'Ab1!';
    const { data } = await admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (!data.user) throw Error('Could not create a local fixture');

    try {
      const db = createClient<Database>(url, publicKey, { auth });
      expect(
        (await db.auth.signInWithPassword({ email, password })).error?.code,
      ).toBeUndefined();
      const category = await db
        .from('categories')
        .select('id')
        .eq('name', 'Alimentación')
        .single();
      if (!category.data) throw Error('Missing local expense category');

      const account = crypto.randomUUID();
      const card = crypto.randomUUID();
      expect(
        (
          await db.from('accounts').insert({
            id: account,
            name: 'Cuenta de prueba',
            kind: 'cash',
            currency: 'NIO',
            icon: 'wallet',
            color: 'green',
            opening_cents: 100000,
          })
        ).error?.code,
      ).toBeUndefined();
      expect(
        (
          await db.from('credit_cards').insert({
            id: card,
            name: 'Tarjeta de prueba',
            brand: 'visa',
            currency: 'USD',
            limit_cents: 300000,
          })
        ).error?.code,
      ).toBeUndefined();

      expect(
        (
          await db.rpc('save_transaction', {
            p_id: crypto.randomUUID(),
            p_revision: 0,
            p_data: {
              account,
              category: category.data.id,
              kind: 'expense',
              date: '2025-01-01',
              currency: 'NIO',
              original: 1000,
              applied: 1000,
              description: 'Comida',
            },
          })
        ).error?.code,
      ).toBeUndefined();
      expect(
        (
          await db.rpc('post_card_operation', {
            entry: {
              id: crypto.randomUUID(),
              card,
              category: category.data.id,
              kind: 'purchase',
              date: '2025-01-15',
              description: 'Compra de prueba',
              originalCurrency: 'USD',
              postedCurrency: 'NIO',
              original: 1000,
              posted: 36500,
            },
          })
        ).error?.code,
      ).toBeUndefined();
      expect(
        (
          await db.rpc('post_card_operation', {
            entry: {
              id: crypto.randomUUID(),
              card,
              origin: account,
              kind: 'payment',
              date: '2025-01-16',
              description: 'Pago de prueba',
              originalCurrency: 'NIO',
              postedCurrency: 'NIO',
              original: 5000,
              posted: 5000,
            },
          })
        ).error?.code,
      ).toBeUndefined();

      await page.goto('/auth/login');
      await page.locator('#login-email').fill(email);
      await page.locator('#login-password').fill(password);
      await page.locator('#login-submit').click();
      await expect(
        page.getByRole('link', { name: 'Presupuestos' }),
      ).toBeVisible();
      await page.goto('/budgets?month=2025-01');
      await page.getByRole('button', { name: 'Nuevo presupuesto' }).click();
      const dialog = page.getByRole('dialog', { name: 'Nuevo presupuesto' });
      await dialog.getByRole('combobox', { name: /Categoría/ }).click();
      await page.getByRole('option', { name: 'Alimentación' }).click();
      await dialog.getByLabel(/Límite mensual/).fill('500');
      await dialog.getByRole('button', { name: 'Guardar presupuesto' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByText('C$ 375.00')).toBeVisible();
      await expect(page.getByText('C$ 125.00')).toBeVisible();

      await page
        .getByRole('button', {
          name: 'Editar presupuesto de Alimentación en NIO',
        })
        .click();
      await page.getByLabel(/Límite mensual/).fill('300');
      await page.getByRole('button', { name: 'Guardar presupuesto' }).click();
      await expect(page.getByText('Excedido por')).toBeVisible();
      await expect(page.getByText('C$ 75.00')).toBeVisible();
      await page.reload();
      await expect(page.getByText('C$ 75.00')).toBeVisible();

      await page.getByRole('button', { name: 'Abrir selector de mes' }).click();
      const picker = page.getByRole('dialog', { name: 'Selector de mes' });
      await picker.getByRole('combobox', { name: 'Mes' }).click();
      await page.getByRole('option', { name: 'febrero' }).click();
      await picker
        .getByRole('button', { name: 'Elegir mes', exact: true })
        .click();
      await page.getByRole('button', { name: 'Ver mes' }).click();
      await expect(page).toHaveURL(/month=2025-02/);
      await expect(page.getByText(/Agrega un presupuesto/)).toBeVisible();

      await page.goto('/budgets?month=2025-01');
      const remove = page.getByRole('button', {
        name: 'Eliminar presupuesto de Alimentación en NIO',
      });
      await remove.click();
      const confirmation = page.getByRole('dialog', {
        name: 'Eliminar presupuesto',
      });
      await confirmation.getByRole('button', { name: 'Cancelar' }).click();
      await expect(page.getByText('C$ 375.00')).toBeVisible();
      await remove.click();
      await confirmation
        .getByRole('button', { name: 'Eliminar presupuesto', exact: true })
        .click();
      await expect(page.getByText(/Agrega un presupuesto/)).toBeVisible();
      expect(
        (await db.from('card_operations').select('kind')).data,
      ).toHaveLength(2);
      expect((await db.from('transactions').select('id')).data).toHaveLength(1);
    } finally {
      const { error } = await admin.deleteUser(data.user.id);
      if (error) throw Error('Failed to clean up local fixture');
    }
  });
});
