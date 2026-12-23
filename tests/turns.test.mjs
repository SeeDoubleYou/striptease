import assert from "node:assert/strict";
import { test } from "node:test";
import { ANGLES, checkPart, common, options, overhang, parameters, readStl, render, volume } from "./helpers.mjs";

const TURNS = options("piece").filter((piece) => /^(horizontal|vertical)_/.test(piece));

for (const piece of TURNS) {
  test(`${piece} is printable at every end, tilt and diffuser`, async () => {
    for (const angle of ANGLES) for (const diffuser_shape of options("diffuser_shape")) {
      for (const [left_end, right_end] of [["plain", "plain"], ["slot", "tab"], ["tab", "slot"], ["tab", "tab"]]) {
        const values = { piece, ...angle, diffuser_shape, left_end, right_end, screw_holes: true };
        for (const part of ["holder", "diffuser"]) {
          if (part === "diffuser" && left_end !== "plain") continue; // has no connectors
          const label = `${part} ${JSON.stringify(values)}`;
          const info = await checkPart(values, part).catch((error) => assert.fail(`${label}: ${error.message}`));
          assert.equal(info.fits, true, label);
          const printed = readStl((await render(values, part)).stl);
          const mounted = readStl((await render(values, `${part}_view`)).stl);
          assert.ok(Math.abs(volume(printed) - volume(mounted)) < 0.05, `prints what is shown: ${label}`);
          // A straight holder has narrow ledges and slot ceilings that print as
          // short bridges. A corner may not add more than the tops of screw holes.
          const hanging = await overhang(values, part);
          const allowed = part === "holder" ? 25 + await overhang({ ...values, piece: "straight", custom_length: 100 }, part) : 1;
          assert.ok(hanging < allowed, `needs supports, ${hanging} of ${allowed} mm2: ${label}`);
        }
      }
    }
  });

  test(`${piece} fits its diffuser, strip and neighbors`, async () => {
    for (const angle of ANGLES) for (const custom_strip_width of [4, 10, 30]) {
      const values = { piece, ...angle, custom_strip_width, left_end: "slot", right_end: "tab", screw_holes: true };
      const label = JSON.stringify(values);
      for (const [a, b] of [["holder", "diffuser"], ["holder", "strip"], ["diffuser", "strip"]]) {
        assert.ok(await common(values, `turn_${a}();`, `turn_${b}();`) < 0.01, `${a} and ${b} overlap: ${label}`);
      }
      const next = (gap) => [
        "turn_holder();", `translate([0, 0, -part_length - ${gap}]) unmirrored_holder();`,
      ];
      assert.ok(await common(values, ...next(0)) < 0.01, `overlaps the next piece: ${label}`);
      assert.ok(await common(values, ...next(3.5)) > 0.05, `slides out: ${label}`);
    }
  });

  test(`${piece} at extreme values`, async () => {
    for (const { name, type, min, max } of parameters) {
      if (type !== "number") continue;
      for (const profile of ["block", "corner"]) for (const value of [min, max]) {
        const values = { piece, profile, left_end: "slot", right_end: "tab", printer: "custom", diffusion: "custom", screw_holes: true, tilt: 10, [name]: value };
        for (const part of ["holder", "diffuser"]) {
          await checkPart(values, part).catch((error) => assert.fail(`${profile} ${name}=${value} ${part}: ${error.message}`));
        }
      }
    }
  });
}
