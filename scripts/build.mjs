// Assemble the static site in dist/. There is no bundling: the page loads the
// OpenSCAD model and the libraries as plain files.
//
// Browsers keep files for a while, so after an update a returning visitor could
// get the new index.html with old scripts. Everything else is therefore in
// folders named after their contents. The libraries have their own folder,
// because they are large and rarely change.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createOpenSCAD } from "openscad-wasm";
import { parseParameters } from "../web/customizer.js";
import { PREVIEWED } from "../web/form.js";
import { generateSection } from "../web/generate.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = `${root}/dist`;

await rm(dist, { recursive: true, force: true });
const app = `${dist}/app`;
const vendor = `${dist}/vendor`;
await mkdir(vendor, { recursive: true });
await cp(`${root}/web`, app, { recursive: true });
// Served as text, because some hosts refuse the unknown .scad file type.
await cp(`${root}/model/striptease.scad`, `${app}/striptease.scad.txt`);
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
  await cp(`${modules}/${from}`, `${vendor}/${to}`);
}
await buildPreviews();

const vendorName = await addHash("vendor");
for (const file of (await readdir(app)).filter((name) => /\.(js|html)$/.test(name))) {
  const text = await readFile(`${app}/${file}`, "utf8");
  await writeFile(`${app}/${file}`, text.replaceAll('"./vendor/', `"${file.endsWith(".html") ? "./" : "../"}${vendorName}/`));
}
await rename(`${app}/index.html`, `${dist}/index.html`);
// Apps remember the address of the preview image, so it must not change.
await rename(`${app}/share.png`, `${dist}/share.png`);
const appName = await addHash("app");
const page = await readFile(`${dist}/index.html`, "utf8");
await writeFile(`${dist}/index.html`, page.replace('href="style.css"', `href="${appName}/style.css"`)
  .replace('src="app.js"', `src="${appName}/app.js"`));
console.log("Built dist/");

// Renames a folder in dist/ to include a hash of its files. Returns the new name.
async function addHash(folder) {
  const hash = createHash("sha256");
  const files = await readdir(`${dist}/${folder}`, { recursive: true, withFileTypes: true });
  const paths = files.filter((file) => file.isFile()).map((file) => `${file.parentPath}/${file.name}`).sort();
  for (const path of paths) hash.update(path.slice(dist.length)).update(await readFile(path));
  const name = `${folder}-${hash.digest("hex").slice(0, 10)}`;
  await rename(`${dist}/${folder}`, `${dist}/${name}`);
  return name;
}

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
  await mkdir(`${app}/previews`);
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
        `${app}/previews/${name}-${value}.svg`,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}">${paths.join("")}</svg>\n`,
      );
    }
  }
}
