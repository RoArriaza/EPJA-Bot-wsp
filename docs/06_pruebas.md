# Pruebas de aceptación y solución de problemas

**No realizar pruebas destructivas ni forzar envíos en el bot de producción.** Usar una réplica, número autorizado y REPORT_EXCLUDED_NUMBERS antes de la prueba.

## Local, sin servicios externos
```sh
node --check src/worker.mjs
node tests/smoke.mjs
python3 tests/schema.py
```
Las pruebas validan ejemplos, navegación y reglas básicas del catálogo, exclusión, estructura SQL y cascada local SQLite. No prueban WhatsApp, D1 remoto, Apps Script real, HTTPS ni notificaciones.

## Aceptación en Cloudflare + Meta + Google
| Caso | Acción | Esperado |
|---|---|---|
| Salud | GET /health | status ok; sending refleja las dos banderas |
| Webhook | Verificación Meta e ingreso de mensaje autorizado | Suscripción validada, respuesta única |
| Inicio | MENÚ | Menú editable actual, sin números manuales |
| Navegación | 1, 8, 0 | Sección adecuada, atrás, inicio |
| Pregunta libre | Palabra clave inequívoca | Respuesta correcta |
| Ambiguo | Palabra compartida | El bot pide elegir área/tema |
| Publicación | PUBLICAR, después OCULTO en tema de prueba | Visible, después no disponible |
| Edición | Cambiar listado y orden | Tras guardado y caché, menú nuevo |
| Rutas | Dos temas con prefijo común | Submenú agrupado y atrás un nivel |
| Atención desactivada | NO; escribir 9 | No crea nueva solicitud |
| Atención activa | SI + bandeja habilitada; 9 | Solicitud nueva en bandeja |
| Modo paralelo | Con solicitud abierta, 0; luego 9 | Menú sin cerrar; retoma la misma solicitud |
| Cierre | CERRAR ATENCIÓN o Cerrar y borrar | Solicitud retirada, modo automático |
| Avisos | Activar desde dispositivo y enviar aviso de prueba | Notificación genérica; sin datos |
| Excluir prueba | Consultar desde número excluido | Sin aumento de estadísticas oficiales |
| Reporte | enviarPrueba | Solo llega al remitente, agrega por área y fecha |
| Borrado | Solicitud de prueba cerrada o vencida | No figura; mensajes ligados se eliminan en cascada |
| Cuota | En entorno de prueba, límite cero | Se bloquean envíos; sin plantillas ni cobros por esa acción |

## Si algo falla
| Síntoma | Comprobar |
|---|---|
| 400/401 al enviar | Token expirado, versión Graph o Phone Number ID, permisos de cuenta y número correcto |
| Webhook 403 | VERIFY_TOKEN y App Secret correctos; firma Meta válida; URL /webhook |
| Bot no responde | BOT_ENABLED, META_FREE_CONFIRMED, MONTHLY_LIMIT, Bot activo del guion, Logs y cuota |
| Docs no disponible | Cuenta de servicio como lector, Docs API habilitada, DOCUMENT_ID, DOCUMENT_TAB_ID |
| Menú viejo | Guardado en línea, caché 30 s, escribir MENÚ |
| Tema ausente | Estado, área válida, ruta padre y listado principal; evitar duplicados |
| Bandeja cerrada | INBOX_ENABLED, claves, tablas D1, Valor: SI; sesión de navegador y ventana |
| Aviso no llega | Permisos, navegador compatible, clave VAPID, dispositivo registrado y botón de prueba |
| Reporte vacío | Inicio de cobertura, exclusiones propias, tabla y fechas; cero no es error por sí solo |
| Correo no llega | Activador, remitente autorizado, propiedad/token, cuota, historial de ejecuciones y Enviados |

Guarda registro de fecha, acción y resultado sin contenido personal. Al dar soporte al equipo no solicitar pantallazos de conversaciones identificables ni credenciales.
