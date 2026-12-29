# Manual para editar el alimentador

No necesitas programar. Solo necesitas permiso de edición en Google Docs, conexión a internet y un teléfono para comprobar WhatsApp. El documento guarda los cambios automáticamente; el bot renueva la información guardada al recibir consultas, con caché de hasta 30 segundos.

## ¿Qué pestaña usar?
- **Info Estudiantes 2027**: información de matrícula, exámenes libres e información general. No tocar el bloque Área: Configuración sin autorización técnica.
- **Administración del bot**: orden y opciones del menú principal, nombres visibles y atención humana disponible.

## Editar una respuesta
1. Abre Info Estudiantes 2027. Busca el tema con Ctrl + F.
2. Conserva el Área y las etiquetas Tema:, Estado:, Palabras clave:, Respuesta:. Cambia el texto después de Respuesta:. Puedes usar varios párrafos. No conviertas el guion en una tabla.
3. Usa un lenguaje sencillo y una extensión razonable (40–100 palabras orientativas), explica siglas. El mensaje completo con navegación debe caber en 3.000 caracteres, incluidos espacios. El bot no recorta la respuesta institucional para hacerla caber.
4. Verifica que los datos estén aprobados y que Estado sea PUBLICAR. Espera el guardado automático.
5. Escribe MENÚ desde WhatsApp, espera hasta 30 segundos si la versión anterior sigue en pantalla, selecciona el tema y comprueba el mensaje.

### Estados
| Estado | Resultado |
|---|---|
| PUBLICAR | Contenido disponible. La visibilidad del tema depende también de la ruta y menú. |
| PENDIENTE | Información sin aprobar, por defecto no aparece. No entregar borradores. |
| OCULTO u OCULTAR | Retira el tema manteniendo su texto. Se admiten variantes en minúscula. |

Para retirar una respuesta sin perderla, cambia Estado a OCULTO. Para reactivarla verifica contenido y usa PUBLICAR. Los padres ocultos o pendientes pueden afectar sus descendientes.

### Agregar una respuesta nueva
Duplica un bloque existente en el área correspondiente; evita duplicados y distingue títulos. Ejemplo ficticio:
```text
Tema: Horario de atención
Estado: PENDIENTE
Palabras clave: horario; atención; oficina; cuándo atienden
Respuesta: Escribir aquí
```
Cuando el horario esté confirmado, sustituye el marcador y usa PUBLICAR. Evita palabras clave ambiguas, especialmente si otra área usa el mismo término; el bot puede pedir elegir el área. Usa punto y coma para separar variantes. No incluyas secretos, números de prueba ni RUT o nombres de estudiantes.

## Menú principal
En Administración del bot:
```text
Área: Administración
Campo: Opciones del menú principal
Valor:
Matrículas EPJA
Exámenes libres
Información general
```
Para quitar una alternativa, borra solamente esa línea. El contenido del tema permanece en el alimentador, y puede seguir siendo accesible por texto. Para retirarlo también de consultas, revisa Estado. Para cambiar orden, mueve líneas (el bot numera solo). Para añadir acceso directo, escribe el nombre exacto de un tema PUBLICAR. Si hay duplicidad, escribe Área / Tema, por ejemplo Información general / Dirección y ubicación.

Para renombrar un área solo visualmente, añade:
```text
Campo: Nombre de Matrículas EPJA
Valor: Matrículas 2027
```
Mantén el nombre original del área en la lista y pestaña de respuestas. Puedes hacer lo mismo con Exámenes libres e Información general.

## Submenús
En Tema, usa una ruta separada por espacio, barra, espacio. Por ejemplo:
```text
Tema: Documentación / Estudiantes extranjeros / Sin RUT
Estado: PENDIENTE
Palabras clave: sin rut; ipe
Respuesta: Escribir aquí
```
La ruta forma niveles, y los temas con un comienzo común quedan agrupados. No escribas dos bloques con la misma ruta. Conserva un máximo orientativo de 30 opciones por menú, y títulos de hasta 100 caracteres; pon títulos cortos para que el menú sea legible.

## Vacaciones y atención humana
Busca Campo: Atención humana disponible. Para suspender, escribe Valor: NO. Para volver a habilitar, Valor: SI. Esto afecta la opción 9 en los menús; no desconecta el bot automático. El área de configuración técnica debe estar disponible para que realmente funcione. Cuando está apagada, el bot puede reemplazar textos viejos que sugieren la opción 9 por textos neutrales.

Números reservados: 8 (ATRÁS), 0 (MENÚ), 9 (Atención humana). Las opciones normales usan 1 a 7, 10, 11 y así sucesivamente. El equipo puede cambiar los nombres visibles de Atrás, Inicio y Atención humana en sus campos. No escribas estos números manualmente en respuestas. 0 y 8 no borran una solicitud humana ya abierta. CERRAR ATENCIÓN sí la finaliza.

## Revisión y recuperación
- Antes de cambiar algo importante, usa Archivo → Historial de versiones para identificar la versión anterior o crea una versión con nombre.
- Cambia una cosa a la vez. Prueba desde un teléfono autorizado usando MENÚ, números, palabra clave, volver atrás y volver a inicio.
- Si no aparece un tema, revisa su estado, área, título, ruta y lista del menú.
- Si el contenido no se actualiza, verifica guardado en línea y vuelve a consultar tras 30 s.
- Ante un error estructural, consulta el historial o pide ayuda. Solo restaura una versión si coordinaste con otros editores.
