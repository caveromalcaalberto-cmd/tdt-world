TDT WORLD – Prototipo 2.0

MEJORAS
- Catálogo JSON optimizado y deduplicado mediante un script reproducible.
- Conserva varias direcciones de reproducción cuando un canal aparece repetido.
- Búsqueda por canal/país/categoría, filtros y favoritos guardados en el dispositivo.
- Interfaz adaptable y botones grandes para facilitar el uso con mando de Fire TV.
- Flujo GitHub Actions preparado para regenerar catalog.json diariamente (05:17 UTC) y manualmente.

IMPORTANTE: EL CATÁLOGO DIARIO NO ESTÁ ACTIVADO HASTA PUBLICAR EL PROYECTO
El flujo automático incluido necesita que subas esta carpeta a un repositorio GitHub y habilites Actions. No hay servidor ni publicación automática configurados desde este ZIP. El catálogo.json se genera al ejecutar scripts/build_catalog.py.

PUBLICACIÓN PASO A PASO
1. Crea una cuenta gratuita en GitHub si todavía no tienes una.
2. Crea un repositorio nuevo, por ejemplo: tdt-world.
3. Sube el contenido de esta carpeta al repositorio, conservando .github/workflows/update-catalog.yml.
4. En GitHub, entra en Settings > Actions > General y permite los permisos de escritura del flujo (Read and write permissions).
5. Abre Actions y ejecuta “Update TDT WORLD catalogue” con Run workflow una primera vez.
6. Para publicar la web, activa GitHub Pages desde Settings > Pages, seleccionando la rama principal y la carpeta raíz (/).
7. Abre la dirección de GitHub Pages en Chrome Android o en el navegador de Fire TV. En Android puedes usar “Añadir a pantalla de inicio”.

FUENTE Y LÍMITES
- Fuente inicial: https://iptv-org.github.io/iptv/index.m3u
- El proyecto no desbloquea canales ni proporciona suscripciones de pago.
- Que una URL sea pública no significa automáticamente que su redistribución esté autorizada. Comprueba derechos y condiciones antes de publicar o compartir.
- No se garantiza que todos los streams funcionen. Algunos requieren el sitio/app oficial, bloquean reproducción externa o cambian de dirección.
- No se garantiza HD/4K; depende del emisor y la conexión.
- La detección de enlaces caídos y el cambio de URL no están implementados como monitorización real.
- La guía EPG/XMLTV todavía no está integrada porque requiere una fuente compatible y cobertura verificada.
- Este paquete sigue siendo una PWA/web app, NO un APK Android ni una aplicación nativa de Fire TV. Para APK nativo hace falta una fase Android TV separada.

GENERAR CATÁLOGO EN TU COMPUTADORA (Python 3 requerido)
  python3 scripts/build_catalog.py
El resultado será catalog.json en la carpeta principal.
