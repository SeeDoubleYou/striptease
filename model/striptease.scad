// Striptease: straight LED strip holder with snap-on diffuser.
// SPDX-License-Identifier: GPL-3.0-or-later
// https://github.com/SeeDoubleYou/striptease
//
// Compatible with OpenSCAD 2021.01 and MakerWorld's Parametric Model Maker.
// The web page builds its form from the customizer comments in this file, so a
// parameter added here also appears there. All lengths are in millimeters.

/* [Parts] */
// Which parts to make
parts = "both"; // [both:Holder and diffuser, holder:Holder only, diffuser:Diffuser only]

/* [LED strip] */
// Strip brand and type
strip = "custom"; // [custom:Custom size, hue_plus_v4:Philips Hue Lightstrip Plus V4, hue_plus_v3:Philips Hue Lightstrip Plus V3, hue_solo:Philips Hue Solo, hue_flux:Philips Hue Flux, hue_essential:Philips Hue Essential, ikea_ormanas:IKEA ORMANÄS]
// Strip width
custom_strip_width = 10; // [4:0.1:30]
// Strip thickness including the LEDs
custom_strip_height = 2.5; // [1:0.1:10]

/* [Length] */
// How to choose the length
length_mode = "custom"; // [custom:Custom length, bed:Longest that fits straight, diagonal:Longest that fits diagonally]
// Length
custom_length = 170; // [30:1:600]
// Printer
printer = "bambu_256"; // [bambu_180:Bambu Lab A1 mini, bambu_256:Bambu Lab A1 / P1 / X1, bambu_h2d:Bambu Lab H2D, prusa_mk4s:Prusa MK4S, prusa_core_one:Prusa CORE One+, custom:Custom bed size]
// Bed width
custom_bed_width = 220; // [100:1:600]
// Bed depth
custom_bed_depth = 220; // [100:1:600]
// Space to keep free along the bed edges
bed_margin = 3; // [0:0.5:20]

/* [Light angle] */
// Tilt of the light in degrees. For a steeper tilt, mount on the other surface.
tilt = 0; // [0:1:45]

/* [Mounting] */
// Add countersunk screw holes. The back is always flat for tape.
screw_holes = false;
// Hole diameter
screw_diameter = 3.4; // [2:0.1:5]
// Screw head diameter
screw_head_diameter = 6.5; // [4:0.1:10]

/* [Diffuser] */
// Diffuser printing material
diffuser_material = "white"; // [white:White PLA or PETG, translucent:Translucent PLA or PETG]
// How strongly the light is spread
diffusion = "medium"; // [light:Light, medium:Medium, strong:Strong, custom:Custom thickness]
// Thickness of the diffuser face
custom_diffuser_thickness = 1; // [0.4:0.1:4]
// Distance between strip and diffuser. More distance hides the separate LEDs.
light_gap = 8; // [6:0.5:25]

/* [Fit and strength] */
// Holder wall thickness
wall = 1.6; // [1.2:0.1:4]
// Gap on each side of the snap fit. Increase it if the diffuser is too tight.
snap_clearance = 0.15; // [0.05:0.05:0.5]

/* [Hidden] */
// "holder" or "diffuser" renders one part, laid out for printing. The web page
// also uses "holder_view", "diffuser_view" and "strip_view" for its preview.
// "" only shows a preview. MakerWorld uses the mw_ modules below.
render_part = "";

// [id, width, height]. Sizes are the manufacturer's overall product dimensions.
strip_table = [
    // https://www.philips-hue.com/en-gb/p/hue-white-and-color-ambiance-lightstrip-plus-base-v4-2-metre/8718699703424
    ["hue_plus_v4", 15, 5.5],
    // https://assets.lighting.philips.com/is/content/PhilipsLighting/7190255ph-pss-en_gb
    ["hue_plus_v3", 15, 5],
    // https://philips-hue.com/en-gb/p/lightstrips-hue-solo-lightstrip/8720169326774
    ["hue_solo", 14, 4.5],
    // https://www.philips-hue.com/en-sg/p/lightstrips-flux-ultra-bright-strip-light/8721103088437
    ["hue_flux", 14.5, 6],
    // https://www.philips-hue.com/en-sg/p/light-strip-hue-essential-strip-light-10m/8721103096500
    ["hue_essential", 9.8, 2],
    // https://www.ikea.com/gb/en/p/ormanaes-led-lighting-strip-smart-wireless-dimmable-colour-and-white-spectrum-90541329/
    ["ikea_ormanas", 12, 3],
];

