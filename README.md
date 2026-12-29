# BOT EPJA LGM
Asistente informativo de WhatsApp para Educación de Personas Jóvenes y Adultas (EPJA).

**Origen:** jornada vespertina del Liceo Gabriela Mistral, Independencia, Chile. Diseño y coordinación original: RoArriaza (Rocío Arriaza Silva). Consolidación documental: 29 de diciembre de 2026. Base: Worker v2.5, script de informes v1.0 y alimentador de dos pestañas.

## Qué resuelve
- Consultas sobre matrículas, exámenes libres e información general.
- Menús y respuestas editables mediante Google Docs, sin modificar código.
- Navegación por números y palabras clave, con submenús y accesos directos.
- Atención humana opcional mediante una bandeja web privada; avisos al dispositivo autorizado.
- Informes agregados semanales, quincenales y mensuales por correo.

El bot orienta: no matricula, no valida documentos, no almacena conversaciones automáticas en una bandeja y no sustituye la atención institucional. Su objetivo original es costo operativo $0 CLP, sujeto a condiciones de los servicios; no se garantiza gratuidad futura ni capacidad ilimitada.

## Empieza aquí
| Necesito… | Abre |
|---|---|
| Replicar el bot en otra institución | [Instalación técnica](docs/01_instalacion.md) |
| Configurar credenciales y límites | [Inventario de configuración](docs/02_configuracion.md) |
| Editar respuestas y menús sin saber programar | [Manual del alimentador](docs/03_alimentador.md) |
| Gestionar atención humana y notificaciones | [Bandeja y continuidad](docs/04_bandeja.md) |
| Instalar y entender informes | [Informes](docs/05_informes.md) |
| Probar y solucionar errores | [Pruebas y diagnóstico](docs/06_pruebas.md) |
| Proteger datos y preparar la entrega | [Privacidad, costo y traspaso](docs/07_privacidad_traspaso.md) |
| Subir este paquete a GitHub | [Publicación segura](docs/08_github.md) |
| Saber de dónde proviene esta versión | [Historial y alcance](CHANGELOG.md) |

## Arquitectura
```text
WhatsApp (persona) -> Meta Cloud API -> Worker (Cloudflare)
                                         |-- Google Docs (lectura del alimentador)
                                         |-- D1 (sesión, cuota, deduplicación, bandeja cifrada)
                                         |-- /bandeja (equipo autorizado; avisos web)
                                         '-- /report-data (contadores agregados)
                                                |
                                           Apps Script -> correo autorizado
```

## Archivos
- `src/worker.mjs`: código del Worker, adaptado para réplica sin identificadores reales de producción.
- `sql/schema.sql`: esquema D1 reconstruido a partir del Worker v2.5, para instancia nueva.
- `wrangler.toml.example`: ejemplo de vinculación y programación, no contiene secretos.
- `alimentador/*.txt`: textos de ejemplo para crear las dos pestañas de Google Docs.
- `apps-script/Code.gs`: script de informes v1.0, con direcciones ficticias que debes sustituir.
- `scripts/generar-vapid.mjs`: generación local de clave de notificaciones.
- `tests/smoke.mjs`: comprobaciones locales sin servicios externos.
- `tests/schema.py`: comprobación del esquema y consultas SQL mediante SQLite local.
- `docs/`: guías.

## Advertencia importante
El paquete es una copia de referencia, no una copia de seguridad del sistema en producción. Se eliminaron identificadores, correos y URLs operativas. No incluye credenciales, datos de usuarios, QR original, archivos de base de datos ni lista de números de prueba. Antes de desplegar revisa el código, configura los servicios, renueva el aviso de privacidad, ejecuta las pruebas, comprueba los costos y obtén autorización institucional. El esquema reconstruido requiere prueba integral en D1. Mantén desactivados los envíos hasta verificar los requisitos. No pegar este Worker de réplica encima del Worker productivo.

No se asigna una licencia de código del proyecto sin decisión expresa de su titular. Antes de abrir un repositorio público, decidir licencia y permisos de reutilización.
