# Privacidad, costo y continuidad institucional

## Privacidad por diseño
- Atención automática: se procesa el texto para responder; la base guarda identificadores HMAC, estado del menú, deduplicación y fechas técnicas; no guarda diálogos automáticos en una bandeja.
- Atención humana expresa: número y mensajes del modo humano cifrados; vence tras 24 horas y se elimina al cerrar. No se descargan adjuntos. No solicitar antecedentes sensibles.
- Limpieza: sesiones y deduplicación al superar 7 días, solicitudes vencidas y sesiones de acceso vencidas mediante tarea diaria. Copias de recuperación de D1 o historiales externos pueden persistir; el borrado del bot no borra WhatsApp.
- Notificaciones: contenido genérico, un dispositivo con suscripción cifrada y vencimiento de 90 días.
- Informes: solo agregados, no números, nombres, IDs o conversaciones. Excluir pruebas internas y limitar destinatarios.
- Firma webhook, secretos, acceso restringido, cifrado y HTTPS reducen riesgos, pero no garantizan seguridad absoluta.

Antes de uso público, validar aviso de privacidad, responsable institucional, finalidad, plazos, atención de derechos, contactos, proveedores y autorización conforme a normativa vigente. El aviso en el código original era para pruebas controladas: **no usarlo sin adaptar**. Definir proceso institucional de eliminación y incidentes, evitar publicación de información personal. Respaldos solo autorizados, minimizados, cifrados; no subir a GitHub.

## Costo objetivo $0
La cuota de 700 es interna y cuenta intentos por mes UTC, tanto automáticos como humanos; no representa la cuota de Meta. El Worker no usa plantillas ni inicia conversaciones salientes. Tiene interruptores de envío y de confirmación de gratuidad. La gratuidad depende de reglas, ventanas y límites actuales de terceros (Meta, Cloudflare, Google). Verificar condiciones y consumo periódicamente, no habilitar recursos pagados sin aprobación.

## Traspaso
| Rol | Debe poder hacer | No debería hacer |
|---|---|---|
| Editor de contenidos (UTP/equipo) | Editar Docs, publicar/ocultar, cambiar menú y horarios, activar/desactivar atención humana | Tocar secretos, DB, código |
| Operador de atención autorizado | Entrar a bandeja, responder, cerrar, revisar avisos | Compartir clave o datos personales |
| Responsable técnico | Administrar Meta, Worker, D1, cuenta de servicio, correo y activadores | Modificar contenidos sin autorización |
| Responsable institucional | Aprobar contenidos, destinatarios, privacidad, costos y continuidad | Dejar dependencias en cuentas personales |

Checklist de entrega: propietarios institucionales de cuentas, inventario de URLs y IDs en documento privado, credenciales en gestor, acceso lector cuenta de servicio, historial de versiones del alimentador, dispositivo de avisos vigente, exclusiones de pruebas, activador de informes, prueba controlada, contacto de escalamiento, revisión de cuotas y cierre temporal en vacaciones. El repositorio público no es el inventario privado.
