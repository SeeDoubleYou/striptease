import { parseParameters } from "./customizer.js";
import { accept, buildForm, defaults, isCaps, isTurn } from "./form.js";
import { saveFile } from "./save.js";
import { createViewer } from "./viewer.js";

const STORAGE_KEY = "striptease-settings";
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

// The worker handles one request at a time.
const worker = new Worker("worker.js", { type: "module" });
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

function showSizes(settings) {
  const mm = (value) => `${Number(value.toFixed(1))} mm`;
  const caps = isCaps(settings);
  const diffuserOnly = !chosenParts(settings).includes("holder");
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
  $("download-holder").textContent = isCaps(values) ? "Download end caps" : "Download holder";
  for (const part of ["holder", "diffuser"]) {
    $(`download-${part}`).hidden = !chosenParts(values).includes(part);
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

async function start() {
  const response = await fetch("striptease.scad.txt");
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
  $("settings").addEventListener("submit", (event) => event.preventDefault());
  $("reset").addEventListener("click", () => form.reset());
  $("show-diffuser").addEventListener("change", (event) => viewer.setDiffuserVisible(event.target.checked));
  for (const name of ["mounted", "plate"]) {
    $(`view-${name}`).addEventListener("click", () => {
      view = name;
      for (const other of ["mounted", "plate"]) $(`view-${other}`).setAttribute("aria-pressed", String(other === name));
      updatePreview(viewer);
    });
  }
  for (const part of ["holder", "diffuser"]) $(`download-${part}`).addEventListener("click", () => download(part));
  updateButtons();
  showStatus("Loading OpenSCAD. The first visit downloads about 5 MB.");
  await updatePreview(viewer);
}

start().catch((error) => {
  console.error(error);
  showStatus("The generator could not start.");
  showMessage(error.message);
});
