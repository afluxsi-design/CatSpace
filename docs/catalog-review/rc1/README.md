# RC1 — conciliación offline del catálogo existente

Fuente: CatSpace_V08_RC1_acumulativo.zip, 26-12-2026. Esta carpeta contiene herramientas de revisión, no un segundo motor ni una migración. El JSON evidence.json reúne sin aprobar los 11 registros de V07, V08 y RC1. El script release-audit-rc1.mjs conserva el algoritmo de RC1 y solo adapta la ruta de carga a este archivo consolidado. Los cuatro registros de revisión original del 24 de diciembre y el banco de 34 candidatos se conservan en sus archivos; no sumarlos como inventarios independientes.

## Validación técnica (Node.js 22, sin dependencias adicionales)

Desde la raíz del repositorio:
    node --test tests/rc1-host.test.mjs tests/rc1-audit.test.mjs

Para obtener una verificación del entorno autorizado (solo GET):
    node docs/catalog-review/rc1/smoke-preview-v07.mjs https://integracion-v06.catspace-6mk.pages.dev

Cuando sea posible recuperar una respuesta pública actual de /api/products, guardarla localmente en public-api.json. No guardar credenciales, tokens ni exportaciones privadas en GitHub. Copiar rc1-config.example.json a un archivo local rc1-config.json, actualizar today, registrar solamente dominios de fabricante revisados y correspondencias verificadas de cada variante. No inferir equivalencias por una URL de familia compartida; usar researchId, productId, variant literal, variantReviewed, reviewer y reviewedOn. No aprobar un accesorio sin especificaciones comparables. El ejemplo vacío bloquea por diseño; no cambiarlo por datos simulados.

    node docs/catalog-review/rc1/release-audit-rc1.mjs public-api.json rc1-config.json

Salida 0 indica coincidencia documental del conjunto, no permiso de lanzamiento; 1 indica revisión; 2 error de entrada. Un accesorio sin datos comparables requiere revisión independiente, no debe impedir para siempre la aprobación separada de otros productos. El resultado nunca autoriza afiliación ni escribe D1. El gate estricto no se importa en la interfaz hasta revisar el catálogo real y aprobar el comportamiento de bloqueo. No se ha habilitado captura ni transmisión de eventos.

## Cierre pendiente
1. Obtener snapshot API real de preview y cotejar con D1 mediante acceso autorizado.
2. Revisar las variantes y las fuentes; recuperar identificadores y enlaces de afiliación aportados por el propietario, sin inventarlos.
3. Validar navegación real, filtros y comparaciones en móvil/escritorio; confirmar SEO/canonical/sitemap/noindex y política de consentimiento.
4. Autorizar publicación y monetización por separado. No ejecutar migraciones desde esta carpeta.
