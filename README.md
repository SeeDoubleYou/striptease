# Striptease

A generator for 3D printable LED strip holders. Set the length, angle and strip
width, pick the parts you want, and export them for printing.

> **Status:** just initialized. Nothing below is built yet.

## Two ways to use it

- **Web page:** configure, preview and export. Everything is generated in the
  browser; there is no server.
- **MakerWorld:** the same design as an editable OpenSCAD model in MakerLab, so
  Bambu Lab users can customize and print it from there.

## Planned features

- **Strip width:** presets by brand and version (such as Philips Hue Lightstrip
  V2), or a custom value.
- **Length:** presets by printer or bed size, or a custom value.
- **Angle:** sensible defaults, or a custom value.
- **Diffuser:** levels of diffusion based on the printing material.
- **Export selection:** any combination of these parts, each with or without a
  diffuser:
  - straight holder
  - horizontal corner, inner and outer
  - vertical corner, inner and outer

## Design approach

One OpenSCAD model is the single source of truth for the geometry. The web page
runs that same model through OpenSCAD compiled to WebAssembly, so the page and
MakerWorld produce the same parts.
