# BOT EPJA LGM — Ficha de continuidad institucional

**Uso interno. No publicar en GitHub.**  
Liceo Gabriela Mistral, Independencia · EPJA vespertina  
Corte documental: 29 de diciembre de 2026  
Diseño y coordinación original: Rocío Arriaza Silva (RoArriaza).

## Accesos de la instalación existente

- [Alimentador — información de estudiantes](https://docs.google.com/document/d/19uYAR9dqoBygICBDo4wMFC6pJBM1-XwRSVcMfPDYrXA/edit?tab=t.3desaiylih3y).
- [Alimentador — administración del bot](https://docs.google.com/document/d/19uYAR9dqoBygICBDo4wMFC6pJBM1-XwRSVcMfPDYrXA/edit?tab=t.6lsqlj62hrzx).
- [Bandeja de atención humana](https://epja-lgm-bot.epjalgmbot.workers.dev/bandeja). Solo personal autorizado.
- [Estado básico del Worker](https://epja-lgm-bot.epjalgmbot.workers.dev/health). No certifica que todas las integraciones funcionen.
- [Aviso de privacidad](https://epja-lgm-bot.epjalgmbot.workers.dev/privacidad).

La URL del alimentador y las dos pestañas se contrastaron con el Google Docs actual. Las rutas del Worker y destinatarios proceden de los archivos fuente; no se efectuaron solicitudes contra el sistema en producción en esta revisión. Conservar el QR institucional ya impreso y su número asociado. No sustituir el QR ni las direcciones públicas por las de la réplica de GitHub.

## Responsabilidades

| Rol | Tareas |
|---|---|
| Equipo que edita información | Actualizar respuestas, palabras clave, temas y estados si cuenta con permisos; verificar en WhatsApp. No cambiar etiquetas ni credenciales. |
| Responsable UTP / quien administre la atención | Autorizar información, revisar menú y bandeja, activar o desactivar atención humana para vacaciones/recesos, probar los cambios. |
| Responsable técnico autorizado | Cloudflare, Meta, cuenta de servicio Google, credenciales y permisos, D1, seguridad, notificaciones y programaciones de informes. |
| Dirección | Definir responsables y suplencias, autorizar uso institucional y política de datos, revisar informes y costos. |

## Informes, según el código fuente

- Remitente: epjalgmbot@gmail.com.
- Destinatarios previstos: gdiaz@liceogabrielamistral.cl; colegio.lenguajemedia@gmail.com; epjalgmbot@gmail.com.
- Frecuencias: lunes (semana anterior), días 1 y 16 (quincenas cerradas), día 1 (mes anterior). El control de programación se ejecuta cada 15 minutos y el envío corresponde a partir de las 09:00, hora de Chile.
- Las estadísticas son agregadas, no conversaciones ni usuarios únicos; los números internos de prueba se excluyen mediante un secreto. Mantener la lista completa actualizada en Cloudflare sin copiarla a documentos compartidos.

## Fuentes y estado documentado

- `Worker_EPJA_LGM_Paralelo_Informes_v2_5.zip`: base técnica más reciente recuperada. Su implementación sin errores fue comunicada por RoArriaza el 29/12/2026.
- `Paquete_Menus_EPJA_LGM.zip`: antecedente de menús editables.
- `Worker_EPJA_LGM_Avisos_Diagnostico.zip`: antecedente de avisos; previamente se confirmó su recepción en el celular.
- `Bot_EPJA_LGM_Instalacion.zip`: antecedente de instalación inicial.
- `Codigo_Informes_Bot_EPJA_LGM.txt`: Apps Script v1.0 para informes.
- Google Docs «Alimentador Bot»: fuente vigente de contenidos y controles.

La confirmación de implementación no equivale a haber comprobado esta vez la entrega de mensajes, envío programado de informes, secretos, permisos ni funcionamiento 24/7. Esas verificaciones deben hacerse con las cuentas institucionales autorizadas. La documentación pública adjunta reconstruye un esquema D1 para una instancia nueva; **no usarlo como migración sobre la base productiva**.

## Entrega y continuidad

1. Mantener una carpeta de respaldo institucional de los originales y de la documentación; guardar una copia del alimentador mediante su historial.
2. Asegurar la propiedad institucional de las cuentas y accesos y asignar titular y suplente. Guardar secretos únicamente en servicios/gestor institucional, nunca aquí.
3. Registrar la persona autorizada al editar el menú o cambiar la disponibilidad humana. Comprobar desde un número interno la respuesta y navegación.
4. Antes de un receso, cambiar el campo `Atención humana disponible` a `NO` y probar el menú. Reactivarlo con `SI` cuando exista personal disponible y la bandeja esté habilitada técnicamente.
5. Validar el activador de Reports en Apps Script, confirmar recepción en los tres correos y verificar que las pruebas internas no se cuenten.
6. Revisar periódicamente los límites gratuitos de los servicios: el objetivo institucional es costo operativo $0, no una garantía comercial permanente.
7. Distribuir el PPT de capacitación y el manual del alimentador. Si se publica el repositorio, usar exclusivamente el ZIP de réplica saneado, previa decisión institucional sobre su licencia.

No se incluyen contraseñas, tokens, datos de usuarios, claves privadas ni números de prueba.
