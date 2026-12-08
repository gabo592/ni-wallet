import { test, expect } from '@playwright/test';

test.describe('PWA', () => {
  test('serves metadata and installation resources', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(
      'Ni Wallet | Gestión de finanzas personales',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      /manifest.webmanifest/,
    );
    const response = await request.get('/manifest.webmanifest');
    expect(response.ok()).toBe(true);
    const manifest = await response.json();
    expect(manifest.display).toBe('standalone');
    for (const icon of manifest.icons)
      expect((await request.get(icon.src)).ok()).toBe(true);
    const sw = await request.get('/sw.js');
    expect(sw.headers()['cache-control']).toContain('no-store');
  });

  test('shows the offline page and allows recovery when connectivity returns', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve) =>
          navigator.serviceWorker.addEventListener(
            'controllerchange',
            () => resolve(),
            { once: true },
          ),
        );
      }
    });
    await context.setOffline(true);
    await page.goto('/?offline-check=1');
    await expect(
      page.getByRole('heading', { name: 'Estás sin conexión' }),
    ).toBeVisible();
    await context.setOffline(false);
    await page.getByRole('link', { name: 'Volver a intentar' }).click();
    await expect(
      page.getByRole('button', { name: 'Toggle theme' }),
    ).toBeVisible();
  });
});
