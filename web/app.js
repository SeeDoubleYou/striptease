import { strToU8, zipSync } from "fflate";
import { PRINTERS } from "./bambu-printers.js";
import { buildProject } from "./bambu.js";
import { parseParameters } from "./customizer.js";
import { accept, buildForm, defaults, isCaps, isTurn } from "./form.js";
import {
  acceptRun, assembly, defaultRun, fileName, instructions, partsList, placeRun, planRun, sizeQueries,
} from "./plan.js";
import { buildRunForm } from "./run.js";
import { saveFile } from "./save.js";
import { createViewer } from "./viewer.js";

const STORAGE_KEY = "striptease-settings";
const RUN_KEY = "striptease-run";
const PRINTER_KEY = "striptease-bambu-printer";
const $ = (id) => document.getElementById(id);
const showStatus = (text) => { $("status").textContent = text; };
const showMessage = (text, done = false) => {
  $("message").textContent = text;
  $("message").classList.toggle("done", done);
};

let source;
let values;
let view = "mounted";
let info = null;
let mode = "run"; // or "single"
let run = defaultRun();
let plan = null; // { items, sizes, parts } of the run on screen
let runForm;

// The worker handles one request at a time.
const worker = new Worker(new URL("worker.js", import.meta.url), { type: "module" });
const pending = new Map();
let nextId = 0;
const ready = new Promise((resolve, reject) => {
  worker.onerror = (event) => {
    const error = new Error(event.message || "OpenSCAD could not be loaded.");
    reject(error);
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  };
  worker.onmessage = ({ data }) => {
    if (data.ready) return resolve();
    const request = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error));
    else request.resolve(data.results);
  };
});

// Pieces of a run return in many previews, so keep the latest ones.
const cache = new Map();
const CACHE_SIZE = 60;

async function renderCached(name, settings) {
  const key = JSON.stringify([name, settings]);
  const result = cache.get(key) ?? (await renderParts([name], settings))[name];
  cache.delete(key);
  cache.set(key, result);
  if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
  return result;
}

async function renderParts(names, settings) {
  await ready;
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, source, values: settings, renderParts: names });
  });
}

const chosenParts = (settings) => {
  if (isCaps(settings)) return ["holder"];
  return settings.parts === "both" ? ["holder", "diffuser"] : [settings.parts];
};

// While a render runs, only remember that another one is needed. That way
// dragging a slider does not queue up a render for every step.
let rendering = false;
let stale = false;

async function updatePreview(viewer) {
  stale = true;
  if (rendering) return;
  rendering = true;
  while (stale) {
    stale = false;
    if (mode === "run") {
      await previewRun(viewer);
      continue;
    }
    const settings = values;
    const plate = view === "plate";
    const kinds = chosenParts(settings);
    if (!plate && isCaps(settings)) kinds.push("context");
    else if (!plate && settings.parts !== "diffuser") kinds.push("strip");
    try {
      const results = await renderParts(kinds.map((kind) => (plate ? kind : `${kind}_view`)), settings);
      const list = Object.values(results);
      info = list[0].info;
      const toggled = !plate && chosenParts(settings).length === 2;
      $("diffuser-toggle").hidden = !toggled;
      viewer.setDiffuserVisible(!toggled || $("show-diffuser").checked);
      viewer.show(kinds.map((kind, i) => ({ kind, stl: list[i].stl.buffer })), {
        plate, info,
        framingKey: `${plate}/${settings.piece}/${settings.parts}/${settings.profile}/${settings.left_end}/${settings.right_end}/${Math.round(info.length / 40)}/${info.bedWidth}x${info.bedDepth}`,
      });
      showSizes(settings);
      showStatus("");
    } catch (error) {
      console.error(error);
      info = null;
      showStatus("These settings could not be generated.");
      showMessage(error.message);
    }
    updateButtons();
  }
  rendering = false;
}

