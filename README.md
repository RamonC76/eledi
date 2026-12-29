# Eledi

Eledi, de "El Editor": editor de fotos y video en español que funciona en el navegador. Producto de CorMen Data.

## Qué hace

- **Foto:** 24 herramientas de revelado con gestos, estilos, lista de ediciones, selección de persona, ropa, pelo y fondo, cambio de fondo, texto y restauración.
- **Crear:** personajes ficticios e ilustraciones desde texto.
- **Video:** anima fotos, corta tramos y silencios, añade filtros, efectos y subtítulos, y exporta.

Las fotos y los videos se procesan en el navegador y no se envían a ningún servidor.

## Cómo abrirla

No necesita compilación, pero sí un servidor local, porque el navegador no carga los modelos desde `file://`:

```
python3 -m http.server 8000
```

Después abre http://localhost:8000.

Las funciones "Pídelo con palabras" e "Ilustración desde texto" solo aparecen cuando la app se abre como artefacto en claude.ai.

## App para Android

El proyecto está en `android/`. Muestra esta misma app web, incluida dentro del APK, y funciona sin conexión: no pide permiso de internet. Requiere Android 10 o posterior.

- Abre fotos y videos con el selector del sistema, y convierte las fotos HEIC.
- Cada subtítulo de video tiene su propio estilo: se mueve arrastrándolo y se cambia su letra, tamaño, color, fondo y efecto de entrada y salida.
- Guarda los proyectos solos dentro del teléfono (`proyectos.js`, IndexedDB) para seguir editándolos después, renombrarlos o duplicarlos.
- Añade una canción del teléfono al video, con volumen, punto de inicio y fundidos.
- Guarda en `Pictures/Eledi` y `Movies/Eledi`, y puede compartir el resultado.
- Empieza en una pantalla de inicio y agrupa las opciones en cinco categorías fijas: Ajustes, Filtros, Retocar, Zonas y Formato. No incluye el creador de personajes.
- La foto queda siempre a la vista; las opciones no se desplazan en vertical en un teléfono en posición normal.
- Incluye el Borrador mágico, que rellena con IA dentro del teléfono (`Borrador.kt`). Si falta memoria, usa el relleno básico.
- Aparece en el menú Compartir de otras apps como "Editar en Eledi".

Para compilar hacen falta JDK 17 o posterior y el SDK de Android 36:

```
cd android
./gradlew assembleDebug
```

La versión final (`assembleRelease` y `bundleRelease`) se firma con los datos de `android/keystore.properties`, que nunca se sube al repositorio:

```
storeFile=/ruta/a/eledi.jks
storePassword=...
keyAlias=eledi
keyPassword=...
```

Los archivos web se copian solos al compilar: basta con editar los de la raíz.

## Archivos

| Archivo | Contenido |
|---|---|
| `index.html`, `estilo.css` | Interfaz y colores de marca |
| `app.js` | Lógica de la app: foto, personajes, video y guardado |
| `proyectos.js` | Proyectos guardados en el dispositivo |
| `contenedor.js` | Rehace la cabecera del video exportado para que dure lo que debe |
| `motor.js` | Operaciones de imagen, relleno de objetos y detección de zonas |
| `filtros.js` | Herramientas de revelado y estilos |
| `dibujo.js` | Escenas y personaje en SVG |
| `ia/` | MediaPipe Tasks Vision 0.10.21 y modelo `selfie_multiclass_256x256` |
| `android/` | App para Android (Kotlin) |
| `fuentes/`, `marca/` | Sora e Inter, e icono |

## Componentes de terceros

- MediaPipe, de Google: licencia Apache 2.0.
- Sora e Inter: SIL Open Font License 1.1.

Licencias de los componentes incluidos: [TERCEROS.md](TERCEROS.md).
