# Historial de versiones del proyecto

| Etapa | Cambio |
|---|---|
| 21–24 dic. 2026 | Instalación inicial WhatsApp/Worker/D1, alimentador, reglas de privacidad y límites. Pruebas del webhook. |
| 27–28 dic. | Menús editables desde la segunda pestaña, navegación 8/0/9, rutas de submenús, títulos y controles de atención humana. |
| 29 dic., v2.2d | Bandeja privada y avisos móviles, pruebas y diagnóstico de notificaciones. |
| 29 dic., v2.3 | Contadores diarios, consulta privada de estadísticas. |
| 29 dic., v2.4–2.5 | Coexistencia de navegación automática y solicitudes humanas abiertas; exclusión configurable de números de prueba. |
| Script de informes v1.0 | Calendario semanal/quincenal/mensual, prueba previa, cobertura y prevención de duplicados. |
| 29 dic., paquete de réplica | Copia de v2.5 sanitizada, plantillas ficticias, esquema inicial reconstruido, guías y pruebas locales. |

## Fuentes consolidadas
- Documento real «Alimentador Bot», pestañas «Info Estudiantes 2027» y «Administración del bot» (lectura del 29/12/2026).
- Worker_EPJA_LGM_Paralelo_Informes_v2_5.zip: código de referencia. La usuaria informó implementación sin errores; no se auditó el despliegue en vivo.
- Codigo_Informes_Bot_EPJA_LGM.txt: script de correo.
- Paquete_Menus_EPJA_LGM.zip, Worker_EPJA_LGM_Avisos_Diagnostico.zip y Bot_EPJA_LGM_Instalacion.zip: versiones anteriores y contexto de configuración.
- Acuerdos y pruebas de los chats del proyecto (incluye exclusiones y calendario de informes).

La versión del repositorio tiene sustituciones deliberadas de URL, correo y IDs; conserva la lógica de la v2.5. No se recuperó el SQL original completo de la bandeja, avisos e informes: el nuevo esquema se dedujo de los accesos SQL del código. No ejecutar la creación de tablas como migración productiva.
