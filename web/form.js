// Builds the settings form from the parsed customizer parameters.

// Choices shown as pictures. The build draws previews/<name>-<value>.svg.
export const PREVIEWED = ["piece", "profile", "diffuser_shape"];
export const pictureUrl = (name, value) => new URL(`previews/${name}-${value}.svg`, import.meta.url).href;

export const isTurn = ({ piece }) => piece.startsWith("horizontal") || piece.startsWith("vertical");
export const isCaps = ({ piece }) => piece === "caps";

const hasDiffuser = (v) => (isCaps(v) ? v.cap_cover === "diffuser" : v.parts !== "holder");
const hasHolder = (v) => isCaps(v) || v.parts !== "diffuser";
const isStraight = ({ piece }) => piece === "straight";

// Fields that only matter for certain values of other fields.
const VISIBLE = {
  parts: (v) => !isCaps(v),
  corner_length: isTurn,
  length_mode: isStraight,
  cap_ends: isCaps,
  cap_cover: isCaps,
  cable_opening: isCaps,
  left_end: hasHolder,
  right_end: hasHolder,
  connector_clearance: (v) => hasHolder(v) && [v.left_end, v.right_end].some((end) => (isCaps(v) ? end !== "slot" : end === "slot")),
  tilt: (v) => v.profile === "block",
  corner_tilt: (v) => v.profile === "corner",
  light_gap: (v) => v.profile === "block",
  slim_light_gap: (v) => v.profile !== "block",
  custom_strip_width: (v) => v.strip === "custom",
  custom_strip_height: (v) => v.strip === "custom",
  custom_length: (v) => isStraight(v) && v.length_mode === "custom",
  custom_bed_width: (v) => v.printer === "custom",
  custom_bed_depth: (v) => v.printer === "custom",
  screw_holes: hasHolder,
  screw_diameter: (v) => hasHolder(v) && v.screw_holes,
  screw_head_diameter: (v) => hasHolder(v) && v.screw_holes,
  diffuser_material: (v) => hasDiffuser(v) && v.diffusion !== "custom",
  roundness: (v) => hasDiffuser(v) && v.diffuser_shape === "round",
  round_piece_length: (v) => isStraight(v) && hasDiffuser(v) && v.diffuser_shape === "round",
  diffuser_shape: hasDiffuser,
  diffusion: hasDiffuser,
  custom_diffuser_thickness: (v) => hasDiffuser(v) && v.diffusion === "custom",
};

const unit = (name) => (name.endsWith("tilt") ? "°" : name === "roundness" ? "%" : "mm");

// In a whole run, the plan decides these.
const PLANNED = ["piece", "length_mode", "custom_length", "cap_ends", "cap_cover", "left_end", "right_end"];

function isVisible(name, values, run) {
  if (run) {
    if (PLANNED.includes(name)) return false;
    if (name === "corner_length") return run.corners.length > 0;
    if (name === "cable_opening") return run.caps && values.parts !== "diffuser";
    if (name === "connector_clearance") return values.parts !== "diffuser";
    return VISIBLE[name]?.({ ...values, piece: "straight" }) ?? true;
  }
  return VISIBLE[name]?.(values) ?? true;
}

export function defaults(parameters) {
  return Object.fromEntries(parameters.map(({ name, value }) => [name, value]));
}

// Returns the value if the parameter accepts it, clamped to its range, else null.
export function accept(parameter, value) {
  if (parameter.type === "boolean") return typeof value === "boolean" ? value : null;
  if (parameter.type === "choice") return parameter.options.some((o) => o.value === value) ? value : null;
  if (parameter.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    return Math.min(parameter.max ?? Infinity, Math.max(parameter.min ?? -Infinity, value));
  }
  return typeof value === "string" ? value : null;
}

