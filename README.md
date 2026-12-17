# Price Map · app de escritorio (PWA)

Precios $/m² de porcelanatos, cerámicas y SPC / LVT por tienda, marca y formato.
Se abre desde GitHub Pages, se instala en el escritorio desde Chrome o Edge y lee los datos publicados y cifrados en `datos/`.

## Novedades v1.0

- **Misma app, nueva casa.** El contenido, el diseño y la lógica de la herramienta no cambian. Se publica en GitHub Pages (repo `pm-r7k2`) y no queda indexada (`robots.txt`).
- **Datos cifrados.** La app ya no trae los datos adentro ni los lee en claro. Descarga `datos/*.enc.json` (AES-256-GCM, gzip), los descifra con la clave y los guarda en **IndexedDB**. En `localStorage` sólo quedan la clave y datos chicos, como respaldo.
- **Clave de acceso** `PMAP-XXXX-XXXX-XXXX-XXXX-XXXX`. Se pide una sola vez por equipo. Si hay clave guardada pero no hay datos, los baja sola y entra directo.
- **Control de acceso desde `datos/estado.json`.** Tiene:
  - vencimiento de la clave, con aviso previo;
  - máximo de días sin conexión;
  - rotación: la clave anterior sigue funcionando hasta su fecha;
  - bloqueo total: borra la clave y los datos de cada equipo al abrir.
- **Barra de ventana propia** (Window Controls Overlay). Muestra «Price Map v1.0 · Info al … | act. …» y el botón **Actualizar**. Se puede arrastrar para mover la ventana, y los controles de la app quedan debajo, nunca bajo los botones de la ventana.
- **Actualización automática al abrir**, y al volver a la ventana si pasó más de una hora.
- **Instalable** (manifest + service worker).
  - Red primero para la app; caché para íconos, fuentes y librerías.
  - `/datos/` nunca se cachea.
  - Caché con versión (`pricemap-v1.0`) y aviso «Hay una versión nueva · actualizar».
- **Tamaño de diseño.** Instalada, la ventana se abre en 1440 × 900 y centrada.
- **Configuración común publicada.** Colores, grupos de formato y criterios SPC llegan con los datos. Lo que cada uno cambie en Gestión queda en su PC. «Descargar configuración» genera el archivo que se publica para todos con el conversor.
- **Se quitaron** «Cargar bases» (ahora la carga la hace el conversor) y «Descargar HTML» (dejaba los datos sin cifrar). «Descargar base (Excel)» y «Descargar CSV» siguen.
- **Sin dependencias de internet** para la app: SheetJS y la fuente Libre Franklin van dentro del paquete.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La herramienta, con los cambios mínimos para la PWA |
| `pm.js`, `pm.css` | Capa PWA: clave, descifrado, IndexedDB, estado, barra de ventana, actualizar |
| `sw.js` | Service worker |
| `manifest.webmanifest`, `icons/` | Instalación |
| `fonts/`, `vendor/xlsx.full.min.js` | Fuente y SheetJS locales |
| `robots.txt`, `.nojekyll` | Sin indexación; Pages sirve todo tal cual |
| `datos/` | Lo escribe el conversor. No se sube a mano |

## Formato publicado (`datos/`)

```
estado.json          en claro: pub, datos_al, kid_actual, vence_actual, kid_anterior, vence_anterior,
                     aviso_dias, max_dias_sin_conexion, bloqueado, mensaje
llaves.json          la llave de los datos envuelta con cada clave aceptada (PBKDF2-SHA256 150.000, sal e IV aleatorios)
indice.enc.json      { fmt, pub, datos_al, relevamientos, archivos[] }
base.enc.json        { obs, gl, config }      ← última ola + glosario + configuración común
hist.enc.json        { hist, hsem }           ← histórico por link y serie semanal
rel/R01.enc.json …   { obs }                  ← olas anteriores
```

Cada `.enc.json` tiene esta forma: `{"v":1,"kid":"…","alg":"AES-256-GCM","kdf":"PBKDF2-SHA256","iter":150000,"gz":true,"iv":"…","ct":"…"}`.
Por dentro, las tablas tienen la misma forma que usaba la app (encabezados + filas), así que su lógica no cambió.

## Pruebas v1.0

Hay 41 controles automáticos con Playwright en una ventana de 1440 × 900, contra una API de GitHub simulada. Pasaron todos y no hubo errores de consola. Cubren:

- la carga inicial y una ola nueva desde Excel;
- que los errores frenen la publicación;
- clave incorrecta, clave guardada, rotación, aviso de vencimiento y bloqueo;
- uso sin conexión;
- el aviso de versión nueva y el cambio de caché.

Las capturas están en la carpeta `capturas/` de los archivos del proyecto (price-map/v1.0).
