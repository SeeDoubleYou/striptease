// Makes web/bambu/: the printer, process and filament settings that go into an
// exported Bambu Studio project. They are Bambu Lab's own system presets, taken
// from an installed Bambu Studio, which also combines them into one file.
//
//   node scripts/bambu-presets.mjs <folder> <bambu-studio command...>
//
// <folder> is resources/profiles/BBL inside Bambu Studio. The command runs in a
// temporary folder, which it finds in $PWD.
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { PRINTERS } from "../web/bambu-printers.js";

const [profiles, command, ...args] = process.argv.slice(2);
if (!command) throw new Error("Usage: node scripts/bambu-presets.mjs <profiles folder> <command...>");
const output = fileURLToPath(new URL("../web/bambu", import.meta.url));

// Some presets are in subfolders.
const paths = {};
for (const kind of ["machine", "process", "filament"]) {
  const files = (await readdir(`${profiles}/${kind}`, { recursive: true })).filter((file) => file.endsWith(".json"));
  paths[kind] = new Map(files.map((file) => [basename(file, ".json"), `${profiles}/${kind}/${file}`]));
}

// Presets only list what differs from the preset they inherit from.
const LOCAL = ["name", "type", "from", "instantiation", "setting_id", "inherits", "include"];
async function preset(kind, name) {
  const own = JSON.parse(await readFile(paths[kind].get(name), "utf8"));
  const base = own.inherits ? await preset(kind, own.inherits) : {};
  for (const include of own.include ?? []) {
    const extra = await preset(kind, include);
    for (const key of LOCAL) delete extra[key];
    Object.assign(base, extra);
  }
  const { include, ...rest } = own;
  return { ...base, ...rest };
}

async function filamentFor(material, machine) {
  const names = [...paths.filament.keys()].filter((name) => name.startsWith(`${material} @`) && !name.endsWith("@base"));
  for (const name of names) {
    const filament = await preset("filament", name);
    if (filament.compatible_printers?.includes(machine.name)) return filament;
  }
  throw new Error(`No ${material} for ${machine.name}`);
}

// A small box, because Bambu Studio only saves a project that has an object.
function box() {
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i & 1) * 20, (i >> 1 & 1) * 20, (i >> 2) * 20].join(" "));
  const faces = ["021", "123", "456", "576", "015", "054", "237", "276", "046", "062", "137", "175"];
  return `solid box\n${faces.map((face) => `facet normal 0 0 0\nouter loop\n${[...face].map((i) => `vertex ${corners[i]}`).join("\n")}\nendloop\nendfacet`).join("\n")}\nendsolid box\n`;
}

async function projectSettings(settings) {
  const folder = await mkdtemp(`${process.env.PRESET_TMP ?? tmpdir()}/presets-`);
  for (const [name, content] of Object.entries(settings)) await writeFile(`${folder}/${name}.json`, JSON.stringify(content));
  await writeFile(`${folder}/box.stl`, box());
  execFileSync(command, [...args,
    "--load-settings", "machine.json;process.json", "--load-filaments", "holder.json;diffuser.json",
    // Slicing also fills in the settings for printers with two nozzles.
    "--slice", "0", "--export-3mf", "out.3mf", "box.stl"], { cwd: folder, stdio: ["ignore", "ignore", "inherit"] });
  const files = unzipSync(await readFile(`${folder}/out.3mf`));
  await rm(folder, { recursive: true });
  const result = JSON.parse(strFromU8(files["Metadata/project_settings.config"]));
  // The command line leaves these at the sizes for other numbers of filaments.
  const nozzles = result.nozzle_diameter.length;
  return {
    ...result,
    filament_colour: ["#3A3935", "#FFFFFF"],
    filament_map: ["1", "1"],
    flush_volumes_matrix: Array(nozzles).fill(["0", "280", "280", "0"]).flat(),
    flush_volumes_vector: Array(4).fill("140"),
    flush_multiplier: Array(nozzles).fill(result.flush_multiplier[0]),
    flush_multiplier_fast: Array(nozzles).fill(result.flush_multiplier_fast[0]),
    curr_bed_type: "Textured PEI Plate",
  };
}

for (const { id, name } of PRINTERS) {
  const machine = await preset("machine", `${name} 0.4 nozzle`);
  const process = await preset("process", machine.default_print_profile);
  const holder = await filamentFor("Bambu PLA Basic", machine);
  const make = async (material) => projectSettings({ machine, process, holder, diffuser: await filamentFor(material, machine) });
  const white = await make("Bambu PLA Basic");
  const translucent = await make("Bambu PLA Translucent");
  // Only what differs, because the rest is large.
  const changes = Object.fromEntries(Object.entries(translucent)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(white[key])));
  await writeFile(`${output}/${id}.json`, `${JSON.stringify({ settings: white, translucent: changes }, null, 1)}\n`);
  console.log(id, white.print_settings_id, white.filament_settings_id, Object.keys(changes).length);
}