// [id, bed width, bed depth]
printer_table = [
    // https://wiki.bambulab.com/en/knowledge-sharing/print-volume-limitations
    ["bambu_180", 180, 180],
    ["bambu_256", 256, 256],
    // https://wiki.bambulab.com/en/h2/manual/max-printable-area (one nozzle)
    ["bambu_h2d", 325, 320],
    // https://www.prusa3d.com/product/original-prusa-mk4s-3d-printer/
    ["prusa_mk4s", 250, 210],
    // https://www.prusa3d.com/product/prusa-core-one/
    ["prusa_core_one", 250, 220],
];

// [id, white thickness, translucent thickness]. Starting values, not measured:
// white pigment blocks more light per millimeter than translucent filament.
diffusion_table = [
    ["light", 0.6, 1.0],
    ["medium", 0.8, 1.6],
    ["strong", 1.2, 2.4],
];

function row(table, id) = table[search([id], table)[0]];

strip_width = strip == "custom" ? custom_strip_width : row(strip_table, strip)[1];
strip_height = strip == "custom" ? custom_strip_height : row(strip_table, strip)[2];
bed_width = (printer == "custom" ? custom_bed_width : row(printer_table, printer)[1]) - 2 * bed_margin;
bed_depth = (printer == "custom" ? custom_bed_depth : row(printer_table, printer)[2]) - 2 * bed_margin;
face = diffusion == "custom" ? custom_diffuser_thickness
    : row(diffusion_table, diffusion)[diffuser_material == "white" ? 1 : 2];

// Cross-section, before tilting. x runs across the strip, y away from the wall.
strip_clearance = 0.3;
leg = 1; // thickness of the diffuser legs
snap_overlap = 0.25; // how far the ridge reaches into the wall
snap_inset = 1.2; // height of the ridge above the end of the leg
screw_seat = 0.8; // material under the narrow end of the countersink
floor_thickness = screw_holes ? screw_seat + (screw_head_diameter - screw_diameter) / 2 : 2;

pocket_width = strip_width + 2 * strip_clearance;
slot_width = pocket_width + 2 * (leg + snap_clearance);
outer_width = slot_width + 2 * wall;
// The strip sits in a pocket. The diffuser legs stop on the ledge above it, so
// they never cover the LEDs.
ledge = floor_thickness + strip_height;
rim = ledge + light_gap;
leg_length = light_gap - 0.3;
snap_y = ledge + 0.3 + snap_inset;

// Tilting makes the back wider: the body is filled straight down to the wall,
// which keeps the back flat and the print free of supports.
body_left = -rim * sin(tilt);
body_width = outer_width * cos(tilt) + rim * sin(tilt);
body_height = rim * cos(tilt) + outer_width * sin(tilt);

// Longest part of width w on the bed, turned by angle a from the bed's x axis.
function longest_at(a, w) = min(
    a == 90 ? 1e6 : (bed_width - w * sin(a)) / cos(a),
    a == 0 ? 1e6 : (bed_depth - w * cos(a)) / sin(a));
part_width = parts == "diffuser" ? outer_width
    : parts == "holder" ? body_width : max(body_width, outer_width);
straight_angle = bed_width >= bed_depth ? 0 : 90;
diagonal_lengths = [for (a = [0:90]) longest_at(a, part_width)];
diagonal_angle = search(max(diagonal_lengths), diagonal_lengths)[0];

length_wanted = length_mode == "custom" ? custom_length
    : length_mode == "bed" ? max(bed_width, bed_depth)
    : floor(max(diagonal_lengths));
fits_straight = length_wanted <= longest_at(straight_angle, part_width);
print_angle = fits_straight ? straight_angle : diagonal_angle;
fits = length_wanted <= max(diagonal_lengths);
part_length = max(10, length_wanted);

module holder_profile() {
    difference() {
        hull() {
            rotate(tilt) square([outer_width, rim]);
            translate([body_left, 0]) square([body_width, 0.01]);
        }
        rotate(tilt) {
            translate([(outer_width - pocket_width) / 2, floor_thickness])
                square([pocket_width, rim]);
            translate([wall, ledge]) square([slot_width, rim]);
            // Snap grooves, slightly deeper than the ridges.
            for (side = [0, 1])
                translate([wall + side * slot_width, snap_y])
                    ridge(snap_overlap + 0.1);
        }
    }
}

