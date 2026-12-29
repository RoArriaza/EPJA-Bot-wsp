# Atención humana y avisos móviles

## Equipo editor
La atención humana se ofrece si el alimentador tiene Valor: SI para Atención humana disponible y la bandeja está habilitada técnicamente. En vacaciones cambiar a NO; el automatismo sigue funcionando.

## Equipo autorizado de atención
1. Desde un navegador compatible abre la dirección oficial del Worker con /bandeja. No compartir la URL y contraseña mediante canales no autorizados.
2. Ingresa con la contraseña institucional. Usa Actualizar si no aparece una solicitud.
3. Selecciona una consulta, lee el mensaje, responde en texto y pulsa Enviar. No pedir documentos, RUT, credenciales ni antecedentes privados; deriva a canales autorizados.
4. Al resolver, pulsa Cerrar y borrar. La persona puede escribir CERRAR ATENCIÓN. El modo automático queda disponible.
5. Enviar por WhatsApp no demuestra necesariamente entrega o lectura. Si se informa un estado no confirmado, no repetir sin verificar.

La bandeja guarda solo mensajes de la solicitud humana, no el historial del bot. 0 o 8 vuelven al asistente sin cerrar la solicitud. 9 permite retomar. Una solicitud vence tras 24 horas desde creación y el código limita las respuestas humanas a 20 horas desde el último mensaje entrante. El equipo no debe prometer respuesta inmediata. El historial externo de WhatsApp y copias técnicas no se borran automáticamente al cerrar.

## Configuración técnica
- Crear las tablas human_threads, human_messages, human_auth_sessions, human_login_limits y human_push_device (schema.sql para réplica). La eliminación en cascada de mensajes es indispensable.
- Configurar INBOX_KEY y INBOX_PASSWORD, revisar notas de privacidad, establecer INBOX_ENABLED=YES. Probar primero con un número excluido.
- Añadir clave PUSH_VAPID_JWK, generada con `node scripts/generar-vapid.mjs` o equivalente criptográfico local. Guardarla únicamente como secreto de Cloudflare.
- En el dispositivo autorizado, abrir bandeja en navegador compatible (el diseño original usa Chrome y endpoints de Firebase). Abrir Notificaciones, pulsar Activar avisos, permitir notificaciones, pulsar Enviar aviso de prueba. Revisar sonido y permisos.
- Solo hay un dispositivo registrado (slot 1); activar otro sustituye el anterior. La suscripción vence a los 90 días. El aviso no contiene texto ni teléfono de la persona. Cerrar la pestaña no equivale a desactivar avisos; salir explícitamente o pulsar Desactivar avisos.
- Si falla, mirar código de diagnóstico en Cloudflare y comprobar permisos, red, navegador y validez del JWK. No publicar suscripciones o credenciales. Los avisos son un complemento, no garantía de atención.

## Cambio de responsable
Transferir acceso por canales institucionales, revisar el único dispositivo registrado y revocar el anterior. Cambiar contraseña con procedimiento técnico seguro; no rotar la clave de cifrado sin gestionar solicitudes abiertas. Verificar que los formularios de privacidad señalen al responsable actual.
