# Ni Wallet

Aplicación web de gestión de finanzas personales construida con Next.js y React.

## Desarrollo

```bash
pnpm install
pnpm dev
```

## Metadata y SEO

La identidad y descripción se centralizan en `lib/site.ts`. El layout incluye títulos, Open Graph, tarjetas de Twitter, íconos de navegador y Apple, idioma español y color del tema.

En Vercel se utiliza automáticamente `VERCEL_PROJECT_PRODUCTION_URL` para canonical, imágenes sociales y sitemap. Actualmente el dominio público es `https://ni-wallet.vercel.app`. Esta variable selecciona un dominio propio de producción cuando existe, o el dominio `vercel.app` del proyecto. No se usa la URL temporal de cada deployment. Mantén habilitada la opción de Vercel que expone las variables de sistema.

Si necesitas elegir explícitamente un dominio, configura `SITE_URL` con su origen completo (por ejemplo, `https://tu-dominio.com`) **antes de compilar**. Tiene prioridad sobre la detección de Vercel. Al cambiar de dominio, elimina o actualiza esa variable si la habías definido y realiza un nuevo despliegue.

Los despliegues Preview y Development de Vercel emiten `noindex`, robots bloqueado y sitemap vacío, incluso si conocen el dominio de producción. En local sucede lo mismo si no defines `SITE_URL`. En Production se permite indexar cuando hay un dominio disponible.

La portada todavía es la plantilla inicial de Next.js; sustituye su contenido antes de habilitar la indexación. Al crear más páginas públicas, agrega sus URLs al sitemap y define su canonical propio. Las futuras páginas de cuentas y movimientos necesitan autenticación y metadata `noindex`; robots.txt no restringe el acceso a datos.

## PWA

`app/manifest.ts` genera `/manifest.webmanifest`, enlazado automáticamente por Next.js. Incluye íconos de 192 y 512 px y una variante apta para máscaras, derivados del logo con margen seguro. `public/docs/manifest.json` conserva una copia compatible del manifest original; actualiza ambas si cambias la identidad. El browserconfig conserva sus rutas corregidas.

El service worker se registra solo en producción. Guarda únicamente `/offline.html` para mostrar un mensaje al navegar sin conexión. No permite gestionar finanzas offline ni almacena páginas, respuestas de API o movimientos.

Para verificar la instalación:

```bash
pnpm build
pnpm start
```

Abre localhost o un despliegue HTTPS. En DevTools → Application revisa Manifest, Service Workers y los íconos. Recarga una vez para que el worker controle la página, activa Offline e intenta navegar: debe aparecer la pantalla de desconexión. Vuelve a activar la red para reintentar. La opción de instalar depende del navegador; en iOS se usa Compartir → Agregar a inicio.

## Verificación

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```
