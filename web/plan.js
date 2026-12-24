// Works out which pieces make up a whole run. All sizes come from the model;
// this only divides lengths, matches the ends and counts.

export const MAX_CORNERS = 8;

export const CORNERS = ["vertical_inner", "vertical_outer", "horizontal_inner", "horizontal_outer"];

// Directions in the frame of a piece that runs along x with its back on z = 0.
const TURN = {
  horizontal_inner: [0, -1, 0],
  horizontal_outer: [0, 1, 0],
  vertical_inner: [0, 0, 1],
  vertical_outer: [0, 0, -1],
};

export const defaultRun = () => ({ stretches: [1000], corners: [], caps: true });

// Checks a saved run. Returns null if it cannot be used.
export function acceptRun(run) {
  const { stretches, corners, caps } = run ?? {};
  const valid = Array.isArray(stretches) && Array.isArray(corners) && typeof caps === "boolean"
    && corners.length <= MAX_CORNERS && stretches.length === corners.length + 1
    && stretches.every((mm) => Number.isFinite(mm) && mm > 0 && mm <= 20000)
    && corners.every((corner) => CORNERS.includes(corner));
  return valid ? { stretches: [...stretches], corners: [...corners], caps } : null;
}

const connected = { left_end: "slot", right_end: "tab" };

// Settings that make the model report the sizes needed for a plan.
export function sizeQueries(values, run) {
  const base = { ...values, ...connected, parts: "both" };
  return {
    straight: { ...base, piece: "straight", length_mode: "bed" },
    caps: { ...base, piece: "caps", left_end: "slot", right_end: "slot" },
    ...Object.fromEntries(run.corners.map((piece) => [piece, { ...base, piece }])),
  };
}

// sizes: the model's info for each entry of sizeQueries. Returns
// { items, problems }: the pieces from left to right, and a message for each
// stretch that does not work out.
export function planRun(run, sizes) {
  const { length: longest, shortestRunPiece: shortest } = sizes.straight;
  const last = run.stretches.length - 1;
  const items = [];
  const problems = run.stretches.map((stretch, i) => {
    const taken = (i > 0 ? sizes[run.corners[i - 1]].reach : 0)
      + (i < last ? sizes[run.corners[i]].reach : 0)
      + (run.caps ? ((i === 0) + (i === last)) * sizes.caps.length : 0);
    const left = stretch - taken;
    if (Math.abs(left) >= 0.1 || last === 0) {
      if (left < shortest) return { least: Math.ceil(taken + shortest) };
      const count = Math.ceil(left / longest - 1e-6);
      const length = Math.floor(left / count * 10 + 1e-6) / 10;
      if (length < shortest) return { bed: true };
      for (let n = 0; n < count; n++) items.push({ piece: "straight", length });
    }
    if (i < last) items.push({ piece: run.corners[i] });
    return null;
  });
  items.forEach((item, i) => {
    const outer = run.caps ? "slot" : "plain";
    item.left = i === 0 ? outer : "slot";
    item.right = i === items.length - 1 ? outer : "tab";
  });
  return { items, problems };
}

// Settings of one item, for the holder. The same settings make its diffuser.
export function itemValues(values, { piece, length, left, right }) {
  return {
    ...values, parts: "both", piece, left_end: left, right_end: right,
    ...(piece === "straight" ? { length_mode: "custom", custom_length: length } : {}),
  };
}

function capValues(values, ends = "both") {
  return {
    ...values, piece: "caps", cap_ends: ends, left_end: "slot", right_end: "slot",
    cap_cover: values.parts === "holder" ? "holder" : "diffuser",
  };
}

// The diffuser has no connectors, so pieces with different ends share one.
function diffuserValues(values, item) {
  const isJoined = [item.left, item.right].some((end) => end !== "plain");
  return itemValues(values, isJoined ? { ...item, left: "slot", right: "tab" } : item);
}

