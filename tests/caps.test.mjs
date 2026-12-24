import assert from "node:assert/strict";
import { test } from "node:test";
import { ANGLES, checkPart, common, options, overhang, parameters } from "./helpers.mjs";

test("end caps are printable and fit every kind of end", async () => {
  for (const angle of ANGLES) for (const custom_strip_width of [4, 10, 30]) for (const end of options("left_end")) for (const diffuser_shape of options("diffuser_shape")) {
    const values = {
      piece: "caps", ...angle, custom_strip_width, diffuser_shape, left_end: end, right_end: end, custom_length: 60,
    };
    const label = JSON.stringify(values);
    assert.equal((await checkPart(values, "holder")).fits, true, label);
    const hanging = await overhang(values, "holder");
    assert.ok(hanging < 1, `needs supports, ${hanging} mm2: ${label}`);
    const diffuser = "linear_extrude(part_length) { diffuser_angle() if (is_corner) corner_diffuser_profile(); else block_diffuser_profile(); }";
    for (const other of ["unmirrored_holder();", diffuser, "linear_extrude(part_length) unmirrored_strip();"]) {
      const cut = await common(values, "caps(part_length, 0);", other);
      // The ribs on a cap for a plain end press lightly into the holder.
      const allowed = end === "plain" && other === "unmirrored_holder();" ? 2.5 : 0.01;
      assert.ok(cut < allowed, `overlaps ${cut} mm3 with ${other}: ${label}`);
    }
    if (end !== "plain") assert.ok(await common(values, "caps(part_length, 3.5);", "unmirrored_holder();") > 0.05, `slides off: ${label}`);
  }
});

test("a cap on a plain end stays in line with the holder", async () => {
  for (const angle of ANGLES) for (const custom_strip_width of [8, 10, 30]) for (const cap_cover of options("cap_cover")) {
    const values = { piece: "caps", ...angle, custom_strip_width, cap_cover, cap_ends: "left", custom_length: 60 };
    const overlap = (x, y) => common(values, `translate([${x}, ${y}, 0]) caps(part_length, 0);`, "unmirrored_holder();");
    const label = JSON.stringify(values);
    const seated = await overlap(0, 0);
    assert.ok(seated > 0.02, `no grip: ${label}`);
    // The wall itself keeps a cap with a lip from moving to the back.
    for (const [x, y] of [[0.5, 0], [-0.5, 0], ...(angle.profile === "corner" ? [[0, 0.5], [0, -0.5]] : [])]) {
      const moved = await overlap(x, y);
      assert.ok(moved > seated + 0.5, `moves by ${x}, ${y} (${seated} to ${moved}): ${label}`);
    }
  }
});

test("end caps at extreme values", async () => {
  for (const { name, type, min, max } of parameters) {
    if (type !== "number") continue;
    for (const profile of options("profile")) for (const value of [min, max]) {
      await checkPart({ piece: "caps", profile, left_end: "slot", right_end: "tab", cable_opening: "both", printer: "custom", diffusion: "custom", tilt: 10, [name]: value }, "holder")
        .catch((error) => assert.fail(`${profile} ${name}=${value}: ${error.message}`));
    }
  }
});