async function previewRun(viewer) {
  const settings = values;
  const plate = view === "plate";
  plan = null;
  updateButtons();
  try {
    const sizes = {};
    for (const [name, query] of Object.entries(sizeQueries(settings, run))) {
      sizes[name] = (await renderCached("info", query)).info;
    }
    if (stale) return;
    const { items, problems } = planRun(run, sizes);
    runForm.showProblems(problems);
    if (problems.some(Boolean)) {
      runForm.showParts([]);
      showStatus("");
      showMessage("One of the lengths does not work with these pieces. See the note below it.");
      return;
    }
    const parts = partsList(settings, run, items);
    runForm.showParts(parts);

    const wanted = plate ? parts.map((entry) => ({ ...entry, name: entry.part }))
      : placeRun(settings, run, items, sizes).map((entry) => ({ ...entry, name: `${entry.part}_placed` }));
    const shown = [];
    for (const { part, name, values: piece, matrix } of wanted) {
      const result = await renderCached(name, piece);
      if (stale) return;
      shown.push({ kind: part, stl: result.stl.buffer, matrix, info: result.info });
    }
    info = sizes.straight;
    const toggled = !plate && settings.parts === "both";
    $("diffuser-toggle").hidden = !toggled;
    viewer.setDiffuserVisible(!toggled || $("show-diffuser").checked);
    viewer.show(shown, {
      plate, info,
      // A run that goes up the next wall would otherwise show its back.
      fromLeft: run.corners.find((corner) => corner.startsWith("vertical")) === "vertical_inner",
      framingKey: `run/${plate}/${settings.parts}/${settings.profile}/${JSON.stringify(run)}/${parts.length}/${info.bedWidth}x${info.bedDepth}`,
    });
    showRunSizes(settings, parts);
    const tooBig = shown.some((entry) => !entry.info.fits);
    showMessage(tooBig ? "Some parts are too large for this printer." : "");
    plan = { items, parts };
    showStatus("");
  } catch (error) {
    console.error(error);
    showStatus("These settings could not be generated.");
    showMessage(error.message);
  }
  updateButtons();
}

function showRunSizes(settings, parts) {
  showSizes({ ...settings, piece: "straight" });
  $("size-parts").textContent = parts.reduce((sum, { count }) => sum + count, 0);
  $("size-parts").parentElement.hidden = false;
  $("size-length").parentElement.hidden = true;
}

async function downloadRun() {
  const { items, parts } = plan;
  const settings = values;
  $("download-run").disabled = true;
  try {
    const files = { "read-me.txt": strToU8(instructions(run, items, parts)) };
    for (const [i, entry] of parts.entries()) {
      showMessage(`Making part ${i + 1} of ${parts.length}…`, true);
      files[fileName(entry, i)] = (await renderCached(entry.part, entry.values)).stl;
    }
    const filename = `striptease-${settings.profile}-run.zip`;
    await saveFile(filename, zipSync(files), "application/zip");
    showMessage(`Saved ${filename}. It holds ${parts.length} files to print and a list of how many you need of each.`, true);
  } catch (error) {
    if (error.code !== "declined") showMessage(`Saving failed. ${error.message}`);
  }
  updateButtons();
}

// A project for Bambu Studio, with everything on plates and ready to slice.
async function downloadProject() {
  const settings = values;
  const { items, parts } = mode === "run" ? plan
    : { parts: chosenParts(settings).map((part) => ({ part, count: 1, name: singleName(settings, part), values: settings })) };
  const printer = PRINTERS.find(({ id }) => id === $("project-printer").value);
  const wholeRun = mode === "run" ? structuredClone(run) : null;
  $("download-project").disabled = true;
  try {
    const made = [];
    for (const [i, entry] of parts.entries()) {
      showMessage(`Making part ${i + 1} of ${parts.length}…`, true);
      const { stl } = await renderCached(entry.part, entry.values);
      const support = entry.part === "holder" ? (await renderCached("holder_support", entry.values)).stl : null;
      made.push({ kind: entry.part, count: entry.count, name: entry.name, stl, support });
    }
    const response = await fetch(new URL(`bambu/${printer.id}.json`, import.meta.url));
    if (!response.ok) throw new Error(`The printer settings could not be loaded (${response.status}).`);
    const { file, plates } = buildProject(made, await response.json(), {
      title: "LED strip holder, made with Striptease",
      description: wholeRun ? assembly(wholeRun, items).join("\n") : "",
      translucent: settings.diffuser_material === "translucent",
    });
    const filename = `striptease-${settings.profile}-${wholeRun ? "run" : settings.piece.replace("_", "-")}-${printer.id}.3mf`;
    await saveFile(filename, file, "model/3mf");
    const count = plates.length === 1 ? "1 plate" : `${plates.length} plates`;
    showMessage(`Saved ${filename} with ${count}. Open it in Bambu Studio on a computer, check the filaments and slice.`, true);
  } catch (error) {
    if (error.code !== "declined") showMessage(`Saving failed. ${error.message}`);
  }
  updateButtons();
}

