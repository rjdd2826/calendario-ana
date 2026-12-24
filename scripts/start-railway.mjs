// Servidor de producción (Render/Railway): corre el Worker ya compilado con Miniflare.
// `wrangler dev` hacía lo mismo pero con recarga, esbuild y observabilidad encima:
// pasaba de 512 MB y Render lo mataba por memoria.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Log, LogLevel, Miniflare, convertV4MiniflareOptions } from 'miniflare';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const worker = `${raiz}build-worker/worker.js`;
if (!existsSync(worker)) throw new Error('Falta build-worker/worker.js: ejecuta "npm run build:worker".');

// Las mismas rutas y nombres que usaba `wrangler dev --persist-to /data/wrangler`,
// para que un volumen existente siga sirviendo.
const datos = `${process.env.DATA_DIR || '/data/wrangler'}/v3`;

// El motor acumula basura de cada visita hasta pasar de 512 MB si no se le pide limpiar seguido.
process.env.MINIFLARE_WORKERD_V8_FLAGS ??= '--max-semi-space-size=1 --gc-global';

const mf = new Miniflare(convertV4MiniflareOptions({
  host: '0.0.0.0',
  port: Number(process.env.PORT || 8788),
  log: new Log(LogLevel.WARN),
  cf: false,
  resourcePersistencePath: datos,
  workers: [{
    name: 'adviento-ana',
    modules: [{ type: 'ESModule', path: worker }],
    modulesRoot: `${raiz}build-worker`,
    compatibilityDate: '2026-11-30',
    d1Databases: { DB: 'DB' },
    r2Buckets: { MEDIA: 'adviento-ana-media' },
    durableObjects: { CASITA: { className: 'CasitaSala', useSQLite: true } },
    assets: {
      directory: `${raiz}dist`,
      binding: 'ASSETS',
      routerConfig: {
        has_user_worker: true,
        static_routing: { asset_worker: [], user_worker: ['/api/*', '/admin', '/admin.html', '/preview'] },
      },
      assetConfig: {
        html_handling: 'none',
        not_found_handling: 'none',
        compatibility_date: '2026-11-30',
        headers: {
          version: 2,
          rules: {
            '/*': {
              set: {
                'X-Content-Type-Options': 'nosniff',
                'Referrer-Policy': 'no-referrer',
                'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
              },
            },
          },
        },
      },
    },
  }],
}));

await mf.ready;
console.log(`Calendario listo en el puerto ${process.env.PORT || 8788}`);

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { mf.dispose().finally(() => process.exit(0)); });
