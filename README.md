# Marco Padilla Gómez · Proyectos

Web personal con mis proyectos públicos, presentados en 3D con partículas. Al elegir un proyecto, las partículas se transforman en un objeto que lo representa y reaccionan al ratón; al lado aparece la explicación.

## Cómo está hecha

- HTML, CSS y JavaScript sin paso de compilación; Three.js 0.170 cargado por `importmap`.
- Un único sistema de ~28.000 puntos (15.000 en móvil) con un shader propio que interpola entre dos formas con retardo por partícula, vórtice y estallido, repulsión del ratón en el espacio local del objeto y brillo independiente por miniatura.
- Las formas se generan por código (`js/shapes.js`): superficies de revolución, curvas paramétricas, grafos y texto muestreado desde un canvas.
- Postprocesado: bloom a media resolución en móvil, aberración cromática que se dispara durante la transición y compresión suave de las luces altas.
- Cada proyecto tiene su propia dirección limpia (`/pulso-pvpc`, `/vigia`, `/collacion`…), navegación con teclado (← → y Esc) y respeta `prefers-reduced-motion`.
- Español en las rutas de siempre e inglés bajo `/en` (`/en/vigia`…). La URL decide el idioma. Los textos en inglés están en `en/index.html`, `js/i18n/ui.js` y `js/i18n/projects.en.js`.

## Ejecutar en local

```bash
npx netlify-cli dev --dir .
```

(usa la regla de `netlify.toml` para que las rutas como `/marea` funcionen también en local).

## Pruebas

```bash
node --test tests/i18n.test.mjs
```

Fallan si a la versión inglesa le falta algún texto o si los dos HTML dejan de tener la misma estructura.
