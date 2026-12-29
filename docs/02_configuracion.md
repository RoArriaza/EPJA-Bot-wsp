# Inventario de configuración (Worker v2.5)

En Cloudflare: Worker → Settings → Variables and Secrets. Respeta los nombres exactos. Nunca pegues secretos en el código, alimentador, correo, captura de pantalla, repositorio ni historial de chat. Los valores de prueba no son valores válidos de producción.

| Nombre | Tipo | Uso / valor |
|---|---|---|
| DB | Binding D1 | Base de datos nueva; variable exacta DB |
| DOCUMENT_ID | Variable | ID Google Docs del alimentador de la réplica |
| DOCUMENT_TAB_ID | Variable | ID de pestaña de respuestas, comienza por t. |
| GOOGLE_SERVICE_ACCOUNT_JSON | Secreto | JSON privado completo con cuenta de servicio lectora |
| PHONE_NUMBER_ID | Variable | ID del teléfono registrado en Meta (no el número visible) |
| GRAPH_VERSION | Variable | Versión de Graph API vigente habilitada para la app, p. ej. vXX.X |
| WHATSAPP_TOKEN | Secreto | Token Meta autorizado |
| VERIFY_TOKEN | Secreto | Código aleatorio de verificación del webhook; igual en Meta |
| META_APP_SECRET | Secreto | App Secret de Meta para verificar firma |
| STATE_SECRET | Secreto | Cadena aleatoria independiente de alta entropía para HMAC de estado y deduplicación |
| BOT_ENABLED | Variable | NO inicial; YES tras habilitación |
| META_FREE_CONFIRMED | Variable | NO inicial; YES solo tras verificar condiciones de costo |
| MONTHLY_LIMIT | Variable | 700 máximo interno de intentos de envío por mes UTC; 0 bloquea |
| INBOX_ENABLED | Variable | NO inicial; YES habilita bandeja con restantes requisitos |
| INBOX_KEY | Secreto | Clave aleatoria de mínimo 32 caracteres para cifrado; distinta de contraseña |
| INBOX_PASSWORD | Secreto | Contraseña aleatoria de mínimo 24 caracteres |
| PUSH_VAPID_JWK | Secreto | JSON de clave privada EC P-256 VAPID; solo para avisos |
| REPORT_API_TOKEN | Secreto | Token aleatorio >=32 caracteres, sin espacios; mismo en Apps Script |
| REPORT_EXCLUDED_NUMBERS | Secreto | Números de pruebas con código de país, separados por coma, punto y coma o salto de línea. NONE solo si de verdad no hay números por excluir. Si falta o es inválido, no se registran estadísticas. |

Genera secretos distintos con un gestor de contraseñas o, desde un equipo seguro, con herramientas criptográficas del sistema. No es necesario publicar sus valores. No cambies STATE_SECRET o INBOX_KEY de una instalación existente sin plan: puede invalidar sesiones y acceso al contenido cifrado. Guarda recuperación y responsables en un gestor institucional.

## Rutas del Worker
| Ruta | Acceso y propósito |
|---|---|
| /webhook | GET verificación Meta; POST solo con firma válida |
| /health | Estado básico (no certifica entrega, lectura ni acceso a Docs) |
| /bandeja | Acceso restringido con contraseña; APIs internas de atención |
| /privacidad | Aviso de privacidad, adecuar al responsable y operación real |
| /eliminar-datos | Instrucciones de solicitud de eliminación |
| /report-data?from=AAAA-MM-DD&to=AAAA-MM-DD | GET con Authorization: Bearer …, hasta 31 días inclusivos; registro agregado |

Revisa los textos de privacidad y asunto de correo, títulos LGM, enlace de privacidad y correo ficticio en el código. El script de informes define remitente, destinatarios y endpoint en INFORMES. No cargar secretos en el script.