// The files to print: [{ part, count, name, detail, values }].
export function partsList(values, run, items) {
  const parts = new Map();
  const add = (part, name, detail, settings) => {
    const key = JSON.stringify([part, settings]);
    if (!parts.has(key)) parts.set(key, { part, count: 0, name, detail, values: settings });
    parts.get(key).count++;
  };
  const title = ({ piece, length }) => (piece === "straight" ? `Straight ${length} mm`
    : `${piece[0].toUpperCase()}${piece.slice(1).replace("_", " ")} corner`);
  if (values.parts !== "diffuser") {
    for (const item of items) {
      add("holder", `${title(item)}, holder`, `${item.left} on the left, ${item.right} on the right`, itemValues(values, item));
    }
    if (run.caps) add("holder", "End caps", "left and right", capValues(values));
  }
  if (values.parts !== "holder") {
    for (const item of items) add("diffuser", `${title(item)}, diffuser`, "", diffuserValues(values, item));
  }
  return [...parts.values()];
}

export function fileName(entry, index) {
  const name = entry.name.toLowerCase().replaceAll(",", "").replaceAll(" ", "-");
  const { left_end: left, right_end: right, piece } = entry.values;
  const ends = entry.part === "holder" && piece !== "caps" ? `-${left}-${right}` : "";
  return `${String(index + 1).padStart(2, "0")}-print-${entry.count}x-${name}${ends}.stl`;
}

// How to put the pieces of a run together, as lines of text.
export function assembly(run, items) {
  const corner = (piece) => piece.replace("_", " ");
  const pieces = items.map(({ piece, length, left, right }, i) => (
    `${i + 1}. ${piece === "straight" ? `straight ${length} mm` : `${corner(piece)} corner`} (${left} left, ${right} right)`
  ));
  return [
    "ASSEMBLE", "From left to right, seen from the front:",
    ...(run.caps ? ["- left end cap"] : []), ...pieces, ...(run.caps ? ["- right end cap"] : []), "",
    "Press each slot down over the tab of the piece before it.",
    ...(run.caps ? ["The end caps lock into the slots at both ends, without glue."] : []),
    "Some outer corners come as two halves. Glue those together.",
    "To put on a diffuser, hook one long side in first, then press the other side down until it clicks. If it does not fit, turn it around.",
    "Print one piece first to check the fit with your printer and strip.",
  ];
}

// Text file that goes along with the parts.
export function instructions(run, items, parts) {
  return [
    "LED strip holder, made with Striptease", "",
    "PRINT", ...parts.map((entry, i) => `${entry.count} x ${fileName(entry, i)}`), "",
    ...assembly(run, items), "",
  ].join("\n");
}

// Where every piece of the run goes: [{ part, values, matrix }], with the matrix
// row by row. `sizes` is the one given to planRun.
export function placeRun(values, run, items, sizes) {
  let origin = [0, 0, 0];
  let axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const placed = [];
  const add = (part, settings) => placed.push({
    part, values: settings,
    matrix: [0, 1, 2].flatMap((row) => [...axes.map((axis) => axis[row]), origin[row]]).concat(0, 0, 0, 1),
  });
  const move = (direction, distance) => { origin = origin.map((v, i) => v + direction[i] * distance); };
  const world = (v) => [0, 1, 2].map((row) => axes.reduce((sum, axis, i) => sum + axis[row] * v[i], 0));

  const hasHolder = values.parts !== "diffuser";
  if (run.caps && hasHolder) add("holder", capValues(values, "left"));
  for (const item of items) {
    if (hasHolder) add("holder", itemValues(values, item));
    if (values.parts !== "holder") add("diffuser", diffuserValues(values, item));
    if (item.piece === "straight") {
      move(axes[0], item.length);
      continue;
    }
    const { miter } = sizes[item.piece];
    const turn = TURN[item.piece];
    const forward = axes[0];
    const next = world(turn);
    move(forward, miter);
    move(next, miter);
    // The run now goes along `next`, and what pointed there points back.
    axes = axes.map((axis, i) => (i === 0 ? next : turn[i] === 0 ? axis : forward.map((v) => -v * turn[i])));
  }
  if (run.caps && hasHolder) add("holder", capValues(values, "right"));
  return placed;
}
