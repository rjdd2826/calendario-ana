# Calendario de Adviento para Ana

Calendario web de 24 regalos para diciembre de 2026. Abre directamente sin contraseña; consulta la fecha del servidor en la zona horaria de Bogotá.

## Ejecutar en Windows

Necesitas Node.js 24.22 o posterior y npm.

1. Abre PowerShell en esta carpeta.
2. Ejecuta `npm install`.
3. Ejecuta `npm run dev`.
4. Abre [http://127.0.0.1:8788](http://127.0.0.1:8788).

El servidor local crea una base D1 y un bucket R2 locales.

## Preparar Cloudflare

1. Inicia sesión con `npx wrangler login`.
2. Crea una base D1 llamada `adviento-ana-db` y un bucket R2 llamado `adviento-ana-media`.
3. Copia el ID de D1 a `wrangler.jsonc` como `database_id`.
4. Ejecuta `npm run build` para comprobar el paquete y `npm run deploy` para desplegar.

El primer acceso crea las tablas y carga los 24 regalos de muestra. Los cambios posteriores se guardan en D1. Para reiniciar un calendario de prueba, borra las tablas de la base D1 local; en producción conserva una copia antes de hacerlo.

## Desplegar el prototipo en Railway

El repositorio incluye un Dockerfile y configuración Railway. Conecta el repositorio GitHub en Railway y crea un volumen montado en `/data` para conservar la base local y los archivos multimedia al reiniciar el servicio.

Railway ejecuta Wrangler con sus recursos locales persistidos en el volumen; esta configuración sirve para una demostración pequeña. Para producción con mayor disponibilidad, cambia el almacenamiento de Wrangler local por una base de datos y almacenamiento de objetos administrados.

## Administración

El panel de edición está desactivado en la versión pública. `/admin` vuelve al calendario.

El regalo del día 17 incluye una película interactiva de dos minutos con música (`public/audio/dia-17-pelicula.mp3`), subtítulos y cuatro fotos locales en `public/images/day-17/`. La película empieza solo cuando Ana toca reproducir; puede pausarla, silenciarla o volver a verla.

El modo de vista previa se abre desde el estudio y no registra progreso ni respuestas. Las respuestas enviadas aparecen en el panel. Exportar e importar conserva regalos, configuración, progreso, respuestas y archivos de hasta 20 MB combinados.

## El día 25

El 25 de diciembre aparece una puerta que no está entre los 24 regalos (`src/regalo25.ts`). Abre la casita rosada en 3D (`src/casita/`), donde Ana y Ricardo se encuentran en vivo.

- Ana entra por el calendario. Ricardo entra con `/?day=25&soy=ricardo`.
- Para ensayar antes de la fecha: `/?day=25&preview=1` y `/?day=25&preview=1&soy=ricardo`. El ensayo usa una sala aparte.
- La sala es un Durable Object en memoria (`src/casita-sala.ts`): no guarda nada y no depende de la base de datos.

## Validaciones

```powershell
npm run typecheck
npm test
npm run build
```

Los regalos que ya se descargaron se pueden volver a abrir sin conexión en el mismo navegador. Para abrir uno nuevo, validar su fecha, cargar fotos o enviar respuestas se requiere internet. El Service Worker guarda únicamente la página y las sorpresas abiertas previamente.
