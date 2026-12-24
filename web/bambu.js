// Puts finished parts into a Bambu Studio project: a 3MF file with print plates
// and settings. The parts come from the model, this only places and labels them.
import { strToU8, zipSync } from "fflate";

const EDGE = 1; // free space between a brim and the edge of the bed
const GAP = 5; // between parts on a plate, or between their brims

// Settings that differ from Bambu Lab's standard 0.20 mm preset, for each kind.
const PRINT_SETTINGS = {
  // Solid enough around the connectors, which carry the load.
  holder: { wall_loops: 3, sparse_infill_density: "25%", sparse_infill_pattern: "gyroid" },
  // Solid, because any infill pattern shows up when the light is on. The other
  // wall generator prints the thin legs without gaps.
  diffuser: { sparse_infill_density: "100%", sparse_infill_pattern: "zig-zag", wall_generator: "arachne" },
};
// Only where the model asks for it, and never on top of the part itself.
const SUPPORT_SETTINGS = { enable_support: 1, support_type: "normal(manual)", support_on_build_plate_only: 1 };

// What a printer can reach, from the settings in bambu/.
export function printArea(settings) {
  const box = (points) => {
    const pairs = points.map((point) => point.trim().split("x").map(Number));
    const [x, y] = [0, 1].map((axis) => pairs.map((pair) => pair[axis]));
    return { left: Math.min(...x), right: Math.max(...x), front: Math.min(...y), back: Math.max(...y) };
  };
  const bed = box(settings.printable_area);
  // With two nozzles, everything is printed with the first (left) one.
  const [reach] = settings.extruder_printable_area ?? [];
  return {
    bed,
    reach: reach ? box(reach.split(",")) : bed,
    blocked: settings.bed_exclude_area?.length ? box(settings.bed_exclude_area) : null,
    height: Number(settings.printable_height),
  };
}

// Binary STL to { vertices: ["x y z"], triangles: [[a, b, c]], min, max }.
export function readMesh(stl) {
  const view = new DataView(stl.buffer, stl.byteOffset, stl.byteLength);
  const index = new Map();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const triangles = [];
  for (let i = 0; i < view.getUint32(80, true); i++) {
    const triangle = [0, 1, 2].map((corner) => {
      const point = [0, 1, 2].map((axis) => {
        const value = Number(view.getFloat32(84 + i * 50 + 12 + corner * 12 + axis * 4, true).toFixed(5));
        min[axis] = Math.min(min[axis], value);
        max[axis] = Math.max(max[axis], value);
        return value;
      });
      const key = point.join(" ");
      if (!index.has(key)) index.set(key, index.size);
      return index.get(key);
    });
    if (new Set(triangle).size === 3) triangles.push(triangle);
  }
  return { vertices: [...index.keys()], triangles, min, max };
}

// Long parts can curl up at their ends, and tall narrow ones can fall over.
export function brimWidth({ min, max }, { reach }) {
  const [width, depth, height] = [0, 1, 2].map((axis) => max[axis] - min[axis]);
  const isTall = height > 2.5 * Math.min(width, depth);
  const wanted = isTall ? 8 : Math.max(width, depth) > 150 ? 5 : 0;
  const room = Math.min(reach.right - reach.left - width, reach.back - reach.front - depth) / 2 - EDGE;
  return Math.max(0, Math.min(wanted, Math.floor(room * 2) / 2));
}

