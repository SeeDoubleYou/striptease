// Assemble the static site in dist/. There is no bundling: the page loads the
// OpenSCAD model and the libraries as plain files.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createOpenSCAD } from "openscad-wasm";
import { parseParameters } from "../web/customizer.js";
import { PREVIEWED } from "../web/form.js";
import { generateSection } from "../web/generate.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = `${root}/dist`;

await rm(dist, { recursive: true, force: true });
await mkdir(`${dist}/vendor`, { recursive: true });
await cp(`${root}/web`, dist, { recursive: true });
// Served as text, because some hosts refuse the unknown .scad file type.
await cp(`${root}/model/striptease.scad`, `${dist}/striptease.scad.txt`);
await cp(`${root}/LICENSE`, `${dist}/LICENSE.txt`);

const modules = `${root}/node_modules`;
for (const [from, to] of [
  ["openscad-wasm/openscad.js", "openscad.js"],
  ["three/build/three.module.min.js", "three.module.min.js"],
  ["three/examples/jsm/controls/OrbitControls.js", "OrbitControls.js"],
  ["three/examples/jsm/loaders/STLLoader.js", "STLLoader.js"],
  ["fflate/esm/browser.js", "fflate.js"],
  ["fflate/LICENSE", "fflate-LICENSE.txt"],
  ["three/LICENSE", "three-LICENSE.txt"],
]) {
  await cp(`${modules}/${from}`, `${dist}/vendor/${to}`);
}
await buildPreviews();
console.log("Built dist/");

// Pictures for the shape selectors, drawn by the model with its default settings.
// All options of one selector share the same scale.
async function buildPreviews() {
  const source = await readFile(`${root}/model/striptease.scad`, "utf8");
  const colors = { wall: "#c79a1e", holder: "#1b1a17", strip: "#d9480f", diffuser: "#ffffff" };
  // Tilted, so that a horizontal corner shows which way it shines.
  const pieceValues = (piece) => (piece.startsWith("horizontal") ? { piece, tilt: 40, corner_length: 25 } : { piece, corner_length: 25 });
  const layersOf = (name, value) => Object.entries(colors).filter(([layer]) => (
    // Seen from above, the diffuser and the holder hide the strip.
    value.startsWith("horizontal") ? layer === "holder" || layer === "diffuser" : layer !== "wall" || name === "piece"
  ));
  await mkdir(`${dist}/previews`);
  for (const { name, options } of parseParameters(source).filter((p) => PREVIEWED.includes(p.name))) {
    const views = await Promise.all(options.map(async ({ value }) => {
      const layers = await Promise.all(layersOf(name, value).map(async ([part, color]) => (
        { color, ...await generateSection(createOpenSCAD, source,
          ...(name === "piece" ? [pieceValues(value), `${part}_icon`] : [{ [name]: value }, `${part}_section`])) }
      )));
      const left = Math.min(...layers.map(({ viewBox: [x] }) => x));
      const top = Math.min(...layers.map(({ viewBox: [, y] }) => y));
      const right = Math.max(...layers.map(({ viewBox: [x, , w] }) => x + w));
      const bottom = Math.max(...layers.map(({ viewBox: [, y, , h] }) => y + h));
      return { value, layers, left, top, right, bottom };
    }));
    const width = Math.max(...views.map((v) => v.right - v.left)) + 2;
    const height = Math.max(...views.map((v) => v.bottom - v.top)) + 2;
    for (const { value, layers, left, right, bottom } of views) {
      const box = [(left + right - width) / 2, bottom + 1 - height, width, height];
      const paths = layers.map(({ color, path }) => `<path fill="${color}" fill-rule="evenodd" d="${path}"/>`);
      await writeFile(
        `${dist}/previews/${name}-${value}.svg`,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}">${paths.join("")}</svg>\n`,
      );
    }
  }
}
