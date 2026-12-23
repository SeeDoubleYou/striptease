# Striptease

A generator for 3D printable LED strip holders. Set the length, angle and strip
width, pick the parts you want, and export them for printing.

**[Open the generator](https://seedoubleyou.github.io/striptease/)**

> **Status:** three straight holders with a flat or rounded snap-on diffuser
> work, in OpenSCAD and on the web page: a block, a low flat profile and a slim
> corner. Corner pieces are not built yet. The fit has not been
> test printed, and the model has not been uploaded to MakerWorld yet.

## Two ways to use it

- **Web page:** configure, preview and export. Everything is generated in the
  browser; there is no server.
- **MakerWorld:** the same design as an editable OpenSCAD model in MakerLab, so
  Bambu Lab users can customize and print it from there.

## Planned features

- **Strip width:** presets by brand and version (such as Philips Hue Lightstrip
  V2), or a custom value.
- **Length:** presets by printer or bed size, or a custom value.
- **Profile:** a block that can tilt the light, a low flat profile, or a slim
  corner that sits against two surfaces.
- **Angle:** the tilt of the light, so the holder can aim the strip (for example
  45° under a cabinet). Sensible defaults, or a custom value.
- **Mounting:** flat surfaces for double-sided tape, with optional screw holes.
- **Connectors:** a wide tab or a slot on each end, to join pieces into a longer run.
- **Diffuser:** levels of diffusion based on the printing material.
- **Export selection:** any combination of these parts, each with or without a
  diffuser:
  - straight holder
  - horizontal corner, inner and outer
  - vertical corner, inner and outer

  Corners are always 90°.

## Design approach

One OpenSCAD model is the single source of truth for the geometry. The web page
runs that same model through OpenSCAD compiled to WebAssembly, so the page and
MakerWorld produce the same parts.

The page also builds its form from the customizer comments in the model, so a new
setting only has to be added to [`model/striptease.scad`](model/striptease.scad).

## Development

Needs Node.js 22 or later.

```sh
npm install
npm start   # builds dist/ and serves it on http://localhost:8080
npm test    # generates parts with OpenSCAD and checks them
```

`dist/` is a static site that any web host can serve. A GitHub Action tests and
builds every pull request, and publishes `main` to GitHub Pages. To use the model without
the page, open `model/striptease.scad` in OpenSCAD 2021.01 or later. Preview shows
both parts; set `render_part` to `"holder"` or `"diffuser"` before exporting.

Strip and printer sizes are in the tables in the model, each with the
manufacturer page it came from. Diffuser thicknesses are starting values, not
measurements.

## License

[GPL-3.0-or-later](LICENSE). OpenSCAD, which the web page will ship as
WebAssembly, is GPL licensed too.
