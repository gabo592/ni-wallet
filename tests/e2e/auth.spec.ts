import { test, expect } from '@playwright/test';

test.describe('Route access', () => {
  test('validates login fields without contacting Auth', async ({ page }) => {
    await page.goto('/auth/login');
    await page.locator('#login-submit').click();
    await expect(page.locator('#login-email-error')).toBeVisible();
    await expect(page.locator('#login-password-error')).toBeVisible();
    await expect(
      page.locator('[data-testid="login-feedback"]'),
    ).toHaveAttribute('data-type', 'error');
    await expect(page).toHaveURL('/auth/login');
  });

  for (const privateRoute of [
    '/',
    '/profile',
    '/accounts',
    '/categories',
    '/transactions',
  ]) {
    test(`redirects unauthenticated visitors from ${privateRoute} to login`, async ({
      page,
    }) => {
      await page.goto(privateRoute);
      await expect(page).toHaveURL('/auth/login');
      await expect(page.locator('[data-test-id="login-screen"]')).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        /noindex/,
      );
    });
  }

  test('keeps auth public and infrastructure outside the login redirect', async ({
    request,
  }) => {
    expect(
      (await request.get('/auth/login', { maxRedirects: 0 })).status(),
    ).toBe(200);
    for (const path of [
      '/_vercel/insights/script.js',
      '/_vercel/speed-insights/script.js',
      '/sw.js',
      '/manifest.webmanifest',
      '/offline.html',
    ]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.headers().location).toBeUndefined();
      expect(response.status()).not.toBe(307);
    }
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(
      '<loc>',
    );
  });
});

test.describe('Registration', () => {
  test('validates on blur and shows an error toast on submit', async ({
    page,
  }) => {
    await page.goto('/auth/register');
    await page.locator('#register-name').click();
    await page.locator('#register-email').click();
    await expect(page.locator('#register-name-error')).toBeVisible();
    await page.locator('#register-email').fill('invalid');
    await expect(page.locator('#register-email-error')).toHaveCount(0);
    await page.locator('#register-password').click();
    await expect(page.locator('#register-email-error')).toBeVisible();
    await page.locator('#register-email').fill('ana@example.com');
    await expect(page.locator('#register-email-error')).toBeVisible();
    await page.locator('#register-password').click();
    await expect(page.locator('#register-email-error')).toHaveCount(0);
    await page.locator('#register-submit').click();
    const toast = page.locator('[data-testid="register-feedback"]');
    await expect(toast).toHaveAttribute('data-type', 'error');
    await expect(toast).toHaveAttribute('data-rich-colors', 'true');
  });

  test('navigates from login and rejects invalid registration without contacting Auth', async ({
    page,
  }) => {
    await page.goto('/auth/login');
    await page.locator('[data-test-id="login-register-button"]').click();
    await expect(page).toHaveURL('/auth/register');
    await expect(page).toHaveTitle('Crear cuenta | Ni Wallet');
    await page.locator('[data-test-id="register-name"]').fill('Ana');
    await page
      .locator('[data-test-id="register-email"]')
      .fill('ana@example.com');
    await page
      .locator('[data-test-id="register-password"]')
      .fill('password-123');
    await page
      .locator('[data-test-id="register-confirm-password"]')
      .fill('different-password');
    await page.locator('[data-test-id="register-submit"]').click();
    await expect(
      page.locator('[data-test-id="register-confirm-password-error"]'),
    ).toHaveText('Las contraseñas no coinciden');
    await page.locator('[data-test-id="register-login-link"]').click();
    await expect(page).toHaveURL('/auth/login');
  });

  for (const width of [390, 1440]) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`renders at ${width}px in ${colorScheme} mode`, async ({
        page,
      }, testInfo) => {
        await page.setViewportSize({
          width,
          height: width === 390 ? 844 : 1000,
        });
        await page.emulateMedia({ colorScheme });
        await page.goto('/auth/register');
        await expect(
          page.locator('[data-test-id="register-title"]'),
        ).toBeVisible();
        await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme));
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(() =>
            page.evaluate(() =>
              [...document.images].every(
                (image) => image.complete && image.naturalWidth > 0,
              ),
            ),
          )
          .toBe(true);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
        const fields = page.locator('#register-fields > [data-slot="field"]');
        const boxes = await fields.evaluateAll((elements) =>
          elements.map((element) => {
            const { x, y, width } = element.getBoundingClientRect();
            return { x, y, width };
          }),
        );
        expect(boxes).toHaveLength(4);
        if (width >= 1024) {
          expect(boxes[0].y).toBe(boxes[1].y);
          expect(boxes[0].x).toBeLessThan(boxes[1].x);
          expect(boxes[2].y).toBe(boxes[3].y);
          expect(boxes[2].x).toBeLessThan(boxes[3].x);
        } else {
          expect(boxes.every((box) => box.x === boxes[0].x)).toBe(true);
          expect(boxes[0].y).toBeLessThan(boxes[1].y);
        }
        await page.screenshot({
          path: testInfo.outputPath('registration.png'),
          fullPage: true,
        });
        await page.locator('[data-test-id="register-password-toggle"]').click();
        await expect(
          page.locator('[data-test-id="register-password"]'),
        ).toHaveAttribute('type', 'text');
        await expect(
          page.locator('[data-test-id="register-confirm-password"]'),
        ).toHaveAttribute('type', 'password');
        if (width >= 1024) {
          await fields.last().evaluate((element) => element.remove());
          const lastWidth = await fields
            .last()
            .evaluate((element) => element.getBoundingClientRect().width);
          const groupWidth = await page
            .locator('#register-fields')
            .evaluate((element) => element.getBoundingClientRect().width);
          expect(lastWidth).toBeCloseTo(groupWidth, 0);
        }
      });
    }
  }
});
