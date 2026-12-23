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

const ANGLES = [
  ...[0, 20, 45].map((tilt) => ({ profile: "block", tilt })),
  { profile: "flat", tilt: 30 }, // the flat profile ignores the tilt
  ...[30, 45, 60].map((corner_tilt) => ({ profile: "corner", corner_tilt })),
];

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
    for (const angle of ANGLES) {
      for (const part of ["holder", "diffuser"]) await checkPart({ strip, ...angle, screw_holes: true, diffuser_shape: "round" }, part);
    }
  });
}

for (const printer of options("printer")) {
  test(`fitted lengths on ${printer}`, async () => {
    for (const profile of options("profile")) {
      const lengths = {};
      for (const length_mode of ["bed", "diagonal"]) {
        for (const part of ["holder", "diffuser"]) {
          const info = await checkPart({ printer, profile, left_end: "tab", right_end: "slot", length_mode, tilt: 30, corner_tilt: 35 }, part);
          assert.equal(info.fits, true);
          lengths[length_mode] = info.length;
        }
      }
      assert.ok(lengths.diagonal > lengths.bed);
    }
  });
}

test("a part that is too long is reported", async () => {
  assert.equal((await render({ printer: "bambu_180", custom_length: 400 }, "holder")).info.fits, false);
});

for (const profile of options("profile")) test(`extreme values of every number on the ${profile} profile`, async () => {
  for (const { name, type, min, max } of parameters) {
    if (type !== "number") continue;
    for (const value of [min, max]) {
      const values = { profile, left_end: "slot", right_end: "tab", printer: "custom", diffusion: "custom", screw_holes: true, tilt: 10, [name]: value };
      for (const part of ["holder", "diffuser"]) {
        await checkPart(values, part).catch((error) => assert.fail(`${name}=${value} ${part}: ${error.message}`));
      }
    }
  }
});

test("the diffuser snaps in without cutting into the holder or the strip", async () => {
  // Measures the overlap by extruding the 2D profiles.
  for (const angle of ANGLES) for (const diffuser_shape of options("diffuser_shape")) for (const snap_clearance of [0.05, 0.15, 0.5]) {
    const area = async (shape) => {
      const probe = `${source}\nlinear_extrude(1) { translate([-100, -100]) square(1); ${shape} }`;
      return volume(readStl((await render({ ...angle, diffuser_shape, snap_clearance }, "none", probe)).stl)) - 1;
    };
    const diffuser = "diffuser_profile();";
    assert.ok(await area(`intersection() { holder_profile(); ${diffuser} }`) < 1e-3);
    assert.ok(await area(`intersection() { strip_dummy(); ${diffuser} }`) < 1e-3);
    assert.ok(await area(`intersection() { holder_profile(); strip_dummy(); }`) < 1e-3);
    // Pulled out by 0.5 mm, the ridges must catch on the walls.
    const degrees = angle.profile === "flat" ? 0 : angle.tilt ?? angle.corner_tilt;
    const lifted = `rotate(${degrees}) translate([0, 0.5]) rotate(${-degrees}) diffuser_profile();`;
    assert.ok(await area(`intersection() { holder_profile(); ${lifted} }`) > 0.02);
  }
});

for (const profile of options("profile")) {
  test(`screw holes leave the rims of the ${profile} profile whole`, async () => {
    const angles = { block: [0, 10, 20, 25, 30, 35, 45], flat: [0], corner: [30, 40, 45, 50, 60] }[profile];
    for (const strip of ["custom", "hue_plus_v4"]) for (const angle of angles) for (const screw_head_diameter of [6.5, 10]) {
      const probe = `${source}
        translate([-200, -200, 0]) cube(1);
        difference() {
          intersection() {
            linear_extrude(part_length) holder_profile();
            rotate(${angle}) translate([-200, is_corner ? platform_v + 0.01 : floor_thickness + 0.01, 0]) cube(400);
            // The hole itself goes through the long leg of a corner.
            if (is_corner) corner_mirror() translate([-200, leg_wall + 0.01, 0]) cube(400);
            else translate([-200, 0, 0]) cube(400);
          }
          holder();
        }`;
      const values = { profile, strip, screw_head_diameter, screw_holes: true, tilt: angle, corner_tilt: angle, custom_length: 40 };
      const cut = volume(readStl((await render(values, "none", probe)).stl)) - 1;
      assert.ok(cut < 0.01, `${strip}, ${angle} degrees, head ${screw_head_diameter}: ${cut} mm3 cut away`);

      if (profile === "corner") continue;
      // The head has to end up below the strip.
      const head = `${source}
        translate([-200, -200, 0]) cube(1);
        intersection() {
          linear_extrude(part_length) strip_dummy();
          translate([(reach_left(screw_angle) + reach_right(screw_angle)) / 2 / cos(screw_lean), 0, part_length / 2])
            rotate([-90, 0, screw_lean]) cylinder(d = screw_head_diameter,
              h = screw_seat / cos(screw_lean) + screw_head_diameter / 2 * tan(screw_lean) + screw_cone - 0.01);
        }`;
      const raised = volume(readStl((await render(values, "none", head)).stl)) - 1;
      assert.ok(raised < 0.01, `${strip}, ${angle} degrees, head ${screw_head_diameter}: raises the strip`);
    }
  });
}

test("a long rounded diffuser is split into equal pieces", async () => {
  const height = async (custom_length) => {
    const { stl } = await render({ diffuser_shape: "round", custom_length, round_piece_length: 175 }, "diffuser");
    return bounds(readStl(stl))[2][1];
  };
  assert.ok(Math.abs(await height(170) - 170) < 0.01);
  assert.ok(Math.abs(await height(400) - 400 / 3) < 0.01);
});

test("connected pieces lock together without overlapping", async () => {
  for (const angle of ANGLES) for (const custom_strip_width of [4, 10, 30]) for (const connector_clearance of [0.05, 0.5]) {
    const overlap = async (gap) => {
      const probe = `${source}
        translate([-200, -200, 0]) cube(1);
        intersection() { holder(); translate([0, 0, part_length + ${gap}]) holder(); }`;
      const values = {
        ...angle, custom_strip_width, connector_clearance, custom_length: 40,
        left_end: "slot", right_end: "tab", screw_holes: true,
      };
      return volume(readStl((await render(values, "none", probe)).stl)) - 1;
    };
    const label = JSON.stringify({ ...angle, custom_strip_width, connector_clearance });
    assert.ok(await overlap(0) < 0.01, `overlaps: ${label}`);
    // Pulled apart, the dovetail has to catch.
    assert.ok(await overlap(3.5) > 0.05, `slides out: ${label}`);
  }
});

function volume(triangles) {
  return triangles.reduce((sum, [a, b, c]) => sum + (
    a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  ) / 6, 0);
}
