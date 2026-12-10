# Beta 3D style: design

Goal: one experimental style where every object is a basic 3D shape, the basis for future 3D sets.
- The style is hidden until Settings has EXPERIMENTAL FEATURES switched on (off by default). Then it appears in the Styles page marked BETA.
- Approach: keep the same simulation and the same rotations as the 2D classic style. Draw each object as a lit solid on the canvas (no WebGL needed at first): spheres for the core and orbs (radial gradient plus a specular dot), extruded polygons for darts and hexes (a darker offset copy for depth plus a lit top face), the shield as a thick lit tube section with a darker inner edge.
- A single light direction (top left) is used everywhere so objects agree. Shadows are soft blobs under objects.
- Up to three colourways, reusing the colourway system the other styles have.
- Later, a true 3D version (three.js from a CDN) can reuse the same object list: each enemy type maps to a mesh (tetra for dart, octa for swift, and so on).
- Work needed: add a theme entry in gyre-themes.js with a flag solid:true, a drawEnemy branch for it, the settings toggle (ui.set.exp) and a check in the Styles page.