module diffuser_profile() {
    translate([0, rim]) square([outer_width, face]);
    for (side = [0, 1]) translate([outer_width / 2, 0]) mirror([side, 0]) {
        translate([-slot_width / 2 + snap_clearance, rim - leg_length])
            square([leg, leg_length + face / 2]);
        intersection() {
            translate([-slot_width / 2 + snap_clearance, snap_y])
                ridge(snap_overlap + snap_clearance);
            translate([-outer_width / 2, 0])
                square([(outer_width - slot_width) / 2 + snap_clearance + leg / 2, rim]);
        }
    }
}

// Diamond with 45 degree flanks, so it prints without supports.
module ridge(depth) {
    polygon([[-depth, 0], [0, depth], [depth, 0], [0, -depth]]);
}

screw_inset = min(15, part_length / 2);
screw_count = part_length < 60 ? 1 : ceil((part_length - 2 * screw_inset) / 150) + 1;

module screws() {
    // Drill straight through the back. A tilted channel is only partly visible
    // from above, so center the hole on the part a screwdriver can reach. At
    // steep tilts the bore still clips the channel walls.
    pocket_left = (outer_width - pocket_width) / 2 * cos(tilt) - floor_thickness * sin(tilt);
    pocket_right = pocket_left + pocket_width * cos(tilt);
    mouth_right = (wall + slot_width) * cos(tilt) - rim * sin(tilt);
    x = (pocket_left + min(pocket_right, mouth_right)) / 2;
    for (i = [0:screw_count - 1]) {
        z = screw_count == 1 ? part_length / 2
            : screw_inset + i * (part_length - 2 * screw_inset) / (screw_count - 1);
        cone = (screw_head_diameter - screw_diameter) / 2;
        translate([x, 0, z]) rotate([-90, 0, 0]) {
            translate([0, 0, -1]) cylinder(d = screw_diameter, h = body_height + 2, $fn = 48);
            translate([0, 0, screw_seat])
                cylinder(d1 = screw_diameter, d2 = screw_head_diameter, h = cone, $fn = 48);
            translate([0, 0, screw_seat + cone - 0.01])
                cylinder(d = screw_head_diameter, h = body_height + 2, $fn = 48);
        }
    }
}

// Both parts run along z here, in their mounted position.
module holder() {
    difference() {
        linear_extrude(part_length, convexity = 6) holder_profile();
        if (screw_holes) screws();
    }
}

module diffuser() {
    linear_extrude(part_length, convexity = 6) rotate(tilt) diffuser_profile();
}

// Center a part on the bed. A negative angle keeps diagonal parts clear of the
// front left corner, which X1 and P1 printers cannot reach.
module on_bed(center_x) {
    rotate(-print_angle) translate([-part_length / 2, 0, 0])
        rotate([90, 0, 90]) translate([-center_x, 0, 0]) children();
}

module holder_print() {
    on_bed(body_left + body_width / 2) holder();
}

module diffuser_print() {
    // Face down.
    on_bed(outer_width / 2) translate([outer_width, rim + face, 0]) rotate(180)
        linear_extrude(part_length, convexity = 6) diffuser_profile();
}

// Turn a mounted part so that its back lies on the xy plane.
module mounted() {
    rotate([90, 0, 90]) translate([-(body_left + body_width / 2), 0, -part_length / 2]) children();
}

// Stand-in for the LED strip, for previews only.
module strip_dummy() {
    rotate(tilt) translate([(outer_width - strip_width) / 2, floor_thickness])
        square([strip_width, strip_height]);
}

module assembly() {
    mounted() {
        if (parts != "diffuser") color("#3a3d44") holder();
        if (parts != "holder") color("#f4f1e8") diffuser();
    }
}

// MakerWorld print plates. The first plate must not be empty.
module mw_plate_1() {
    if (parts == "diffuser") diffuser_print(); else holder_print();
}

module mw_plate_2() {
    if (parts == "both") diffuser_print();
}

module mw_assembly_view() {
    assembly();
}

// The web page reads this line to show the resulting sizes.
echo("STRIPTEASE", part_length, body_width, body_height, outer_width, face,
    strip_width, strip_height, fits, print_angle,
    bed_width + 2 * bed_margin, bed_depth + 2 * bed_margin, max(diagonal_lengths));

if (render_part == "holder") holder_print();
else if (render_part == "diffuser") diffuser_print();
else if (render_part == "holder_view") mounted() holder();
else if (render_part == "diffuser_view") mounted() diffuser();
else if (render_part == "strip_view") mounted() linear_extrude(part_length) strip_dummy();
else if ($preview) assembly();
