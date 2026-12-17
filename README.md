# Price Map · app de escritorio (PWA)

Precios $/m² de porcelanatos, cerámicas y LVT (SPC) por tienda, marca y formato.
Se abre desde GitHub Pages, se instala en el escritorio desde Chrome o Edge y lee los datos publicados y cifrados en `datos/`.

## Novedades v1.3 (app)

- **Foto en el tooltip de la distribución.** Al pasar por un punto se ve la foto de referencia del producto, la misma que muestra el catálogo (incluida la elegida «por defecto»).
- **Catálogo sin huecos.** Cada marca ocupa tantas columnas como fichas tiene y las marcas chicas rellenan los lugares libres de las filas de arriba.
- **Color de marca.** La línea debajo del nombre de cada marca es más gruesa y tiene el color asignado a la marca, el mismo de los gráficos.
- **Zoom del producto:**
  - la lista se puede scrollear aunque tenga muchos productos;
  - primero van los SKU con publicaciones y al final un solo grupo «Sin publicaciones relevadas» con el resto, uno por línea;
  - «Web del fabricante» pasa a ser un ícono de fábrica 🏭 con el mismo link;
  - debajo de la foto hay una ficha del producto: fabricante, marca, línea, tipología, terminación, acabado, formatos, espesor, m²/caja, diseño y fuente. Rectificado, variación de tono, tránsito (PEI), uso y absorción quedan con el título y vacíos hasta tener el dato. En LVT (SPC): tipo, espesor, capa de uso, núcleo, manta y segmento.

## Novedades v1.2 (app)

- **Título compacto.** «Precio $/m² Revestimientos», con el logo adelante, más chico y en la misma línea que Relevamiento. El tipo de cambio dice «TC».
- **Filtros en pestañas.** Los títulos (Calidad, Acabado, Tiendas, Marcas, Formatos…) quedan uno al lado del otro. Con un clic se abren las opciones de ese filtro, de a uno, y con otro clic se cierran. Al lado de cada título se ve lo elegido cuando no están todas las opciones, con un punto de color. «Restablecer filtros» pasa a esa línea.
- **Price Map por categoría.** Cada categoría (Porcelanatos, Cerámicas, LVT (SPC)) tiene un botón ▾/▸ para mostrar u ocultar sus gráficos. Al entrar está abierto sólo Porcelanatos y la app recuerda lo último elegido. Si buscás un producto puntual, su categoría se muestra aunque esté cerrada.
- **«LVT (SPC)»** reemplaza a «SPC / LVT» en toda la app. Los encabezados de los Excel no cambian, para que el conversor y las descargas sigan funcionando igual.
- **Zoom | Comparar** (antes «Clic en columna: Abrir / enfocar | Comparar»), más chicos y junto con el buscador, en la línea de las solapas.
- **Portafolio filtrado.** Los filtros de arriba ahora también filtran la tabla y el catálogo:
  - marcas, acabado, tono, formatos y segmento se aplican a cada SKU del glosario;
  - con tiendas, espesor o el buscador quedan sólo los SKU que tienen publicaciones que cumplen;
  - calidad no se aplica, porque la tabla ya separa 1ra y 2da.
- **Catálogo compacto.** Dentro de cada tipología, las marcas van en bloques que comparten fila. Las fichas son un poco más chicas, así entran más productos por fila.
- El conversor no cambia: sigue en v1.1.

## Novedades v1.1 (conversor)

- **Olas a borrar.** Un campo nuevo en «3 · Datos a publicar». Por ejemplo, con `R03, R04`:
  - la última ola que queda pasa a ser la vigente;
  - se sacan esas olas de las anteriores, del histórico por link y de la serie semanal;
  - se republica todo cifrado.
- **Freno a olas repetidas.** La publicación se frena en dos casos:
  - la fecha más reciente del Excel no es posterior a la última ola publicada, como pasa con una descarga de la app;
  - el 98 % o más de los precios son idénticos a una ola ya publicada.
  Para casos excepcionales está la casilla «Publicar aunque el Excel parezca una ola ya publicada». La publicación automática nunca la tilda.
- **Limpieza automática de archivos sobrantes.** Los archivos de olas que no figuran en la lista de relevamientos se descartan al publicar.
- La app no cambió en esa versión: siguió en v1.0.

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
