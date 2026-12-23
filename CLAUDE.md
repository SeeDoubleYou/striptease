# Striptease

Generator for 3D printable LED strip holders. See `README.md` for scope and
status.

## Rules

- Write code, identifiers and comments in English.
- All geometry lives in OpenSCAD. The web page passes parameters to it and never
  reimplements geometry in JavaScript.
- Generation runs client side. Do not add a server dependency.
- Verify strip, printer and bed dimensions against a manufacturer source, and
  record that source next to the preset. Do not fill in dimensions from memory.

## MakerWorld (Parametric Model Maker) constraints

There is little official documentation. These come from the Bambu Lab forum and
the [unofficial PMM docs](https://nelsonjchen.github.io/unofficial-makerworld-parametric-model-maker-openscad-docs/pmm-syntax-demo/),
so check them by uploading before relying on them.

- Keep the uploaded model self-contained. Only libraries installed by MakerWorld
  are available.
- Stay compatible with OpenSCAD 2021.01.
- Parameters use customizer comments: `/* [Tab] */`, `// [a, b]` for a dropdown,
  `// [min:step:max]` for a slider, `/* [Hidden] */` for internals.
- `mw_plate_1()`, `mw_plate_2()` and so on each define one print plate.
  `mw_assembly_view()` defines a preview that is not exported.
- A model with plate modules cannot offer STL downloads.
- 3MF generation fails if a part does not fit on the plate.
