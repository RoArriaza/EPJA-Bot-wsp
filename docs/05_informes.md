# Informes automáticos de funcionamiento

El Worker v2.5 mantiene estadísticas diarias agregadas en report_daily. No guarda números, nombres, texto de conversaciones ni identificadores en esta tabla. Los datos de sesiones y bandeja tienen otros usos, accesos y plazos. La API /report-data solo lee report_daily y exige un token.

## Configuración
1. En D1, confirmar report_daily y los campos day, metric, category, total. Configurar REPORT_EXCLUDED_NUMBERS como secreto con números de pruebas normalizados (código de país sin + ni espacios; acepta separadores y normaliza algunos signos). No uses NONE si existen números de prueba. La ausencia de una lista válida impide registrar y consultar indicadores.
2. Crear REPORT_API_TOKEN, cadena aleatoria de mínimo 32 caracteres sin espacios. En Cloudflare es secreto.
3. Desde la cuenta Gmail institucional que deba enviar los correos, crear un proyecto independiente en script.google.com. Pegar apps-script/Code.gs completo en Code.gs.
4. Modificar solo la configuración INFORMES: endpoint de report-data de la réplica (HTTPS), sender (correo real dueño del proyecto) y recipients (destinatarios autorizados). Revisar el nombre institucional, textos y pie del correo. Las direcciones example.org son ficticias.
5. En Configuración del proyecto → Propiedades del script agrega REPORT_API_TOKEN con el mismo valor del Worker. Ajusta zona horaria del proyecto a America/Santiago. Nunca pegues el secreto al código.
6. Ejecuta enviarPrueba y concede permisos requeridos. Se envía solo al correo del bot. Verifica llegada y tablas. La prueba incluye el día en curso y no es informe oficial.
7. Después de verificar, ejecuta activarInformes. Crea un activador cada 15 minutos, no tres activadores separados. Comprueba Activadores y estadoInformes. Si deseas suspender, ejecuta desactivarInformes.
8. Asegura que no exista un activador anterior duplicado o con remitente distinto. La función actual evita duplicados mediante propiedades por período; si un envío queda UNCERTAIN, comprueba Enviados antes de intervenir; no lo reintentes ciegamente.

## Períodos (hora de Chile)
| Informe | Fecha de revisión/envío | Cobertura |
|---|---|---|
| Semanal | Lunes, desde las 09:00 | Lunes a domingo anterior |
| Quincenal | Día 16 | Días 1–15 del mes |
| Quincenal | Día 1 | Día 16 hasta último día del mes anterior |
| Mensual | Día 1 | Mes calendario anterior |

Se comprueba cada 15 minutos, no se garantiza llegada exactamente a las 09:00. Un fallo previo al envío puede reintentarse hasta 7 días según el script. No se reconstruye cobertura anterior al inicio de los contadores. No se generan informes cuya fecha de envío sea anterior a activación.

## Qué significan los indicadores
Mensajes recibidos, interacciones automáticas y su área, envíos aceptados/rechazados/bloqueados/no confirmados, solicitudes humanas nuevas y retomadas, mensajes en modo humano, adjuntos, consultas no reconocidas, cierres por usuario. El conteo de interacciones incluye navegación, no representa personas únicas, matrículas ni casos resueltos. Aceptado por WhatsApp no significa leído o entregado. Cero es ausencia de actividad registrada durante un día cubierto, no certifica continuidad del servicio; guion indica falta de cobertura previa.

## Excluir pruebas y comenzar desde cero
Configurar exclusiones antes de la prueba; pruebas internas no generan registros oficiales si se excluyeron sus números correctamente. Si existe información antigua y se necesita reiniciar el período de cobertura, revisar respaldo y obtener autorización expresa. En una réplica nueva no hay nada que borrar. No borres ni reinicies cuotas, sesiones, bandeja o deduplicación para limpiar estadísticas. Un reinicio autorizado de report_daily afecta irreversiblemente la cobertura e informes; documenta fecha y conserva solo respaldo agregado según política institucional.

## Diagnóstico
HTTP 403: token incorrecto; 404: API no habilitada o ruta errónea; 503: exclusiones inválidas o tabla no disponible; 400: intervalo incorrecto o de más de 31 días. Consulta Logs de Worker sin registrar números ni contenido. Revisa ejecuciones Apps Script, permisos, cuota de correo y Enviados.
