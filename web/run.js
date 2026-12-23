// The form for a whole run: lengths, the corners between them, and end caps.
import { element, pictureUrl } from "./form.js";
import { CORNERS, MAX_CORNERS } from "./plan.js";

const LABELS = {
  vertical_inner: "Next wall, inner corner",
  vertical_outer: "Next wall, outer corner",
  horizontal_inner: "Same wall, down",
  horizontal_outer: "Same wall, up",
};

export function buildRunForm(container, run, onChange) {
  const section = element("fieldset");
  const rows = element("div");
  const add = element("button", { type: "button", className: "quiet", textContent: "Add a corner" });
  const caps = element("input", { type: "checkbox", id: "run-caps", checked: run.caps });
  const capsLabel = element("label", { htmlFor: "run-caps" });
  capsLabel.append(caps, "Close both ends with caps");
  const capsRow = element("div", { className: "field switch" });
  capsRow.append(capsLabel);
  section.append(
    element("legend", { textContent: "Where does the light go?" }),
    element("p", { className: "hint", textContent: "Go from left to right, facing the wall. Measure along the wall, up to the corner. A tilted light shines down." }),
    rows, add, capsRow,
  );
  const partsSection = element("fieldset", { hidden: true });
  const list = element("ul", { className: "parts-list" });
  partsSection.append(element("legend", { textContent: "What to print" }), list);
  container.append(section, partsSection);

  let problemLines = [];
  const changed = () => onChange(structuredClone(run));

  function draw() {
    rows.replaceChildren();
    problemLines = run.stretches.map((mm, i) => {
      if (i > 0) rows.append(cornerRow(i - 1));
      const id = `stretch-${i}`;
      const row = element("div", { className: "run-row" });
      const input = element("input", { type: "number", id, min: 1, max: 2000, step: 0.1, value: mm / 10, inputMode: "decimal" });
      const problem = element("p", { className: "problem", id: `${id}-problem` });
      input.setAttribute("aria-describedby", problem.id);
      input.addEventListener("input", () => {
        const cm = input.valueAsNumber;
        if (!(cm > 0 && cm <= 2000)) return;
        run.stretches[i] = Math.round(cm * 100) / 10;
        changed();
      });
      input.addEventListener("change", () => { input.value = run.stretches[i] / 10; });
      const name = run.stretches.length === 1 ? "Length" : `Length ${i + 1}`;
      row.append(element("label", { htmlFor: id, textContent: name }), input, element("span", { textContent: "cm" }));
      rows.append(row, problem);
      return problem;
    });
    add.hidden = run.corners.length >= MAX_CORNERS;
  }

  function cornerRow(i) {
    const row = element("div", { className: "run-corner" });
    const image = element("img", { src: pictureUrl("piece", run.corners[i]), alt: "" });
    const select = element("select", { ariaLabel: `Corner ${i + 1}` });
    for (const value of CORNERS) select.append(element("option", { value, textContent: LABELS[value] }));
    select.value = run.corners[i];
    select.addEventListener("change", () => {
      run.corners[i] = select.value;
      image.src = pictureUrl("piece", select.value);
      changed();
    });
    const remove = element("button", { type: "button", className: "quiet", textContent: "×", ariaLabel: `Remove corner ${i + 1} and the length after it` });
    remove.addEventListener("click", () => {
      run.corners.splice(i, 1);
      run.stretches.splice(i + 1, 1);
      draw();
      add.focus();
      changed();
    });
    row.append(image, select, remove);
    return row;
  }

  add.addEventListener("click", () => {
    run.corners.push("vertical_inner");
    run.stretches.push(1000);
    draw();
    rows.querySelector(`#stretch-${run.corners.length}`).focus();
    changed();
  });
  caps.addEventListener("change", () => {
    run.caps = caps.checked;
    changed();
  });
  draw();

  return {
    reset(value) {
      run = structuredClone(value);
      caps.checked = run.caps;
      draw();
      changed();
    },
    showProblems(problems) {
      problemLines.forEach((line, i) => {
        const problem = problems[i];
        line.textContent = !problem ? ""
          : problem.bed ? "The printer is too small to divide this length."
          : `Too short for these pieces. Make it at least ${Math.ceil(problem.least) / 10} cm.`;
      });
    },
    showParts(parts) {
      partsSection.hidden = !parts.length;
      list.replaceChildren(...parts.map(({ count, name, detail }) => {
        const item = element("li");
        const text = element("span", { textContent: name });
        if (detail) text.append(element("span", { className: "hint", textContent: ` (${detail})` }));
        item.append(element("b", { textContent: `${count} ×` }), text);
        return item;
      }));
    },
  };
}
