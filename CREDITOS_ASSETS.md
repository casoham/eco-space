# Créditos y licencias de recursos

| Recurso | Origen | Licencia / uso |
|---|---|---|
| Geometría, coordenadas, perfiles, zonas, colores (`assets/ecospace_data.js`) | Archivos oficiales del Equipo Eco Space (`geo_v2.py`, `ubicaciones_v4.csv`, `actualizar_regla.py`, fichas). Exportados sin cambios con `herramientas/exportar_datos.py` | Propiedad del equipo |
| Imágenes de referencia R06, Z01, R07 (`assets/referencias/`) | Carpeta `Solidos/02_zonas_y_ubicacion` del equipo. Copias byte a byte, sin editar | Propiedad del equipo |
| Three.js r128 y OrbitControls | Se cargan desde CDN (cdnjs / jsDelivr) cuando hay internet; **no se incluyen** en el ZIP | MIT © three.js authors |
| `assets/vendor/eco_three_lite.js` (motor de respaldo y OrbitControls genérico) | Escrito para esta entrega; implementa el subconjunto de la API de Three.js que usa el visor | Código propio del entregable |
| `assets/eco_core.js`, `assets/rutas.js`, `assets/eco_ambiente.js`, `assets/eco_loader.js`, `index.html`, `EcoSpace_Modelo_3D.html` (incluido el cubo de vistas) | Escritos para esta entrega | Código propio del entregable |
| Edificios, calle, personas, bicicletas, perros (entorno urbano y ambiente humano) | Modelados por código (cajas, cilindros, esferas y toros); fachadas dibujadas en canvas al cargar | Sin recursos externos |
| Textura del terreno | Redibujada en vectores desde las fórmulas oficiales; respaldo: textura oficial incluida en `ecospace_data.js` | Derivada de los datos del equipo |
| Tipografía | Fuentes del sistema (Helvetica Neue / Helvetica / Arial) | Del sistema operativo |
| Audio | Ninguno (los videos no llevan audio) | — |
| Láminas PDF | Generadas con Matplotlib a partir de los archivos oficiales (`herramientas/generar_laminas.py`) | Propiedad del equipo |
| Video MP4 (`demos/EcoSpace_Video_1min.mp4`) | Renderizado con el motor incluido en Chromium y montado con ffmpeg (libx264) | Propiedad del equipo |
| Imágenes del index (`assets/img/`, `laminas/web/`) | Capturas del propio modelo y láminas rasterizadas desde los PDF oficiales | Propiedad del equipo |
| Vista previa 360° (`assets/img/preview_360.mp4`) | Vuelta completa de la cámara alrededor del modelo, renderizada con el motor incluido (`herramientas/video/vuelta360.py`) | Propiedad del equipo |
| Estilo visual del index | Inspirado en la sección de diseño urbano de SOM (referencia elegida por el equipo): solo la estructura editorial; sin logotipos, textos ni imágenes de SOM | — |

No se usaron Google Maps, Google Street View, panoramas, fotografías ni modelos 3D de terceros. El entorno urbano es genérico: sin nombres de calles, barrios ni edificios reconocibles.

**Herramienta de IA:** Claude Opus 5.5 (Anthropic) generó esta entrega el 19/11/2026 y la versión 3 del sitio el 27/11/2026. Las versiones anteriores del proyecto citan otras herramientas en sus propios rótulos (por ejemplo, la Lámina 1 original del equipo indica «Claude Fable 5.2»). Ver el informe.
