# CatSpace — Conciliación de catálogo V0.6
Fecha de revisión: 23 de diciembre de 2026 (Panamá).
El archivo v06-intake.tsv es un registro de investigación, no un catálogo público ni una migración. Conserva los identificadores, nombres, categorías, roles, fechas y fuentes de products-v06.json del ZIP original. Las fechas son las registradas por ese suplemento, no una nueva verificación de los 34 productos.
 
| Inventario | Trees | Wall systems | Window | Wall accessories |
|---|---:|---:|---:|---:|
| Seed original schema.sql | 6 | 7 | 5 | No separados |
| Investigación V0.6 | 17 | 4 | 9 | 4 |

No sumar los inventarios como productos únicos. Posibles coincidencias por familia/modelo: TREE-002 y tree-021 (Feandrea 81.1-inch), WINDOW-004 y los K&H de V0.6. No equiparar modelos ni copiar ASIN por nombre, altura o marca; comparar SKU, color/tamaño, configuración, marketplace y enlace exactos. Conservar los IDs D1 existentes hasta reconciliar un inventario completo de D1. La última respuesta de la API aportada por el propietario mostró dos registros activos/verificados Zakkart; no es una exportación completa de D1.

## Piloto de revisión
- tree-014: fuente fabricante confirma Summer Sand UPCT014Y101S, hasta 22 lb por gato y hasta seis gatos, dimensiones exteriores 21.6 x 17.7 x 72.6 in; kit antivuelco obligatorio. No confundir con otras variantes. Amazon exacto no confirmado.
- wall-play: fabricante confirma configuración de 16 in entre montantes, cuatro montantes, 50.5 x 48 x 11 in. Las capacidades de componentes no son capacidad del sistema completo. Acabado y tela exactos pendientes; Amazon no confirmado.
- window-double: fabricante documenta cristal liso y sin interrupciones de 29.5 in de ancho, 12.5 in de alto y 14 in de profundidad libre. La capacidad de las ventosas no prueba carga individual por superficie. Variante Amazon exacta no confirmada.
Las fuentes de estos tres pilotos son las URLs de sus filas en el TSV. No se almacenan precios, stock, imágenes comerciales ni enlaces de afiliación. No se publica ninguno de los 34 registros.

## Siguiente puerta de publicación
Exportación de D1 por acceso autorizado, coincidencia exacta de variantes, registro de fuentes y especificaciones con unidad, revisión editorial y autorización de publicación. Verificar sitio/cuenta Amazon y enlaces del propietario por separado. No usar Preview para modificar D1 compartida. No ejecutar migraciones ni modificar main sin autorización.


## Revisión incremental 24 de diciembre
`rechecked-2026-12-24.json` conserva cuatro coincidencias de identidad de Amazon US y evidencia del fabricante. WINDOW-001/002 ya aparecían en la respuesta pública del propietario; WINDOW-004 y TREE-002 siguen pendientes. El Feandrea UPCT190G01 tiene un límite de 15.4 lb por gato, no 165 lb por gato. `d1-reconcile-readonly.sql` son dos SELECT, probados localmente con el seed original, para detectar correspondencias y conflictos en una copia autorizada de D1. No ejecutar como migración. Confirmar disponibilidad, variante, fuentes, especificaciones, imágenes autorizadas y aprobación antes de publicación. No activar afiliación.

## Batch 25 (27 December 2026)
See [batch-25/README.md](batch-25/README.md). Original V0.6 archive and owner CSV exports recovered; no further export required for the local rehearsal. A consolidated, guarded batch is prepared but not executed. Only SET02 is eligible for the proposed publication; four other candidates gain evidence without approval. Confirm current production D1 before authorizing the batch. No change to the existing owner tag mapping.
