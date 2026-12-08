# Ni Wallet

Aplicación web de gestión de finanzas personales construida con Next.js y React.

## Desarrollo

```bash
pnpm install
pnpm dev
```

## Arquitectura

El proyecto usa módulos por funcionalidad con capas internas ligeras. `app` compone rutas, `features` contiene funcionalidades, `components` reúne UI compartida y `lib` contiene infraestructura. La portada está en `app/(public)/page.tsx`; su URL sigue siendo `/` y conserva el selector de tema. Los proveedores de cliente están centralizados en `app/providers.tsx`.

Consulta [AGENTS.md](./AGENTS.md) para las decisiones técnicas y reglas de dependencias, [features/README.md](./features/README.md) para crear módulos y [supabase/README.md](./supabase/README.md) para las convenciones del backend. ESLint detecta imports mediante alias que invierten las dependencias entre infraestructura/UI y módulos/rutas.

### Conexión con Supabase

1. Copia `.env.example` a `.env.local`.
2. Configura `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` desde el proyecto Supabase. Configúralas también en Vercel antes de compilar.
3. Usa `lib/supabase/server.ts` en servidor y `lib/supabase/client.ts` en navegador. La configuración se comprueba al crear un cliente, por lo que la portada funciona sin credenciales.

`lib/auth/session.ts` verifica el usuario con `getUser()` y `requireUser()` rechaza operaciones sin sesión. El proxy renueva cookies para `/dashboard` y `/auth`; amplía su matcher al implementar otras rutas que usen sesión. Los helpers no sustituyen la autorización por recurso ni RLS.

Esta base no incluye formularios de acceso, callback, dashboard, conexión remota ni esquema financiero. Al definir el esquema, versiona las migraciones y genera `types/database.ts` antes de crear consultas de negocio. No se han probado sesiones remotas ni políticas RLS.

## Metadata y SEO

La identidad y descripción se centralizan en `lib/site.ts`. El layout incluye títulos, Open Graph, tarjetas de Twitter, íconos de navegador y Apple, idioma español y color del tema.

En Vercel se utiliza automáticamente `VERCEL_PROJECT_PRODUCTION_URL` para canonical, imágenes sociales y sitemap. Actualmente el dominio público es `https://ni-wallet.vercel.app`. Esta variable selecciona un dominio propio de producción cuando existe, o el dominio `vercel.app` del proyecto. No se usa la URL temporal de cada deployment. Mantén habilitada la opción de Vercel que expone las variables de sistema.

Si necesitas elegir explícitamente un dominio, configura `SITE_URL` con su origen completo (por ejemplo, `https://tu-dominio.com`) **antes de compilar**. Tiene prioridad sobre la detección de Vercel. Al cambiar de dominio, elimina o actualiza esa variable si la habías definido y realiza un nuevo despliegue.

Los despliegues Preview y Development de Vercel emiten `noindex`, robots bloqueado y sitemap vacío, incluso si conocen el dominio de producción. En local sucede lo mismo si no defines `SITE_URL`. En Production se permite indexar cuando hay un dominio disponible.

La portada todavía solo contiene el selector de tema; agrega contenido público antes de trabajar el posicionamiento. Al crear más páginas públicas, agrega sus URLs al sitemap y define su canonical propio. Las futuras páginas de cuentas y movimientos necesitan autenticación y metadata `noindex`; robots.txt no restringe el acceso a datos.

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

Requiere Node.js 24.15 o posterior compatible con Vitest 5/jsdom 31; se validó con Node 24. Los tests se ubican en `tests/` junto al archivo fuente y conservan su nombre y extensión: `button.tsx` → `tests/button.test.tsx`. No se agrupan archivos fuente distintos en una misma suite. Las convenciones completas están en `AGENTS.md`.

| Comando                | Función                                                |
| ---------------------- | ------------------------------------------------------ |
| `pnpm test`            | Ejecutar pruebas unitarias y de componentes una vez    |
| `pnpm test:watch`      | Ejecutar Vitest en modo observación                    |
| `pnpm test:coverage`   | Ejecutar pruebas y exigir cobertura mínima del 90%     |
| `pnpm test:e2e`        | Compilar y ejecutar pruebas E2E en Chromium            |
| `pnpm test:e2e:ui`     | Compilar y abrir la interfaz interactiva de Playwright |
| `pnpm test:e2e:report` | Abrir el último reporte E2E                            |
| `pnpm format`          | Formatear el proyecto con Prettier                     |
| `pnpm format:check`    | Comprobar formato sin modificar archivos               |

La cobertura mide líneas, sentencias, funciones y ramas con V8, con mínimo del **90% en cada métrica** y objetivo del 100%. Se incluyen los fuentes de `app`, `components`, `features`, `lib`, `proxy.ts` y `public/sw.js`, aunque no tengan tests. Los tests y declaraciones de tipos se excluyen. La configuración de herramientas, assets y tipos generados quedan fuera del código ejecutable de aplicación medido. El reporte visual está en `coverage/index.html`; LCOV en `coverage/lcov.info` y el resumen en `coverage/coverage-summary.json`. Las pruebas del worker están en `public/tests/sw.test.js` para respetar la ubicación junto al fuente; `.vercelignore` evita subirlas como assets al desplegar en Vercel.

Los mocks de Supabase prueban la coordinación de clientes y sesiones, no la autenticación remota ni RLS. Cuando exista el esquema, las políticas y RPC se probarán contra Supabase local. Los Server Components asíncronos se verifican mediante E2E; Vitest no los renderiza directamente. No hay componentes asíncronos en la suite actual.

Antes del primer E2E instala el navegador:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright inicia producción en `http://127.0.0.1:3100` y cierra el servidor al terminar. El puerto debe estar libre; no reutiliza otro proceso. Las pruebas cubren cambio automático/manual de tema, persistencia, manifest y navegación offline. Compilar requiere descargar las fuentes de Google que usa el proyecto. En Linux/CI puede ser necesario `pnpm exec playwright install --with-deps chromium`.

Prettier lee `.editorconfig` para indentación y otras propiedades compatibles. Como `quote_type` no es una propiedad interpretada por Prettier, `.prettierrc.json` aplica comillas simples a TS/TSX/MTS y conserva los saltos manuales de los párrafos Markdown. `.prettierignore` omite dependencias, artefactos, lockfile, archivos generados y variables de entorno.

```bash
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm build
pnpm format:check
```
