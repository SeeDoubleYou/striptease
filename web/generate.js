// Runs the OpenSCAD model. Used by the web worker and by the tests.
import { toDefines } from "./customizer.js";

const INFO_KEYS = [
  "length", "bodyWidth", "bodyHeight", "diffuserWidth", "faceThickness",
  "stripWidth", "stripHeight", "fits", "printAngle",
  "bedWidth", "bedDepth", "maxLength",
  "reach", "miter", "shortestRunPiece",
];

export async function generate(createOpenSCAD, source, values, renderPart) {
  const { file, log } = await run(createOpenSCAD, source, { ...values, render_part: renderPart }, "/part.stl");
  return { stl: file, info: parseInfo(log) };
}

// Returns a side view as { path, viewBox: [x, y, width, height] } for an SVG.
export async function generateSection(createOpenSCAD, source, values, renderPart) {
  const { file } = await run(createOpenSCAD, source, { ...values, render_part: renderPart }, "/part.svg");
  const svg = new TextDecoder().decode(file);
  return {
    path: svg.match(/<path d="([^"]*)"/)[1].replace(/\s+/g, " ").trim(),
    viewBox: svg.match(/viewBox="([^"]*)"/)[1].split(" ").map(Number),
  };
}

async function run(createOpenSCAD, source, values, output) {
  const log = [];
  const print = (text) => log.push(text);
  // A finished run leaves state behind, so every render gets a new instance.
  const openscad = (await createOpenSCAD({ print, printErr: print })).getInstance();
  openscad.FS.writeFile("/model.scad", source);
  const code = openscad.callMain([
    "/model.scad", "-o", output, "--backend=manifold",
    ...(output.endsWith(".stl") ? ["--export-format=binstl"] : []),
    ...toDefines(values),
  ]);
  const problems = log.filter((line) => /^(WARNING|ERROR)/.test(line));
  // Not every piece needs support, and OpenSCAD reports an empty model as a failure.
  const isEmpty = values.render_part === "holder_support" && !problems.length
    && log.some((line) => line.includes("top level object is empty"));
  if (isEmpty) return { file: new Uint8Array(), log };
  if (code !== 0 || problems.length) {
    throw new Error(problems.join("\n") || log.join("\n") || `OpenSCAD stopped with code ${code}`);
  }
  return { file: openscad.FS.readFile(output), log };
}

function parseInfo(log) {
  const line = log.find((entry) => entry.startsWith('ECHO: "STRIPTEASE"'));
  const [, ...numbers] = JSON.parse(`[${line.slice("ECHO: ".length)}]`);
  return Object.fromEntries(INFO_KEYS.map((key, index) => [key, numbers[index]]));
}
