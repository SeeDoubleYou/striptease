// Shared by the tests: runs the model and measures the STL files it makes.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createOpenSCAD } from "openscad-wasm";
import { parseParameters } from "../web/customizer.js";
import { generate } from "../web/generate.js";

export const source = await readFile(new URL("../model/striptease.scad", import.meta.url), "utf8");
export const parameters = parseParameters(source);
export const options = (name) => parameters.find((p) => p.name === name).options.map((o) => o.value);
export const render = (values, part, code = source) => generate(createOpenSCAD, code, values, part);

export const ANGLES = [
  ...[0, 20, 45].map((tilt) => ({ profile: "block", tilt })),
  { profile: "flat", tilt: 30 }, // the flat profile ignores the tilt
  ...[30, 45, 60].map((corner_tilt) => ({ profile: "corner", corner_tilt })),
];

export function readStl(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const triangles = [];
  for (let i = 0; i < view.getUint32(80, true); i++) {
    const at = (corner, axis) => view.getFloat32(84 + i * 50 + 12 + corner * 12 + axis * 4, true);
    triangles.push([0, 1, 2].map((corner) => [0, 1, 2].map((axis) => at(corner, axis))));
  }
  return triangles;
}

export function bounds(triangles) {
  const points = triangles.flat();
  return [0, 1, 2].map((axis) => {
    const values = points.map((point) => point[axis]);
    return [Math.min(...values), Math.max(...values)];
  });
}

// Every edge must be shared by triangles running in opposite directions.
function assertWatertight(triangles) {
  const edges = new Map();
  const key = (point) => point.join();
  for (const t of triangles) {
    for (let i = 0; i < 3; i++) {
      const [a, b] = [key(t[i]), key(t[(i + 1) % 3])];
      edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) ?? 0) + 1);
    }
  }
  for (const [edge, count] of edges) {
    const [a, b] = edge.split("|");
    assert.equal(edges.get(`${b}|${a}`), count, `open edge ${edge}`);
  }
}

export async function checkPart(values, part) {
  const { stl, info } = await render(values, part);
  const triangles = readStl(stl);
  assert.ok(triangles.length > 0);
  assertWatertight(triangles);
  const [x, y, z] = bounds(triangles);
  assert.ok(Math.abs(z[0]) < 1e-3, `rests on the bed, starts at ${z[0]}`);
  if (info.fits) {
    assert.ok(Math.max(-x[0], x[1]) <= info.bedWidth / 2 + 1e-3, "fits the bed width");
    assert.ok(Math.max(-y[0], y[1]) <= info.bedDepth / 2 + 1e-3, "fits the bed depth");
  }
  return info;
}

// Area of the faces that hang over more than 45 degrees above the bed. The snap
// grooves are left out: they are too shallow to need supports.
export async function overhang(values, part) {
  const smooth = source.replace("module groove(", "module groove(is_square = false) {}\nmodule unused_groove(");
  return overhangingArea(readStl((await render(values, part, smooth)).stl));
}

function overhangingArea(triangles) {
  return triangles.reduce((sum, [a, b, c]) => {
    const [u, v] = [b, c].map((p) => p.map((value, axis) => value - a[axis]));
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...normal);
    const onBed = Math.max(a[2], b[2], c[2]) < 0.01;
    return !onBed && normal[2] < -0.72 * length ? sum + length / 2 : sum;
  }, 0);
}

// Volume that two or more shapes have in common, in their model position.
export async function common(values, ...shapes) {
  const probe = `${source}
    translate([-400, -400, 0]) cube(1);
    intersection() { ${shapes.join(" ")} }`;
  return volume(readStl((await render(values, "none", probe)).stl)) - 1;
}

export function volume(triangles) {
  return triangles.reduce((sum, [a, b, c]) => sum + (
    a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  ) / 6, 0);
}
