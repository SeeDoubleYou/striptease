# Striptease

A generator for 3D printable LED strip holders. Set the length, angle and strip
width, pick the parts you want, and export them for printing.

**[Open the generator](https://seedoubleyou.dev/striptease/)**

> **Status:** three holders with a flat or rounded snap-on diffuser work, in
> OpenSCAD and on the web page: a block, a low flat profile and a slim corner.
> Each comes as a straight piece, as four 90° corners and with end caps. A first
> test print showed a loose diffuser and a loose end cap. Both were redesigned, and
> that has not been test printed yet. The model has not been uploaded to MakerWorld.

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
  - end caps

  Corners are always 90°.

## Whole run or single piece

The page starts with a whole run: enter the length of each stretch, pick the
corners between them and choose end caps. It divides every stretch into equal
pieces that fit the printer, gives them matching tabs and slots, and lists how many
of each to print. One zip file holds all parts and the order to assemble them in.

Lengths go from left to right along the wall, up to the corner. Stretches on
either side of a corner include that corner.

"Single piece" makes one part at a time, with the same strip, shape and diffuser
settings. MakerWorld only has single pieces for now.

## Bambu Studio project

For Bambu Lab printers with a preset in the model, the page also makes a project
(`.3mf`) that opens in Bambu Studio, ready to slice:

- All copies are packed together on plates, with holders and diffusers
  on separate plates so that no plate needs a filament change.
- It starts from Bambu Lab's own 0.20 mm preset for the printer, with PLA Basic for
  the holder and PLA Basic or PLA Translucent for the diffuser. The plate type is
  textured PEI. Holders get an extra wall and more infill, diffusers are solid.
- Parts longer than 150 mm get a brim against curling, and rounded diffusers, which
  stand on their end, get a wider one.
- Slots of a tilted block or a slim corner have material above them. Only those get
  support, which the model draws (`render_part = "holder_support"`).

The files in `web/bambu/` hold those presets. `scripts/bambu-presets.mjs` makes them
again from an installed Bambu Studio. They come from
[Bambu Studio](https://github.com/bambulab/BambuStudio) 2.9.2, which is AGPL-3.0.

## Corners and end caps

| Piece | Where the run goes | Printing |
| --- | --- | --- |
| Horizontal inner | Turns on the same surface. A tilted light shines to the inside of the turn. | One piece |
| Horizontal outer | Turns on the same surface. A tilted light shines to the outside. | One piece |
| Vertical inner | On to the next surface, in a hollow corner such as wall to ceiling. | One piece, one arm stands up |
| Vertical outer | On to the next surface, around a protruding corner. | Two halves to glue |

The printing column is for the block and flat profiles. With the slim corner, the
piece in two halves is the horizontal outer corner for a light angle of up to 45°,
and the vertical outer corner above that. The others print in one piece.

The diffuser of a corner is one piece when its face is flat on the bed, and
otherwise two halves that each snap on.

End caps close the two ends of a run. Make them with the same settings as the
holder: a tab or slot gets a cap with the matching connector, and a plain end gets
a cap that presses on:

- On a slim corner, a peg fits in the hollow behind the strip. With strips of 6 mm
  or narrower that hollow is too small, so glue the cap on.
- On the other profiles, a lip goes around the holder and its diffuser. That makes
  the cap about 1.4 mm larger on each side.

## Diffuser clips

Each long side of the diffuser clips behind an edge. On a slim corner, or a block
tilted by more than 15°, an edge on the upper side would hang over the print bed. There
the diffuser clips behind a finger next to the strip instead, so that the holder
prints flat without supports. Such a diffuser fits only one way around.

Hook one long side of the diffuser in first, then press the other side down. If it
comes off too easily, increase `snap_grip`. If it is too tight, increase
`snap_clearance`. A holder and its diffuser need the same values.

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
