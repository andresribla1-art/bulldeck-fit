# Forja: documento de traspaso (26-12-2026)

## (a) Contexto y decisiones

**Objetivo.** App personal, no comercial, de registro de gimnasio para Felix, en sustitución de Hevy. Offline, sin servidor, sin cuentas, sin librerías externas en ejecución. Interfaz en español (formato `es-DE` en números y fechas).

**Límite acordado.** Se inspira en Hevy, pero no copia su marca, interfaz, imágenes ni vídeos. Mantener ese criterio.

**Diseño.**
- Fondo OLED `#050506`, capas `#0E0E11` / `#16161A`, bordes hairline, tipografía del sistema, `tabular-nums`.
- Colores semánticos: azul = acciones, verde = completado, ámbar = calentamiento (W), morado = drop (D), rojo = fallo y borrado. El acento lima anterior se sustituyó.
- Sin rutinas semilla, sin botones gigantes apilados, sin micro-iconos repetidos.
- Barra de 4 pestañas y temporizador en el flujo (`#dock`), fuera del área con scroll: no tapan contenido.
- Objetivos táctiles de 44 pt, safe-area, `prefers-reduced-motion`, ancho mínimo 320 px.

**Código.**
- `index.html` es el artefacto final y se **genera**: `head.html` + `app.js` mediante `build.py` (inserta además el icono). Edita las fuentes y ejecuta `python3 build.py` (requiere Pillow). No edites solo `index.html`.
- JavaScript sin framework. Delegación de eventos con `data-a` / `data-v`, despachada en `act()`. Vistas como plantillas de texto; escapar siempre con `esc()`.
- Paneles en `<dialog id="sheet">`; diálogos propios `ask()` / `notify()` porque los nativos se bloquean en el visor.
- `guia.js` es opcional y define `window.GUIA = {m: {nombreNormalizado: [id, variante?]}, img: {id: [título, inicio, final]}}`.
- El perfil de Felix pide TypeScript estricto y arquitectura headless. Forja **no** lo cumple: es JS en un solo archivo por decisión de simplicidad.

**Prioridad visual.** Foto propia > ilustración de `guia.js` > esquema SVG de 2 poses (`PATTERNS`, `PATTERN_RULES`, `patternOf`) > mapa muscular (referencia anatómica).

### Datos y almacenamiento (contratos: no romper)
- `localStorage`, clave `forja.v1`: `{exercises, routines, workouts, active, restEnd, catalog: 4, showRpe}`.
- `exercise`: `{id, name, muscle, equipment, kind, mode, secondary, image, rest, note, fav, hidden}`
- `routine`: `{id, name, items: [{ex, sets, kg, target, note, rest, link, mode?}]}`
- `workout`: `{id, name, start, end, pausedMs, photo, items: [{ex, mode, kg, target, note, rest, link, sets: [{kg, reps, sec, rpe, type, done}]}]}`
- `active` añade `pausedAt` y `hold {k, at}`. `type`: N, W, D, F. `mode`: wr (kg × reps), wt (kg × seg), r (reps).
- IndexedDB `forja` v1, almacén `media`; las referencias son `idb:<id>`. La exportación incrusta las imágenes.
- Catálogo: 118 ejercicios con `id` = nombre.
- Los ejercicios se eliminan con `hidden`, para conservar el historial.
- Si `localStorage` es ilegible, no se sobrescribe (`corrupt`).

### Reglas de cálculo
- Volumen: `kg × reps`, solo en modo wr, sin series W.
- 1RM: Epley; excluye potencia, pliometría e isométricos.
- Récords según modo: peso y 1RM; reps; o peso y tiempo.
- Descanso: 90 s; 120 s en press de banca, sentadilla, peso muerto y modalidades distintas de fuerza.
- Superserie (`link`): el descanso empieza al cerrar la ronda.
- Valor fantasma: serie previa de la misma clase, luego kg objetivo (no en W), luego la última sesión.

### Datos actuales
`forja-mis-datos.json` (entregado aparte): 101 entrenamientos, 2270 series, 598656,6 kg de volumen, 159 ejercicios y 8 rutinas: Upper A Modelo Rugby, Pierna A Máquinas Sin Lumbar, Upper B Modelo Rugby, Pierna B Sin Lumbar, Upper Body, Piernas, Pull (Sin Carga Lumbar), Push (Grosor y Activación). Es la foto del momento de la importación: **no incluye** sesiones registradas después en el navegador. Para eso, exporta desde la app.

## (b) Funcionalidades

