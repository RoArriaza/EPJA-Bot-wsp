# Instalación técnica desde cero

**Destinatario:** responsable técnico de la institución, no quien actualiza contenidos. Haz primero una réplica de prueba y mantén el bot original intacto. Este procedimiento reproduce la arquitectura; los nombres de las pantallas pueden cambiar.

## 0. Preparar
Necesitas cuentas institucionales autorizadas: Meta Business/WhatsApp, Cloudflare, Google Cloud/Drive y (para informes) Gmail/Apps Script. Un número dedicado y verificable, acceso a la gestión de la organización, permisos para registrar la app y una decisión institucional de protección de datos. Si replicas, usa un número nuevo: no desconectes el número definitivo ni cambies el QR existente sin plan de transición.

Comprueba los límites de planes gratuitos, cobros de Meta y política de facturación. No agregues campañas ni plantillas de pago. Mantén `BOT_ENABLED=NO` y `META_FREE_CONFIRMED=NO`.

## 1. Crear el alimentador
1. Inicia sesión en la cuenta institucional de Google. Crea un documento con nombre «Alimentador Bot».
2. Crea dos pestañas (no dos documentos): **Info Estudiantes 2027** y **Administración del bot**. Pega el contenido de los TXT respectivos, como texto normal, desde `alimentador/`.
3. Sustituye ejemplos por información real autorizada. Mantén el área Configuración y las tres áreas con al menos un tema cada una. El año puede ajustarse. No pongas ningún dato de personas.
4. En la URL de Google Docs identifica el ID entre `/d/` y `/edit`; en la pestaña de respuestas identifica el parámetro `tab=t.…`. Registrar como `DOCUMENT_ID` y `DOCUMENT_TAB_ID`. El programa identifica la pestaña de administración por nombre.

## 2. Dar acceso de lectura al Worker
1. Google Cloud Console: crea o elige proyecto autorizado. Habilita Google Docs API.
2. Crea una cuenta de servicio, genera una clave JSON únicamente si la política institucional lo permite. Descárgala a un lugar seguro y no la subas a GitHub.
3. En Google Docs, comparte el alimentador con el correo de la cuenta de servicio como **lector**; el equipo humano conserva acceso de editor. No necesitas publicar el documento en internet.
4. En Cloudflare, crea el secreto `GOOGLE_SERVICE_ACCOUNT_JSON` con el JSON completo. El Worker solicita acceso de lectura y lee las pestañas usando `includeTabsContent=true`.

## 3. Crear base de datos D1 y Worker
1. En Cloudflare, sección Workers & Pages / D1, crea una base nueva; guarda su UUID en un registro privado.
2. En su consola SQL ejecuta `sql/schema.sql` para una base vacía. Verifica que existan 9 tablas de aplicación: sessions, processed, quotas, human_threads, human_messages, human_auth_sessions, human_login_limits, human_push_device, report_daily. Comprueba claves, índices y eliminación en cascada antes de usar con usuarios.
3. Crea un Worker nuevo. Pega el archivo `src/worker.mjs` completo en el editor y despliega; o usa Wrangler con una copia local de `wrangler.toml.example` renombrada a `wrangler.toml`, completando IDs.
4. Vincula la base D1 al Worker con nombre de binding exacto **DB**. Añade las variables y secretos de [configuración](02_configuracion.md).
5. Configura un Cron Trigger `0 5 * * *` (05:00 UTC, no 05:00 de Chile). Se ejecuta la limpieza programada. Comprueba el horario de ejecución en Cloudflare.
6. En el código de réplica, localiza `https://bot.example.org/privacidad`, `bot@example.org` y la identidad institucional LGM en la política y avisos. Ajusta URL, correo, datos y aviso antes del uso público. El endpoint de avisos usa ese correo como contacto VAPID.
7. Verifica `https://TU-WORKER/health`. Debe devolver JSON status ok y sending false al inicio. Este endpoint no prueba todos los servicios.

### Alternativa CLI (para quien tenga Wrangler/Node configurados)
Copia el archivo de ejemplo, edita valores, autentica Wrangler, crea D1 si no existe, y ejecuta el esquema solo sobre la base **nueva**:
```sh
cp wrangler.toml.example wrangler.toml
# Completar nombre/UUID y variables sin secretos.
npx wrangler d1 execute bot-epja-replica --remote --file sql/schema.sql
npx wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON
# Repetir secret put para cada secreto de la tabla de configuración.
npx wrangler deploy
```
No ejecutes el comando con el nombre de la base productiva. La CLI puede requerir instalación, autorización y versión compatible. Si prefieres, usa solo el panel web.

## 4. Meta / WhatsApp Cloud API
1. En Meta for Developers registra la aplicación apropiada y agrega el producto WhatsApp. Asocia la cuenta empresarial WhatsApp y el número de prueba primero.
2. Obtén Phone Number ID (no el número telefónico visible), token con permisos requeridos, App Secret y versión de Graph API admitida. Para producción, prepara token autorizado de duración adecuada; controla su expiración y rotación. No uses un token temporal como solución permanente.
3. Configura `PHONE_NUMBER_ID`, `GRAPH_VERSION`, `WHATSAPP_TOKEN`, `META_APP_SECRET` y un `VERIFY_TOKEN` aleatorio conocido solo por responsables.
4. Webhooks: callback `https://TU-WORKER/webhook`, verify token idéntico al secreto. Suscribe el evento messages de WhatsApp y verifica que la aplicación esté suscrita a la cuenta correcta.
5. Realiza prueba de verificación GET. El Worker valida firma HMAC de eventos POST, filtra Phone Number ID y deduplica mensajes. No sustituyas dicha validación por un webhook abierto.
6. Revisa los requisitos de registro, publicación, validación de negocio y permisos de Meta para el número definitivo. Prueba recepción con teléfonos autorizados. No cambies el número o QR original del liceo desde una réplica.

## 5. Habilitar de forma controlada
1. Verifica que los costos y reglas vigentes permiten el uso previsto. El diseño responde a mensajes iniciados por la persona; evita plantillas salientes y mensajes fuera de la ventana de atención.
2. Tras autorización, configura `META_FREE_CONFIRMED=YES`, `BOT_ENABLED=YES`, `MONTHLY_LIMIT=700` (o menor). Confirma que el alimentador dice Bot activo SI.
3. Prueba MENÚ, 1, 2, 8, 0, palabras clave, tema oculto y errores. Revisa que las respuestas correspondan al establecimiento.
4. Solo después, habilita bandeja y notificaciones ([guía](04_bandeja.md)) e informes ([guía](05_informes.md)). Confirma que los números de prueba se excluyeron antes de iniciar estadísticas oficiales.
5. Guarda de forma privada el QR o genera uno nuevo para el número de la réplica; verifica con otro teléfono y entrega solo el QR aprobado.

## Documentación oficial para verificar pantallas y condiciones
- [Cloudflare Workers](https://developers.cloudflare.com/workers/), [D1](https://developers.cloudflare.com/d1/), [secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/).
- [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/), [precios y reglas](https://developers.facebook.com/docs/whatsapp/pricing/).
- [Google Docs API y pestañas](https://developers.google.com/workspace/docs/api/how-tos/tabs), [cuentas de servicio OAuth](https://developers.google.com/identity/protocols/oauth2/service-account).
- [Apps Script: activadores](https://developers.google.com/apps-script/guides/triggers/installable).

Fuentes documentales del proyecto: ver CHANGELOG. Esta guía no sustituye una revisión técnica de producción ni las reglas vigentes de cada plataforma.
