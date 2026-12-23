// Reads the customizer comments of an OpenSCAD file, so the form always matches
// the model. Supports the subset that MakerWorld's Parametric Model Maker uses.

const ASSIGNMENT = /^(\w+)\s*=\s*(.+?)\s*;\s*(?:\/\/\s*\[(.*)\]\s*)?$/;

export function parseParameters(source) {
  const parameters = [];
  let tab = null;
  let comment = "";
  for (const line of source.split(/\r?\n/)) {
    const tabMatch = line.match(/^\/\*\s*\[(.+?)\]\s*\*\/\s*$/);
    if (tabMatch) {
      tab = tabMatch[1];
      if (tab === "Hidden") break;
      comment = "";
      continue;
    }
    if (tab === null) continue;
    const commentMatch = line.match(/^\/\/\s*(.*)$/);
    if (commentMatch) {
      comment = commentMatch[1];
      continue;
    }
    const match = line.match(ASSIGNMENT);
    if (match) {
      const [, name, literal, constraint] = match;
      const [label, ...hint] = comment.split(/\.\s+/);
      parameters.push({
        name,
        tab,
        label: label.replace(/\.$/, "") || name,
        hint: hint.join(". "),
        value: JSON.parse(literal),
        ...parseConstraint(constraint, literal),
      });
    }
    comment = "";
  }
  return parameters;
}

function parseConstraint(constraint, literal) {
  if (literal === "true" || literal === "false") return { type: "boolean" };
  if (!constraint) return { type: literal.startsWith('"') ? "text" : "number" };
  if (!literal.startsWith('"') && !constraint.includes(",")) {
    const [min, step, max] = constraint.split(":").map(Number);
    return { type: "number", min, step, max };
  }
  const options = constraint.split(",").map((option) => {
    const [value, ...label] = option.trim().split(":");
    return { value, label: label.join(":") || value };
  });
  return { type: "choice", options };
}

// Command line arguments that set the parameters. JSON literals for strings,
// numbers and booleans are also valid OpenSCAD literals.
export function toDefines(values) {
  return Object.entries(values).flatMap(([name, value]) => ["-D", `${name}=${JSON.stringify(value)}`]);
}
