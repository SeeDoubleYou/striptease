import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CORNERS, acceptRun, defaultRun, fileName, instructions, partsList, placeRun, planRun, sizeQueries,
} from "../web/plan.js";
import { bounds, checkPart, parameters, readStl, render, source, volume } from "./helpers.mjs";

const defaults = Object.fromEntries(parameters.map(({ name, value }) => [name, value]));

async function makePlan(run, settings = {}) {
  const values = { ...defaults, ...settings };
  const sizes = {};
  for (const [name, query] of Object.entries(sizeQueries(values, run))) sizes[name] = (await render(query, "info")).info;
  return { values, sizes, ...planRun(run, sizes) };
}

test("a straight run is split into equal pieces that fit the printer", async () => {
  const run = { stretches: [1000], corners: [], caps: true };
  const { items, sizes, values, problems } = await makePlan(run);
  assert.deepEqual(problems, [null]);
  assert.deepEqual(items.map(({ left, right }) => [left, right]), [
    ["slot", "tab"], ["slot", "tab"], ["slot", "tab"], ["slot", "tab"], ["slot", "slot"],
  ]);
  const total = items.reduce((sum, { length }) => sum + length, 2 * sizes.caps.length);
  assert.ok(total <= 1000 && total > 999, String(total));
  const parts = partsList(values, run, items);
  assert.deepEqual(parts.map(({ count, part }) => [count, part]), [[4, "holder"], [1, "holder"], [1, "holder"], [5, "diffuser"]]);
  for (const { part, values: piece } of parts) assert.equal((await checkPart(piece, part)).fits, true);
  assert.equal(new Set(parts.map(fileName)).size, parts.length);
  assert.match(instructions(run, items, parts), /4 x 01-print-4x-straight-.*-holder-slot-tab\.stl/);
});

test("without caps the outer ends are plain", async () => {
  const single = await makePlan({ stretches: [150], corners: [], caps: false });
  assert.deepEqual(single.items, [{ piece: "straight", length: 150, left: "plain", right: "plain" }]);
  const { items } = await makePlan({ stretches: [300, 300], corners: ["vertical_inner"], caps: false });
  assert.equal(items[0].left, "plain");
  assert.equal(items.at(-1).right, "plain");
  for (let i = 1; i < items.length; i++) assert.deepEqual([items[i - 1].right, items[i].left], ["tab", "slot"]);
});

test("lengths that are too short are reported with the least length that works", async () => {
  const run = { stretches: [60, 500], corners: ["vertical_inner"], caps: true };
  const { problems } = await makePlan(run);
  assert.equal(problems[1], null);
  const again = await makePlan({ ...run, stretches: [problems[0].least, 500] });
  assert.deepEqual(again.problems, [null, null]);
});

test("a saved run is checked before use", () => {
  assert.deepEqual(acceptRun(defaultRun()), defaultRun());
  for (const bad of [null, {}, { ...defaultRun(), stretches: [] }, { ...defaultRun(), stretches: ["5"] },
    { stretches: [1, 2], corners: ["round"], caps: true }]) assert.equal(acceptRun(bad), null);
});

const settings = [{ tilt: 0 }, { tilt: 30 }, { profile: "flat" }, { profile: "corner", corner_tilt: 35 }, { profile: "corner", corner_tilt: 55 }];
for (const corner of CORNERS) {
  test(`a run with a ${corner} joins up and has the asked size`, async () => {
    for (const setting of settings) {
      const label = JSON.stringify(setting);
      const run = { stretches: [120, 130], corners: [corner], caps: true };
      const { values, items, sizes } = await makePlan(run, setting);
      const placed = placeRun(values, run, items, sizes).filter(({ part }) => part === "holder");
      assert.equal(placed.length, 5, label);
      const boxes = [];
      for (const { values: piece, matrix } of placed) {
        const points = readStl((await render(piece, "holder_placed")).stl).flat().map((p) => (
          [0, 4, 8].map((row) => matrix[row] * p[0] + matrix[row + 1] * p[1] + matrix[row + 2] * p[2] + matrix[row + 3])
        ));
        boxes.push(bounds([points]));
      }
      // The first cap starts at -2 mm. The corner of the wall, or the outside
      // edge of a turn on the wall, is one stretch further.
      const start = Math.min(...boxes.map(([x]) => x[0]));
      assert.ok(Math.abs(start + sizes.caps.length) < 0.01, `${label}: starts at ${start}`);
      if (corner !== "vertical_outer" && values.profile !== "corner") {
        // The caps also cover the diffuser, which can stick out a little.
        const end = Math.max(...boxes.slice(1, -1).map(([x]) => x[1]));
        assert.ok(Math.abs(end - start - 120) < 0.2, `${label}: spans ${end - start}`);
      }
      // Neighbors meet without overlapping, so each tab fills the next slot.
      const place = ({ values: piece, matrix }) => {
        const rows = [0, 1, 2, 3].map((row) => `[${matrix.slice(row * 4, row * 4 + 4).join()}]`);
        return { piece, matrix: `multmatrix([${rows.join()}])` };
      };
      // Each piece has its own parameters, so compare the finished parts.
      const all = placed.map(place);
      for (let i = 1; i < all.length; i++) {
        const shared = await overlap(all[i - 1], all[i]);
        assert.ok(shared < 0.05, `${label}: ${i - 1} and ${i} overlap ${shared} mm3`);
      }
    }
  });
}

async function overlap(a, b) {
  const shapes = [];
  for (const { piece, matrix } of [a, b]) {
    const triangles = readStl((await render(piece, "holder_placed")).stl);
    const index = new Map();
    const points = [];
    const faces = triangles.map((t) => t.map((p) => {
      const key = p.join();
      if (!index.has(key)) index.set(key, points.push(p) - 1);
      return index.get(key);
    }).reverse());
    shapes.push(`${matrix} polyhedron(${JSON.stringify(points)}, ${JSON.stringify(faces)});`);
  }
  const probe = `translate([-900, 0, 0]) cube(1); intersection() { ${shapes.join(" ")} }`;
  const code = `${source.replace("else if ($preview) assembly();", "")}\n${probe}`;
  return volume(readStl((await render({}, "none", code)).stl)) - 1;
}