// Divides parts over plates, in rows from the back to the front.
// parts: [{ kind, count, mesh, brim }]. Returns plates as { kind, items }, where
// an item is { part, copy, x, y }: how far the part moves from the origin.
export function arrange(parts, area) {
  const { reach, blocked } = area;
  const left = reach.left + EDGE;
  const right = reach.right - EDGE;
  const front = reach.front + EDGE;
  const back = reach.back - EDGE;
  const middle = [(reach.left + reach.right) / 2, (reach.front + reach.back) / 2];
  // X1 and P1 printers cannot print in the front left corner.
  const leftAt = (y) => (blocked && y < blocked.back + EDGE ? Math.max(left, blocked.right + EDGE) : left);
  const plates = [];

  const copies = parts.flatMap((part) => {
    const [width, depth] = [0, 1].map((axis) => part.mesh.max[axis] - part.mesh.min[axis] + 2 * part.brim);
    return Array.from({ length: part.count }, (_, copy) => ({ part, copy, width, depth }));
  }).sort((a, b) => b.depth - a.depth || b.width - a.width);

  const addTo = (plate, item) => {
    const row = plate.rows.find((r) => r.depth >= item.depth - 0.01 && r.end + GAP + item.width <= right);
    if (row) {
      row.items.push({ ...item, start: row.end + GAP });
      row.end += GAP + item.width;
      return true;
    }
    const top = plate.rows.length ? plate.rows.at(-1).y - GAP : back;
    const y = top - item.depth;
    if (y < front || leftAt(y) + item.width > right) return false;
    plate.rows.push({ y, depth: item.depth, end: leftAt(y) + item.width, items: [{ ...item, start: leftAt(y) }] });
    return true;
  };

  for (const kind of ["holder", "diffuser"]) {
    const group = [];
    for (const item of copies.filter(({ part }) => part.kind === kind)) {
      if (group.some((plate) => addTo(plate, item))) continue;
      const plate = { kind, rows: [] };
      // A part that fills the bed diagonally stays where the model puts it.
      if (addTo(plate, item)) group.push(plate);
      else plates.push({ kind, items: [{ part: item.part, copy: item.copy, x: middle[0], y: middle[1] }] });
    }
    plates.push(...group.map(({ rows }) => {
      // Center the rows, without moving into the blocked corner.
      const lowest = rows.at(-1).y;
      const shift = (lowest - front) / 2;
      const down = rows.every((row) => leftAt(row.y - shift) <= row.items[0].start) ? shift
        : Math.max(0, Math.min(shift, lowest - (blocked?.back ?? 0) - EDGE));
      return {
        kind,
        items: rows.flatMap((row) => row.items.map(({ part, copy, start, depth }) => ({
          part,
          copy,
          x: start + (right - row.end) / 2 + part.brim - part.mesh.min[0],
          y: row.y - down + (row.depth - depth) / 2 + part.brim - part.mesh.min[1],
        }))),
      };
    }));
  }
  const names = { holder: "Holders", diffuser: "Diffusers" };
  return plates.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "holder" ? -1 : 1)).map((plate, i, all) => {
    const same = all.filter(({ kind }) => kind === plate.kind);
    return { ...plate, name: same.length > 1 ? `${names[plate.kind]} ${same.indexOf(plate) + 1}` : names[plate.kind] };
  });
}

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const metadata = (values) => Object.entries(values).map(([key, value]) => `<metadata key="${key}" value="${escape(value)}"/>`).join("\n");
const uuid = (n, rest) => `${n.toString(16).padStart(8, "0")}-${rest}`;
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
const MODEL = `${XML}<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">\n<metadata name="BambuStudio:3mfVersion">1</metadata>\n`;
const relationships = (list) => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n${list.map((target, i) => `<Relationship Target="${target}" Id="rel-${i + 1}" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>`).join("\n")}\n</Relationships>`;

function meshObject(id, { vertices, triangles }) {
  const points = vertices.map((vertex) => {
    const [x, y, z] = vertex.split(" ");
    return `<vertex x="${x}" y="${y}" z="${z}"/>`;
  });
  const faces = triangles.map(([a, b, c]) => `<triangle v1="${a}" v2="${b}" v3="${c}"/>`);
  return `<object id="${id}" p:UUID="${uuid(id, "81cb-4c03-9d28-80fed5dfa1dc")}" type="model"><mesh><vertices>\n${points.join("\n")}\n</vertices><triangles>\n${faces.join("\n")}\n</triangles></mesh></object>\n`;
}

// parts: [{ kind, count, name, stl, support }] with binary STL files. An empty
// `support` means that the part needs none. `preset` is a file from bambu/.
// Returns { file, plates }.
export function buildProject(parts, preset, { title, description = "", translucent = false }) {
  const settings = { ...preset.settings, ...(translucent ? preset.translucent : {}) };
  const area = printArea(settings);
  const objects = parts.map((part) => {
    const mesh = readMesh(part.stl);
    if (mesh.max[2] > area.height) {
      throw new Error(`${part.name} is ${Math.ceil(mesh.max[2])} mm tall, and this printer reaches ${area.height} mm.`);
    }
    return { ...part, mesh, brim: brimWidth(mesh, area) };
  });
  const plates = arrange(objects, area);

  // Bambu Studio shows all plates next to each other, in a grid.
  const columns = Math.ceil(Math.sqrt(plates.length));
  const plateOrigin = (i) => [
    (i % columns) * (area.bed.right - area.bed.left) * 1.2,
    -Math.floor(i / columns) * (area.bed.back - area.bed.front) * 1.2,
  ];

  const files = {};
  const resources = [];
  const objectSettings = [];
  let nextId = 1;
  for (const [i, object] of objects.entries()) {
    const pieces = [{ type: "normal_part", name: object.name, mesh: object.mesh }];
    if (object.support?.length) pieces.push({ type: "support_enforcer", name: "Support under the connector", mesh: readMesh(object.support) });
    for (const piece of pieces) piece.id = nextId++;
    object.id = nextId++;
    const path = `3D/Objects/object_${i + 1}.model`;
    files[path] = `${MODEL}<resources>\n${pieces.map(({ id, mesh }) => meshObject(id, mesh)).join("")}</resources>\n<build/>\n</model>`;
    resources.push(`<object id="${object.id}" p:UUID="${uuid(object.id, "61cb-4c03-9d28-80fed5dfa1dc")}" type="model"><components>\n${pieces.map(({ id }) => (
      `<component p:path="/${path}" objectid="${id}" p:UUID="${uuid(id, "b206-40ff-9872-83e8017abed1")}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`)).join("\n")}\n</components></object>`);
    objectSettings.push(`<object id="${object.id}">\n${metadata({
      name: object.name,
      extruder: object.kind === "holder" ? 1 : 2,
      ...PRINT_SETTINGS[object.kind],
      ...(object.brim ? { brim_type: "outer_only", brim_width: object.brim } : { brim_type: "no_brim" }),
      ...(pieces.length > 1 ? SUPPORT_SETTINGS : {}),
    })}\n${pieces.map(({ id, type, name }) => (
      `<part id="${id}" subtype="${type}">\n${metadata({ name, matrix: "1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1" })}\n</part>`)).join("\n")}\n</object>`);
  }

  // Copies count per object, in the order in which they are listed.
  const items = [];
  const copies = new Map();
  const plateSettings = plates.map((plate, i) => {
    const [originX, originY] = plateOrigin(i);
    const instances = plate.items.map(({ part, x, y }) => {
      const instance = copies.get(part) ?? 0;
      copies.set(part, instance + 1);
      const position = [originX + x, originY + y].map((v) => Number(v.toFixed(4)));
      items.push(`<item objectid="${part.id}" p:UUID="${uuid(items.length + 1, "b1ec-4553-aec9-835e5b724bb4")}" transform="1 0 0 0 1 0 0 0 1 ${position.join(" ")} 0" printable="1"/>`);
      return `<model_instance>\n${metadata({ object_id: part.id, instance_id: instance, identify_id: 1000 + items.length })}\n</model_instance>`;
    });
    const filaments = settings.filament_colour.length;
    return `<plate>\n${metadata({
      plater_id: i + 1, plater_name: plate.name, locked: false,
      // Both filaments go to the nozzle that `arrange` reckons with.
      ...(settings.nozzle_diameter.length > 1
        ? { filament_map_mode: "Manual", filament_maps: Array(filaments).fill(1).join(" ") } : {}),
    })}\n${instances.join("\n")}\n</plate>`;
  });

  // Bambu Studio only reads plates and settings from files that carry its own
  // name and version, so this is the version that the settings come from.
  const about = { Application: `BambuStudio-${settings.version}`, Title: title, Description: description };
  files["3D/3dmodel.model"] = `${MODEL}${Object.entries(about).map(([name, value]) => `<metadata name="${name}">${escape(value)}</metadata>\n`).join("")}<resources>\n${resources.join("\n")}\n</resources>\n<build p:UUID="2c7c17d8-22b5-4d84-8835-1976022ea369">\n${items.join("\n")}\n</build>\n</model>`;
  files["3D/_rels/3dmodel.model.rels"] = relationships(objects.map((_, i) => `/3D/Objects/object_${i + 1}.model`));
  files["Metadata/model_settings.config"] = `${XML}<config>\n${objectSettings.join("\n")}\n${plateSettings.join("\n")}\n</config>`;
  files["Metadata/project_settings.config"] = JSON.stringify(settings, null, 1);
  files["_rels/.rels"] = relationships(["/3D/3dmodel.model"]);
  files["[Content_Types].xml"] = `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n</Types>`;
  return { file: zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)]))), plates };
}
