# Publicar en GitHub con seguridad

1. Descomprime el paquete. Revisa README, guías, código y plantillas; adapta la institución si corresponde. No copies aquí la configuración privada ni el alimentador real.
2. En GitHub crea un repositorio **privado** inicialmente, por ejemplo bot-epja-lgm. El repositorio no despliega el bot por sí solo.
3. En la interfaz web, Add file → Upload files; selecciona archivos y carpetas del paquete descomprimido (incluye .gitignore). Revisa el árbol antes de confirmar. Alternativa con Git:
```sh
git init
git add .
git status --short
git diff --cached --stat
git commit -m "Documentación y base de réplica BOT EPJA LGM"
git branch -M main
git remote add origin URL_DE_TU_REPOSITORIO
git push -u origin main
```
4. Comprueba con búsqueda local y GitHub que no están presentes tokens, claves JSON, contraseñas, números de pruebas, enlaces personales, copias D1 ni historiales de conversaciones. No confiar solo en .gitignore: un archivo ya versionado sigue en el historial.
5. Documenta qué versión probaste, con etiqueta de versión si procede. Si decides hacerlo público, verifica autorización sobre código, nombre institucional, autoría y licencia; no se ha elegido una licencia por ti.
6. Cada réplica conserva sus propios secretos y servicios. No publicar el QR real, historiales, archivos de credenciales o enlaces internos.
7. Si se comprometiera un secreto, revocarlo y generar reemplazo por el canal técnico apropiado; borrar una línea del repositorio no elimina su historial.
