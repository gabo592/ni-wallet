const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const configuredUrl =
  process.env.SITE_URL ||
  (productionDomain ? `https://${productionDomain}` : undefined);
const parsedUrl = configuredUrl ? new URL(configuredUrl) : undefined;
if (
  parsedUrl &&
  parsedUrl.protocol !== 'https:' &&
  parsedUrl.protocol !== 'http:'
) {
  throw new Error('The site URL must use HTTP or HTTPS.');
}
const url = parsedUrl?.origin;

export const site = {
  name: 'Ni Wallet',
  title: 'Ni Wallet | Gestión de finanzas personales',
  description:
    'Organiza tus finanzas personales con Ni Wallet: lleva el control de tus ingresos y gastos, planifica tu presupuesto y avanza hacia tus metas de ahorro.',
  themeColor: '#ffffff',
  darkThemeColor: '#171717',
  url,
  indexable:
    Boolean(url) &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production'),
};