export function buildForm(container, parameters, initial, onChange) {
  const values = { ...initial };
  const rows = new Map();
  const sections = new Map();
  let run = null;

  const refresh = () => {
    for (const [name, { row }] of rows) row.hidden = !isVisible(name, values, run);
    for (const section of sections.values()) {
      section.hidden = [...section.querySelectorAll(".field")].every((row) => row.hidden);
    }
  };
  const set = (parameter, value) => {
    values[parameter.name] = value;
    refresh();
    onChange({ ...values });
  };

  for (const parameter of parameters) {
    if (!sections.has(parameter.tab)) {
      const section = element("fieldset");
      section.append(element("legend", { textContent: parameter.tab }));
      sections.set(parameter.tab, section);
      container.append(section);
    }
    const field = buildField(parameter, (value) => set(parameter, value));
    field.show(values[parameter.name]);
    rows.set(parameter.name, field);
    sections.get(parameter.tab).append(field.row);
  }
  refresh();

  return {
    // Shows the settings for a whole run, or for a single piece without one.
    setRun(value) {
      run = value;
      refresh();
    },
    reset() {
      Object.assign(values, defaults(parameters));
      for (const { name } of parameters) rows.get(name).show(values[name]);
      refresh();
      onChange({ ...values });
    },
  };
}

function buildField(parameter, onInput) {
  const { name, label, hint, type } = parameter;
  const row = element("div", { className: "field" });
  const labelElement = element("label", { htmlFor: name, textContent: label });
  const finish = (show) => {
    if (hint) {
      row.append(element("p", { className: "hint", id: `${name}-hint`, textContent: hint }));
      row.querySelector(`#${name}`).setAttribute("aria-describedby", `${name}-hint`);
    }
    return { row, show };
  };

  if (type === "boolean") {
    const input = element("input", { type: "checkbox", id: name });
    input.addEventListener("change", () => onInput(input.checked));
    labelElement.prepend(input);
    row.classList.add("switch");
    row.append(labelElement);
    return finish((value) => { input.checked = value; });
  }
  if (type === "choice" && PREVIEWED.includes(name)) {
    const group = element("div", { className: "pictures", id: name });
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-label", label);
    const inputs = parameter.options.map((option) => {
      const input = element("input", { type: "radio", name, value: option.value });
      input.addEventListener("change", () => onInput(input.value));
      const card = element("label");
      card.append(input, element("img", { src: pictureUrl(name, option.value), alt: "" }), option.label);
      group.append(card);
      return input;
    });
    row.append(element("p", { className: "label", textContent: label }), group);
    return finish((value) => { for (const input of inputs) input.checked = input.value === value; });
  }
  if (type === "choice") {
    const select = element("select", { id: name });
    for (const option of parameter.options) {
      select.append(element("option", { value: option.value, textContent: option.label }));
    }
    select.addEventListener("change", () => onInput(select.value));
    row.append(labelElement, select);
    return finish((value) => { select.value = value; });
  }

  const { min, max, step } = parameter;
  const range = element("input", { type: "range", min, max, step, ariaLabel: `${label}, slider` });
  const number = element("input", { type: "number", id: name, min, max, step, inputMode: "decimal" });
  const show = (value) => { range.value = value; number.value = value; };
  range.addEventListener("input", () => {
    number.value = range.value;
    onInput(range.valueAsNumber);
  });
  number.addEventListener("input", () => {
    // Leave half-typed values alone until the field is left.
    const value = number.valueAsNumber;
    if (!(value >= min && value <= max)) return;
    range.value = value;
    onInput(value);
  });
  number.addEventListener("change", () => {
    const value = accept(parameter, number.valueAsNumber) ?? range.valueAsNumber;
    show(value);
    onInput(value);
  });
  const controls = element("div", { className: "number" });
  controls.append(range, number, element("span", { textContent: unit(name) }));
  row.append(labelElement, controls);
  return finish(show);
}

export function element(tag, properties = {}) {
  return Object.assign(document.createElement(tag), properties);
}
