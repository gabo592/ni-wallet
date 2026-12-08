const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const configuredUrl =
  process.env.SITE_URL ||
  (productionDomain ? `https://${productionDomain}` : undefined);
const url = configuredUrl ? new URL(configuredUrl).origin : undefined;

export const site = {
  name: 'Ni Wallet',
  title: 'Ni Wallet | Gestión de finanzas personales',
  description:
    'Organiza tus finanzas personales con Ni Wallet: lleva el control de tus ingresos y gastos, planifica tu presupuesto y avanza hacia tus metas de ahorro.',
  themeColor: '#32ad57',
  url,
  indexable:
    Boolean(url) &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production'),
};
