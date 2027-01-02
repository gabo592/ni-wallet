# Ni Wallet

Ni Wallet es una aplicación web instalable para administrar finanzas personales en córdobas (NIO) y dólares (USD). Las cuentas, los movimientos y los presupuestos son privados. El inicio muestra una pantalla de bienvenida y accesos a los módulos.

## Funcionalidades

| Módulo       | Qué puedes hacer                                                                                                                                                                                                                                                                                                                                                |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acceso       | Crear una cuenta, iniciar sesión y cerrar la sesión actual. Si el registro requiere confirmación de correo, la app informa el siguiente paso.                                                                                                                                                                                                                   |
| Mi perfil    | Consultar el correo y la información de registro. Editar el nombre opcional y subir, reemplazar o quitar una foto privada. El nombre admite hasta 80 caracteres y la foto admite JPG, PNG o WebP de hasta 2 MB.                                                                                                                                                 |
| Cuentas      | Crear cuentas en NIO o USD, editar sus datos, ocultar importes en la vista, archivar y restaurar. Las archivadas conservan el historial y quedan fuera de los totales activos.                                                                                                                                                                                  |
| Categorías   | Organizar ingresos y gastos con nombres, iconos y colores. Cada usuario parte de cinco categorías de gasto y tres de ingreso y puede crear, editar, archivar o restaurar categorías. El tipo permanece fijo. Los nombres admiten hasta 60 caracteres y son únicos por tipo e insensibles a mayúsculas, incluidas las categorías archivadas.                     |
| Movimientos  | Registrar ingresos y gastos de cuentas, compras y pagos de tarjetas. Consultar el historial mensual y filtrar por fecha, cuenta, categoría, tipo o búsqueda. La lista tiene 25 filas por página y los totales abarcan toda la selección por moneda.                                                                                                             |
| Tarjetas     | Registrar una tarjeta de crédito con nombre, red y últimos cuatro dígitos opcionales. Consultar compras, pagos, deuda en ambas monedas y crédito disponible. Configurar por separado los días de corte y pago. Las tarjetas eliminadas se pueden restaurar y conservan su historial. Las tarjetas de débito se gestionan mediante la cuenta bancaria vinculada. |
| Presupuestos | Crear, cambiar o quitar un límite por mes calendario, categoría de gasto y moneda contabilizada. Se pueden ajustar los presupuestos existentes de categorías archivadas.                                                                                                                                                                                        |

La interfaz ofrece temas del sistema, claro y oscuro. Se puede instalar desde navegadores compatibles. Cuando se pierde la conexión, la versión de producción muestra una pantalla informativa. Para gestionar datos financieros se necesita conexión.

## Reglas financieras

### Saldos y movimientos

- Cada cuenta tiene una única moneda fija. El saldo inicial admite de 0 a 999.999.999.999,99 en esa moneda y queda fuera de los ingresos. El saldo disponible incorpora los movimientos contabilizados.
- Un gasto puede consumir todo el saldo disponible. Se rechaza si deja un saldo negativo, incluso ante solicitudes simultáneas. Si dos gastos de C$ 70 compiten por un saldo de C$ 100, solo se registra uno y quedan C$ 30. Un rechazo deja el saldo y el historial intactos.
- Los movimientos nuevos requieren una cuenta activa y una categoría compatible. Un movimiento existente puede conservar su categoría archivada. Para editar movimientos de una cuenta archivada primero hay que restaurarla. Al mover una entrada a otra cuenta se conserva la moneda contabilizada. Los cambios financieros requieren confirmación y las eliminaciones son lógicas.
- Las fechas son días calendario en la zona horaria del perfil. No se aceptan fechas futuras. Al crear, editar o eliminar movimientos con efecto retroactivo se comprueban los cierres diarios de todas las cuentas afectadas.

### Monedas y tipos de cambio

- Un movimiento conserva el importe original, el importe realmente contabilizado, la tasa efectiva, su origen y, si existe, la referencia del [Banco Central de Nicaragua](https://www.bcn.gob.ni/descripcion-del-servicio) para la fecha. Los importes de movimientos admiten hasta doce dígitos enteros y dos decimales.
- Las conversiones usan córdobas por dólar y redondean al centavo más cercano, con los medios centavos hacia arriba, una sola vez. Si se conoce el importe realmente contabilizado, ese valor prevalece y se deriva la tasa efectiva de ambos importes. Si la referencia del BCN no está disponible, se puede ingresar la tasa manualmente. Los movimientos en la misma moneda no necesitan conversión.
- Los totales se agrupan por moneda. Cambiar la moneda predeterminada del perfil afecta las preferencias para nuevos registros y reportes, y conserva los importes históricos. Los perfiles nuevos parten de NIO, `es-NI` y `America/Managua`.
- Se conserva el historial de transferencias. Las transferencias nuevas están deshabilitadas. Una transferencia entre monedas conserva el débito y el crédito reales. Por ejemplo, C$ 365 enviados y US$ 10 recibidos equivalen a C$ 36,50 por dólar. La tasa redondeada nunca sustituye a los importes registrados.

### Tarjetas y presupuestos

- Las tarjetas de crédito comparten un límite entre sus deudas en NIO y USD. El historial de compras permite consultar la semana, el mes o un intervalo personalizado inclusivo. Los ciclos estimados usan el día de corte configurado y excluyen el corte inicial e incluyen el final. El próximo corte o pago incluye hoy si corresponde. En meses cortos se usa el último día sin cambiar la configuración.
- El saldo actual informado y la deuda del corte anterior son referencias manuales por moneda. La deuda del corte anterior ya está incluida en el saldo actual informado. La deuda contable, el crédito disponible y los gastos se calculan a partir de las operaciones contabilizadas.
- Los presupuestos cuentan gastos de cuentas y compras de tarjetas en su moneda contabilizada. Excluyen ingresos, pagos de tarjetas, transferencias y gastos eliminados. El mes predeterminado sigue la zona horaria del perfil.

## Pendiente

Quedan pendientes los reportes, el panel financiero, las operaciones programadas, la recuperación de contraseña y la ruta de retorno para confirmación por correo.

## Desarrollo local

Usa Node.js 24.15 o posterior compatible y la versión de pnpm declarada en [package.json](package.json). Crea `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` del mismo entorno Supabase. Aplica las [migraciones](supabase/migrations) en el entorno que corresponda antes de usar la aplicación.

```sh
pnpm install
pnpm dev
```

Las instrucciones para contribuir y verificar cambios están en [AGENTS.md](AGENTS.md).

## Recursos gráficos

Los iconos de las redes de tarjetas provienen de TheSVG. [Visa](https://thesvg.org/icons/visa/default.svg), [Mastercard](https://thesvg.org/icons/mastercard/default.svg), [American Express](https://thesvg.org/icons/american-express/default.svg), [Diners Club](https://thesvg.org/icons/diners-club/default.svg) y [Discover](https://thesvg.org/icons/discover/default.svg).