function singleName(settings, part) {
  if (isCaps(settings)) return "End caps";
  const piece = settings.piece.replace("_", " ");
  return `${piece[0].toUpperCase()}${piece.slice(1)}${isTurn(settings) ? " corner" : ""}, ${part}`;
}

// Offers the Bambu Lab printers with the chosen bed size.
function updatePrinters() {
  const select = $("project-printer");
  const printers = PRINTERS.filter(({ bed }) => bed === values.printer);
  $("project").hidden = !printers.length;
  if (select.dataset.bed === values.printer) return;
  select.dataset.bed = values.printer;
  select.replaceChildren(...printers.map(({ id, name }) => new Option(name.replace("Bambu Lab ", ""), id)));
  try {
    const saved = localStorage.getItem(PRINTER_KEY);
    if (printers.some(({ id }) => id === saved)) select.value = saved;
  } catch { /* See loadSettings. */ }
}

function showSizes(settings) {
  const mm = (value) => `${Number(value.toFixed(1))} mm`;
  const caps = isCaps(settings);
  const diffuserOnly = !chosenParts(settings).includes("holder");
  $("size-parts").parentElement.hidden = true;
  $("size-length").parentElement.hidden = false;
  $("size-length").textContent = mm(info.length);
  $("size-length").previousElementSibling.textContent = isTurn(settings) ? "Longest side" : caps ? "Cap length" : "Length";
  $("size-width").textContent = mm(diffuserOnly ? info.diffuserWidth : info.bodyWidth);
  $("size-height").textContent = mm(info.bodyHeight);
  $("size-width").previousElementSibling.textContent = diffuserOnly ? "Width" : "Holder width";
  $("size-height").parentElement.hidden = diffuserOnly;
  $("size-face").textContent = mm(info.faceThickness);
  $("size-face").parentElement.hidden = !chosenParts(settings).includes("diffuser");
  $("sizes").hidden = false;
  showMessage(info.fits ? "" : tooLarge(settings));
}

function tooLarge(settings) {
  const longest = Math.floor(info.maxLength);
  if (isCaps(settings)) return "These caps do not fit on this printer together. Make them one at a time.";
  if (!isTurn(settings)) return `Too long for this printer. The longest piece that fits is ${longest} mm.`;
  return `Too large for this printer. ${longest >= 20 ? `Sides of up to ${longest} mm fit.` : "Choose a larger one."}`;
}

function updateButtons() {
  const wholeRun = mode === "run";
  updatePrinters();
  $("download-project").disabled = wholeRun ? !plan : !info;
  $("download-run").hidden = !wholeRun;
  $("download-run").disabled = !plan;
  $("download-holder").textContent = isCaps(values) ? "End caps STL" : "Holder STL";
  for (const part of ["holder", "diffuser"]) {
    $(`download-${part}`).hidden = wholeRun || !chosenParts(values).includes(part);
    $(`download-${part}`).disabled = !info;
  }
}

