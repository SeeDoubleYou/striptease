import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { arrange, brimWidth, buildProject, printArea, readMesh } from "../web/bambu.js";
import { PRINTERS } from "../web/bambu-printers.js";
import { CORNERS, partsList, planRun, sizeQueries } from "../web/plan.js";
import { bounds, options, parameters, readStl, render, volume } from "./helpers.mjs";

const defaults = Object.fromEntries(parameters.map(({ name, value }) => [name, value]));
const preset = async ({ id }) => JSON.parse(await readFile(new URL(`../web/bambu/${id}.json`, import.meta.url), "utf8"));

async function makeParts(run, settings) {
  const values = { ...defaults, ...settings };
  const sizes = {};
  for (const [name, query] of Object.entries(sizeQueries(values, run))) sizes[name] = (await render(query, "info")).info;
  const { items, problems } = planRun(run, sizes);
  assert.ok(problems.every((problem) => problem === null), JSON.stringify(problems));
  return Promise.all(partsList(values, run, items).map(async ({ part, count, name, values: piece }) => ({
    kind: part, count, name,
    stl: (await render(piece, part)).stl,
    support: part === "holder" ? (await render(piece, "holder_support")).stl : null,
  })));
}

test("the printer settings match the printers in the model", async () => {
  for (const printer of PRINTERS) {
    assert.ok(options("printer").includes(printer.bed));
    const { settings, translucent } = await preset(printer);
    assert.equal(settings.printer_settings_id, `${printer.name} 0.4 nozzle`);
    assert.match(translucent.filament_settings_id[1], /Translucent/);
    const { reach } = printArea(settings);
    const { info } = await render({ printer: printer.bed }, "info");
    assert.deepEqual([reach.right - reach.left, reach.back - reach.front], [info.bedWidth, info.bedDepth], printer.name);
  }
});

const RUNS = [
  [{ stretches: [1000], corners: [], caps: true }, { tilt: 30 }],
  [{ stretches: [500, 400, 400], corners: ["vertical_inner", "horizontal_outer"], caps: true }, { profile: "corner", diffuser_shape: "round" }],
  // The longest pieces leave less room for a brim.
  [{ stretches: [2480], corners: [], caps: false }, { profile: "flat" }],
];
for (const printer of PRINTERS) {
  test(`everything gets a place on the ${printer.name}`, async () => {
    const area = printArea((await preset(printer)).settings);
    for (const [run, settings] of RUNS) {
      const parts = (await makeParts(run, { ...settings, printer: printer.bed })).map((part) => {
        const mesh = readMesh(part.stl);
        return { ...part, mesh, brim: brimWidth(mesh, area) };
      });
      const plates = arrange(parts, area);
      assert.equal(plates.flatMap(({ items }) => items).length, parts.reduce((sum, { count }) => sum + count, 0));
      for (const { kind, items } of plates) {
        const boxes = items.map(({ part: { kind: partKind, mesh, brim }, x, y }) => {
          assert.equal(partKind, kind);
          return { left: x + mesh.min[0] - brim, right: x + mesh.max[0] + brim, front: y + mesh.min[1] - brim, back: y + mesh.max[1] + brim };
        });
        const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.front < b.back && b.front < a.back;
        boxes.forEach((box, i) => {
          assert.ok(box.left >= area.reach.left && box.right <= area.reach.right
            && box.front >= area.reach.front && box.back <= area.reach.back, JSON.stringify(box));
          if (area.blocked) assert.ok(!overlaps(box, area.blocked), "clear of the front left corner");
          assert.ok(boxes.slice(i + 1).every((other) => !overlaps(box, other)), "parts overlap");
        });
      }
    }
  });
}

test("slots get support exactly where they have a ceiling on the bed", async () => {
  const support = async (values) => readStl(await stlOf(values));
  const stlOf = async (values) => {
    const { stl } = await render({ left_end: "slot", right_end: "tab", ...values }, "holder_support");
    return stl.length ? stl : new Uint8Array(84);
  };
  for (const piece of ["straight", "horizontal_inner", "horizontal_outer", "vertical_outer"]) {
    assert.ok(volume(await support({ piece, tilt: 30 })) > 100, piece);
    assert.equal((await support({ piece, profile: "flat" })).length, 0);
    assert.equal((await support({ piece, tilt: 0 })).length, 0);
  }
  assert.ok(volume(await support({ profile: "corner" })) > 20);
  assert.equal((await support({ piece: "caps", tilt: 30 })).length, 0);
  // Here the arm with the slot stands up, unless both ends have one.
  assert.equal((await support({ piece: "vertical_inner", tilt: 30 })).length, 0);
  assert.ok(volume(await support({ piece: "vertical_inner", tilt: 30, right_end: "slot" })) > 100);
  for (const piece of ["straight", ...CORNERS]) {
    const values = { piece, tilt: 30, left_end: "slot", right_end: "slot" };
    const [, , z] = bounds(await support(values));
    assert.ok(Math.abs(z[0]) < 1e-3 && z[1] < 5, `${piece} from the bed up to the slot: ${z}`);
  }
});

test("a project refers to parts, plates and settings that exist", async () => {
  const parts = await makeParts(RUNS[0][0], RUNS[0][1]);
  const { file, plates } = buildProject(parts, await preset(PRINTERS[1]), { title: "<Test>", description: "a\nb", translucent: true });
  const files = Object.fromEntries(Object.entries(unzipSync(file)).map(([name, bytes]) => [name, strFromU8(bytes)]));
  const model = files["3D/3dmodel.model"];
  const settings = files["Metadata/model_settings.config"];
  assert.deepEqual(plates.map(({ name }) => name), ["Holders", "Diffusers"]);
  assert.equal(settings.match(/<plate>/g).length, 2);
  assert.match(model, /&#60;Test&#62;/);
  for (const [, path, id] of model.matchAll(/<component p:path="\/([^"]+)" objectid="(\d+)"/g)) {
    assert.match(files[path], new RegExp(`<object id="${id}"`));
    assert.match(settings, new RegExp(`<part id="${id}"`));
  }
  const placed = [...model.matchAll(/<item objectid="(\d+)"/g)].map((match) => match[1]);
  const listed = [...settings.matchAll(/key="object_id" value="(\d+)"/g)].map((match) => match[1]);
  assert.deepEqual(placed, listed);
  assert.equal(placed.length, parts.reduce((sum, { count }) => sum + count, 0));
  assert.match(settings, /subtype="support_enforcer"/);
  assert.match(files["Metadata/project_settings.config"], /PLA Translucent/);
});

test("a part that is taller than the printer is refused", async () => {
  const { stl } = await render({ diffuser_shape: "round", custom_length: 290, round_piece_length: 300 }, "diffuser");
  const settings = await preset(PRINTERS[0]);
  assert.throws(() => buildProject([{ kind: "diffuser", count: 1, name: "Diffuser", stl }], settings, { title: "" }), /290 mm tall/);
});
