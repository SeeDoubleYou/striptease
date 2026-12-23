// Assemble the static site in dist/. There is no bundling: the page loads the
// OpenSCAD model and the libraries as plain files.
import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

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
  ["three/LICENSE", "three-LICENSE.txt"],
]) {
  await cp(`${modules}/${from}`, `${dist}/vendor/${to}`);
}
console.log("Built dist/");