### Implementadas
- **Entrenamiento:** sesión libre o desde rutina; cronómetro por timestamps que sobrevive a recargas; pausa; series N/W/D/F; RPE 6–10 opcional; ANTERIOR copiable; valores fantasma; cronómetro por serie; temporizador de descanso (±15 s, saltar, sonido); notas; cambiar, subir o quitar ejercicio; superseries; deslizar para borrar; resumen con PR y foto; descartar con confirmación.
- **Rutinas:** crear, editar, duplicar, eliminar, objetivos, superseries, progresión (+2,5 kg o +1 serie, sobre la rutina o una copia), duración estimada y última vez.
- **Historial:** lista por meses, detalle con series y foto, eliminar.
- **Ejercicios:** catálogo, crear y editar, foto o URL https, favoritos, filtros, búsqueda sin acentos, récords y gráficas con rangos.
- **Progreso:** racha semanal, calendario, series y volumen por músculo (30 días), gráfica por ejercicio.
- **Herramientas:** calculadora de discos (barra 20 kg editable; 20 a 1,25 kg).
- **Guías:** 67 de 159 ejercicios con ilustración (48 de los 77 usados por Felix, 6 como variante); el resto con esquema.
- **Datos:** exportar, copiar JSON, restaurar por archivo o texto pegado, importar CSV de Hevy, borrar todo.
- **PWA:** caché offline con `sw.js` (`forja-v3`), icono para pantalla de inicio.

### Pendientes o no hechas (ninguna comprometida como tarea abierta)
- Prueba en un iPhone real.
- Confirmar con capturas de Hevy las rutinas Upper A, Pierna A y Upper B, reconstruidas desde una sola sesión cada una.
- Traducción al alemán (se ofreció, no se pidió).
- Ilustraciones para los ejercicios que hoy usan esquema.
- Músculos secundarios en el catálogo.
- `manifest.webmanifest` (no existe).

## (d) Cómo correr y publicar

### Local
```bash
cd forja
python3 build.py              # solo si cambiaste head.html o app.js (pip install pillow)
python3 -m http.server 8000   # abrir http://localhost:8000
```
Con `file://` no se registra el service worker.

### GitHub Pages
1. Crea un repositorio y sube el contenido de la carpeta `forja/` a la raíz, incluido `.gitignore`.
2. **No subas** `forja-mis-datos.json` ni el CSV.
3. Settings → Pages → Deploy from a branch → `main` / `(root)`.
4. Abre `https://USUARIO.github.io/REPO/`.

En cuentas gratuitas, Pages exige un repositorio público: el código será visible.

### iPhone / Safari
1. Abre la URL de Pages en Safari.
2. Compartir → **Añadir a pantalla de inicio** ("Zum Home-Bildschirm" en iPhone en alemán).
3. Abre la app **desde el icono** y restaura ahí el respaldo (Ajustes). La app instalada y Safari pueden tener almacenamientos separados.
4. Con conexión, ábrela dos veces; luego activa el modo avión y compruébala.

### Publicar cambios
- Al cambiar `guia.js`, sube la versión de `CACHE` en `sw.js` (`forja-v4`…). Se sirve primero desde caché y, sin ese cambio, no se actualiza.
- `index.html` usa red primero: se actualiza al abrir con conexión.

### Comprobación mínima antes de publicar
Restaurar un respaldo y verificar el número de sesiones; iniciar, marcar y guardar una sesión; recargar a mitad de sesión; exportar y volver a importar; abrir sin conexión.

## (e) Advertencias, limitaciones y deuda técnica

**Datos**
- Todo vive en el navegador. Borrar datos del sitio o perder el iPhone elimina el historial: exporta con regularidad.
- Cada dirección (visor de Claude, Pages, localhost) tiene su propio almacenamiento. No hay sincronización.
- Restaurar un JSON **reemplaza** todo.
- `localStorage` ronda los 5 millones de caracteres; hoy se usan unos 0,26.

**Privacidad**
- El JSON es un dato personal de entrenamiento: guárdalo fuera del repositorio.
- Las imágenes por URL externa revelan la IP a ese servidor. GitHub, como alojador de Pages, también registra la IP de quien visita.

**Funcionales**
- "Última vez" de una rutina se busca por nombre.
- El kg objetivo de una rutina no cambia solo.
- Los ejercicios de cuello figuran como "Full body".
- Los esquemas muestran el patrón, no la máquina ni la técnica; algunos son aproximados (vuelos posteriores aparece como elevación).
- Una app web no garantiza el aviso de descanso con el iPhone bloqueado.
- En el visor de Claude, la descarga pide confirmación y no se probó el funcionamiento sin conexión.

**Deuda técnica**
- `app.js` es monolítico, sin tipos ni módulos.
- Las pruebas fueron scripts de Playwright en Chromium (no WebKit); dependen de los datos personales y no van en el paquete.
- `tools/mkguia.py` (regenera `guia.js`) tiene rutas locales: clona `everkinetic/data`, ajusta `SRC` y coloca el JSON junto al script.
- El icono se dibuja en `build.py` con un azul distinto al de la interfaz.

## (c) Código
Archivos completos en `forja-traspaso.zip`: `index.html`, `guia.js`, `sw.js`, `head.html`, `app.js`, `build.py`, `tools/mkguia.py`, `.gitignore`, `CREDITS.md` y este documento.
