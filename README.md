# Marco Padilla Gómez · Estantería de proyectos

Web personal con mis proyectos públicos, presentados como una estantería en 3D hecha de partículas. Al elegir un proyecto, las partículas se transforman en un objeto que lo representa y reaccionan al ratón; al lado aparece la explicación.

## Cómo está hecha

- HTML, CSS y JavaScript sin paso de compilación; Three.js 0.170 cargado por `importmap`.
- Un único sistema de ~28.000 puntos (15.000 en móvil) con un shader propio que interpola entre dos formas con retardo por partícula, vórtice y estallido, repulsión del ratón en el espacio local del objeto y brillo independiente por miniatura.
- Las formas se generan por código (`js/shapes.js`): superficies de revolución, curvas paramétricas, grafos y texto muestreado desde un canvas.
- Postprocesado: bloom a media resolución en móvil, aberración cromática que se dispara durante la transición y compresión suave de las luces altas.
- Cada proyecto tiene su propia dirección limpia (`/pulso-pvpc`, `/borroo`…), navegación con teclado (← → y Esc) y respeta `prefers-reduced-motion`.

## Ejecutar en local

```bash
npx netlify-cli dev --dir .
```

(usa la regla de `netlify.toml` para que las rutas como `/borroo` funcionen también en local).