async function download(part) {
  const button = $(`download-${part}`);
  button.disabled = true;
  showMessage("");
  try {
    const { stl, info: made } = (await renderParts([part], values))[part];
    const strip = values.strip === "custom" ? `${made.stripWidth}mm-strip` : values.strip.replaceAll("_", "-");
    const angle = { block: values.tilt, flat: 0, corner: values.corner_tilt }[values.profile];
    const { left_end: left, right_end: right } = values;
    const ends = part === "holder" && (left !== "plain" || right !== "plain") ? `-${left}-${right}` : "";
    const kind = isCaps(values) ? "end-caps" : isTurn(values) ? `${values.piece.replace("_", "-")}-corner-${part}` : part;
    const filename = `striptease-${values.profile}-${kind}-${strip}-${Math.round(made.length)}mm-${angle}deg${ends}.stl`;
    await saveFile(filename, stl);
    showMessage(`Saved ${filename}`, true);
  } catch (error) {
    if (error.code !== "declined") showMessage(`Saving failed. ${error.message}`);
  }
  button.disabled = false;
}

function loadSettings(parameters) {
  const settings = defaults(parameters);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    for (const parameter of parameters) {
      settings[parameter.name] = accept(parameter, saved[parameter.name]) ?? settings[parameter.name];
    }
  } catch { /* Storage can be blocked or hold old data; the defaults work. */ }
  return settings;
}

function loadRun() {
  try {
    const saved = JSON.parse(localStorage.getItem(RUN_KEY));
    run = acceptRun(saved) ?? run;
    if (saved?.mode === "single") mode = "single";
  } catch { /* See loadSettings. */ }
}

async function start() {
  const response = await fetch(new URL("striptease.scad.txt", import.meta.url));
  if (!response.ok) throw new Error(`The model could not be loaded (${response.status}).`);
  source = await response.text();
  const parameters = parseParameters(source);
  values = loadSettings(parameters);
  const viewer = createViewer($("viewer"));

  const form = buildForm($("fields"), parameters, values, (changed) => {
    values = changed;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(values)); } catch { /* See loadSettings. */ }
    updatePreview(viewer);
  });
  loadRun();
  const saveRun = () => {
    try { localStorage.setItem(RUN_KEY, JSON.stringify({ ...run, mode })); } catch { /* See loadSettings. */ }
    updatePreview(viewer);
  };
  runForm = buildRunForm($("run"), structuredClone(run), (changed) => {
    run = changed;
    if (mode === "run") form.setRun(run);
    saveRun();
  });
  const showMode = () => {
    const wholeRun = mode === "run";
    for (const name of ["run", "single"]) $(`mode-${name}`).setAttribute("aria-pressed", String(name === mode));
    $("mode-hint").textContent = wholeRun
      ? "Enter your lengths and corners. You get every part you need, with ends that fit together."
      : "Make one part at a time, for a spare or something special. Strip, shape and diffuser settings stay the same when you switch.";
    $("run").hidden = !wholeRun;
    form.setRun(wholeRun ? run : null);
    info = null;
    updateButtons();
  };
  for (const name of ["run", "single"]) {
    $(`mode-${name}`).addEventListener("click", () => {
      mode = name;
      showMode();
      saveRun();
    });
  }
  showMode();
  $("settings").addEventListener("submit", (event) => event.preventDefault());
  $("reset").addEventListener("click", () => {
    form.reset();
    runForm.reset(defaultRun());
  });
  $("show-diffuser").addEventListener("change", (event) => viewer.setDiffuserVisible(event.target.checked));
  for (const name of ["mounted", "plate"]) {
    $(`view-${name}`).addEventListener("click", () => {
      view = name;
      for (const other of ["mounted", "plate"]) $(`view-${other}`).setAttribute("aria-pressed", String(other === name));
      updatePreview(viewer);
    });
  }
  for (const part of ["holder", "diffuser"]) $(`download-${part}`).addEventListener("click", () => download(part));
  $("download-run").addEventListener("click", downloadRun);
  $("download-project").addEventListener("click", downloadProject);
  $("project-printer").addEventListener("change", (event) => {
    try { localStorage.setItem(PRINTER_KEY, event.target.value); } catch { /* See loadSettings. */ }
  });
  updateButtons();
  showStatus("Loading OpenSCAD. The first visit downloads about 5 MB.");
  await updatePreview(viewer);
}

start().catch((error) => {
  console.error(error);
  showStatus("The generator could not start.");
  showMessage(error.message);
});
