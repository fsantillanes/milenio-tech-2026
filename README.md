# Lo mejor de Milenio Tech 2026

Pantalla táctil 16:9 para el especial de cierre de **Milenio Tech** en televisión.

## Cómo usarla en el estudio

1. Abre la URL de GitHub Pages en Chrome, a pantalla completa (`F` o el botón **Pantalla**).
2. En la vista general, toca una de las 5 columnas.
3. Dentro de un tema, las imágenes avanzan solas cada ~7.8 segundos (Ken Burns + crossfade de 1.2 s; configurable en `js/data.js → config`).
4. Toca izquierda/derecha, desliza, o usa los botones para avanzar a mano.
5. **Pausa** detiene el carrusel. **Volver**, `Esc` o **Inicio** regresan a las 5 columnas.
6. Con una columna abierta, toca cualquiera de las pestañas laterales para saltar a otro tema.
7. Teclas `1`–`5` abren esa columna desde la vista general.

## Cómo clonar esto a Política 2026

Copia el proyecto (o esta carpeta) y edita solo `js/data.js`:

- `SPECIAL.meta` — título del especial
- `SPECIAL.columns` — las 5 franjas (título, paleta, foto de portada, slides con dato corto)

La plantilla (`css/app.css`, `js/app.js`) no hay que tocarla.

## Créditos de imagen

Fotografías oficiales de producto y prensa de Apple, Samsung, Motorola, NVIDIA/ETNews, Google, OpenAI, Meta, Eight Sleep, Oura, Fitbit, Rockstar Games, Nintendo y YouTube, descargadas localmente en `assets/` para no depender de hotlinking en el aire.

## Ritmo y movimiento (config)

Todo el tiempo y la intensidad del movimiento se ajustan arriba de `js/data.js`, en `config`:
`slideMs` (7800), `fadeMs` (1200), `openMs` (900), `idleKenBurnsMs`, `kenBurns {min,max}`, `autoplay`.

## Reglas anti-flicker (iPad/Safari, TV)

- Sólo cambia de layout el ancho de las 5 columnas; fotos, textos y lower-third tienen tamaño fijo y se recortan.
- Todo lo animado es `transform`/`opacity` (Ken Burns, crossfade, barra de progreso, encabezado).
- Sin `backdrop-filter`, `mix-blend-mode` ni `filter` sobre capas animadas.
- `<img>` fijos con pre-decodificación (`img.decode()`) antes del crossfade; nunca se cambia el `src` en vivo.

## Herramientas

- `python3 tools/build_images.py` — regenera `assets/*.webp` en alta resolución (hasta 2400 px) desde `assets/src*`.
- `python3 tools/build_standalone.py` — genera `Milenio_Tech_2026_Interactivo.html` (un solo archivo, todo embebido, funciona sin internet).
