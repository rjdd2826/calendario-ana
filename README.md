# Calendario de Adviento para Ana

Aplicación privada con 24 regalos para diciembre de 2026. Usa Workers, D1 y R2; el calendario consulta la fecha del servidor en la zona horaria de Bogotá. Incluye el estudio en `/admin`, vista previa, respuestas, biblioteca privada y modo PWA.

## Ejecutar en Windows

Necesitas Node.js 24.22 o posterior y npm.

1. Abre PowerShell en esta carpeta.
2. Ejecuta `npm install`.
3. Ejecuta `npm run secrets:local` y guarda en privado las dos claves que muestra. La clave de Ana sirve para el calendario y la de administrador para `/admin`.
4. Ejecuta `npm run dev`.
5. Abre [http://127.0.0.1:8788](http://127.0.0.1:8788) o [http://127.0.0.1:8788/admin](http://127.0.0.1:8788/admin).

El servidor local crea una base D1 y un bucket R2 locales. Las claves se guardan con hash en `.dev.vars`; no compartas ese archivo.

## Preparar Cloudflare

1. Inicia sesión con `npx wrangler login`.
2. Crea una base D1 llamada `adviento-ana-db` y un bucket R2 llamado `adviento-ana-media`.
3. Copia el ID de D1 a `wrangler.jsonc` como `database_id`.
4. Ejecuta `npx wrangler secret put GUEST_PASSWORD_HASH`, `npx wrangler secret put ADMIN_PASSWORD_HASH` y `npx wrangler secret put SESSION_SECRET`. Para obtener hashes compatibles, usa el script `scripts/make-secrets.mjs` localmente y copia solo los valores hash desde `.dev.vars`. Cambia el script para imprimirlos si quieres configurar secretos remotos; nunca publiques las claves en el frontend.
5. Ejecuta `npm run build` para comprobar el paquete y `npm run deploy` para desplegar.

El primer acceso crea las tablas y carga los 24 regalos de muestra. Los cambios posteriores se guardan en D1. Para reiniciar un calendario de prueba, borra las tablas de la base D1 local; en producción conserva una copia antes de hacerlo.

## Desplegar el prototipo en Railway

El repositorio incluye un Dockerfile y configuración Railway. Conecta el repositorio GitHub en Railway y crea un volumen montado en `/data` para conservar la base local y los archivos multimedia al reiniciar el servicio.

Configura estas variables privadas en Railway:

- `GUEST_PASSWORD_HASH`
- `ADMIN_PASSWORD_HASH`
- `SESSION_SECRET` (opcional; Railway genera una al iniciar si se omite)

Para generar claves y hashes localmente ejecuta `npm run secrets:local`; copia solo los valores hash de `.dev.vars` a las variables de Railway. Guarda las claves de Ana y administrador en privado. No subas `.dev.vars` a GitHub.

Railway ejecuta Wrangler con sus recursos locales persistidos en el volumen; esta configuración sirve para una demostración pequeña. Para producción con mayor disponibilidad, cambia el almacenamiento de Wrangler local por una base de datos y almacenamiento de objetos administrados.

## Administración

Entra a `/admin` con la clave del administrador. El editor deja cambiar textos, fechas, tema, portada, agregar bloques, moverlos con arrastrar y soltar, guardar borradores automáticamente, duplicar días y publicar. Las fotos se convierten a WebP en el navegador cuando es posible. La biblioteca acepta imágenes, audio y video de hasta 12 MB.

El modo de vista previa se abre desde el estudio y no registra progreso ni respuestas. Las respuestas enviadas aparecen en el panel. Exportar e importar conserva regalos, configuración, progreso, respuestas y archivos de hasta 20 MB combinados.

## Validaciones

```powershell
npm run typecheck
npm test
npm run build
```

Los regalos que ya se descargaron se pueden volver a abrir sin conexión en el mismo navegador. Para abrir uno nuevo, validar su fecha, cargar fotos o enviar respuestas se requiere internet. El Service Worker guarda únicamente la página y las sorpresas abiertas previamente.
