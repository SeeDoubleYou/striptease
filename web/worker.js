// Keeps OpenSCAD off the main thread, so the page stays responsive.
import { createOpenSCAD } from "./vendor/openscad.js";
import { generate } from "./generate.js";

self.onmessage = async ({ data: { id, source, values, renderParts } }) => {
  try {
    const results = {};
    for (const part of renderParts) results[part] = await generate(createOpenSCAD, source, values, part);
    self.postMessage({ id, results }, Object.values(results).map(({ stl }) => stl.buffer));
  } catch (error) {
    self.postMessage({ id, error: String(error?.message ?? error) });
  }
};

self.postMessage({ ready: true });
