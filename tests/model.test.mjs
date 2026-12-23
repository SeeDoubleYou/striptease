import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createOpenSCAD } from "openscad-wasm";
import { parseParameters } from "../web/customizer.js";
import { generate } from "../web/generate.js";

const source = await readFile(new URL("../model/striptease.scad", import.meta.url), "utf8");
const parameters = parseParameters(source);
const options = (name) => parameters.find((p) => p.name === name).options.map((o) => o.value);
const render = (values, part, code = source) => generate(createOpenSCAD, code, values, part);

function readStl(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const triangles = [];
  for (let i = 0; i < view.getUint32(80, true); i++) {
    const at = (corner, axis) => view.getFloat32(84 + i * 50 + 12 + corner * 12 + axis * 4, true);
    triangles.push([0, 1, 2].map((corner) => [0, 1, 2].map((axis) => at(corner, axis))));
  }
  return triangles;
}

function bounds(triangles) {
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

async function checkPart(values, part) {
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

test("the form covers every setting in the model", () => {
  assert.ok(parameters.length >= 20);
  for (const p of parameters) {
    assert.ok(p.label && p.tab, p.name);
    if (p.type === "choice") assert.ok(p.options.some((o) => o.value === p.value), p.name);
    if (p.type === "number") assert.ok(p.min <= p.value && p.value <= p.max && p.step > 0, p.name);
  }
});

for (const strip of options("strip")) {
  test(`strip ${strip} at several tilts, with screws`, async () => {
    for (const tilt of [0, 20, 45]) {
      for (const part of ["holder", "diffuser"]) await checkPart({ strip, tilt, screw_holes: true }, part);
    }
  });
}

for (const printer of options("printer")) {
  test(`fitted lengths on ${printer}`, async () => {
    const lengths = {};
    for (const length_mode of ["bed", "diagonal"]) {
      for (const part of ["holder", "diffuser"]) {
        const info = await checkPart({ printer, length_mode, tilt: 30 }, part);
        assert.equal(info.fits, true);
        lengths[length_mode] = info.length;
      }
    }
    assert.ok(lengths.diagonal > lengths.bed);
  });
}

test("a part that is too long is reported", async () => {
  assert.equal((await render({ printer: "bambu_180", custom_length: 400 }, "holder")).info.fits, false);
});

test("the extreme values of every number still give printable parts", async () => {
  for (const { name, type, min, max } of parameters) {
    if (type !== "number") continue;
    for (const value of [min, max]) {
      const values = { printer: "custom", diffusion: "custom", screw_holes: true, tilt: 10, [name]: value };
      for (const part of ["holder", "diffuser"]) {
        await checkPart(values, part).catch((error) => assert.fail(`${name}=${value} ${part}: ${error.message}`));
      }
    }
  }
});

test("the diffuser snaps in without cutting into the holder or the strip", async () => {
  // Measures the overlap by extruding the 2D profiles.
  for (const tilt of [0, 45]) for (const snap_clearance of [0.05, 0.15, 0.5]) {
    const area = async (shape) => {
      const probe = `${source}\nlinear_extrude(1) { translate([-100, -100]) square(1); ${shape} }`;
      return volume(readStl((await render({ tilt, snap_clearance }, "none", probe)).stl)) - 1;
    };
    const diffuser = "rotate(tilt) diffuser_profile();";
    assert.ok(await area(`intersection() { holder_profile(); ${diffuser} }`) < 1e-3);
    assert.ok(await area(`intersection() { strip_dummy(); ${diffuser} }`) < 1e-3);
    assert.ok(await area(`intersection() { holder_profile(); strip_dummy(); }`) < 1e-3);
    // Pulled out by 0.5 mm, the ridges must catch on the walls.
    const lifted = "rotate(tilt) translate([0, 0.5]) diffuser_profile();";
    assert.ok(await area(`intersection() { holder_profile(); ${lifted} }`) > 0.02);
  }
});

function volume(triangles) {
  return triangles.reduce((sum, [a, b, c]) => sum + (
    a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  ) / 6, 0);
}
