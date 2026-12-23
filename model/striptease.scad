// Striptease: straight LED strip holders with snap-on diffuser.
// SPDX-License-Identifier: GPL-3.0-or-later
// https://github.com/SeeDoubleYou/striptease
//
// Compatible with OpenSCAD 2021.01 and MakerWorld's Parametric Model Maker.
// The web page builds its form from the customizer comments in this file, so a
// parameter added here also appears there. All lengths are in millimeters.

/* [Parts] */
// Which parts to make
parts = "both"; // [both:Holder and diffuser, holder:Holder only, diffuser:Diffuser only]
// Shape of the holder
profile = "block"; // [block:Block, flat:Low and flat, corner:Slim corner]

/* [LED strip] */
// Strip brand and type
strip = "custom"; // [custom:Custom size, hue_plus_v4:Philips Hue Lightstrip Plus V4 (15 mm), hue_plus_v3:Philips Hue Lightstrip Plus V3 (15 mm), hue_solo:Philips Hue Solo (14 mm), hue_flux:Philips Hue Flux (14.5 mm), hue_essential:Philips Hue Essential (9.8 mm), ikea_ormanas:IKEA ORMANÄS (12 mm)]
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

/* [Connectors] */
// Left end. A tab locks into the slot of the next piece, to build a longer run.
left_end = "plain"; // [plain:Plain, tab:Tab, slot:Slot]
// Right end
right_end = "plain"; // [plain:Plain, tab:Tab, slot:Slot]

/* [Light angle] */
// Tilt of the light. At 0° it shines straight away from the back.
tilt = 0; // [0:1:45]
// Direction of the light. At 45° it shines midway between the two surfaces.
corner_tilt = 45; // [30:1:60]

/* [Mounting] */
// Add countersunk screw holes. On a steeply tilted block the screws go in at a slight slant, so a screwdriver can reach them.
screw_holes = false;
// Hole diameter
screw_diameter = 3.4; // [2:0.1:5]
// Screw head diameter
screw_head_diameter = 6.5; // [4:0.1:10]

/* [Diffuser] */
// Shape of the diffuser. The rounded one prints standing on its end, so it needs no supports. Add a brim in the slicer.
diffuser_shape = "flat"; // [flat:Flat, round:Rounded]
// Diffuser printing material
diffuser_material = "white"; // [white:White PLA or PETG, translucent:Translucent PLA or PETG]
// How strongly the light is spread
diffusion = "medium"; // [light:Light, medium:Medium, strong:Strong, custom:Custom thickness]
// Thickness of the diffuser face
custom_diffuser_thickness = 1; // [0.4:0.1:4]
// Distance between strip and diffuser. More distance hides the separate LEDs.
light_gap = 8; // [6:0.5:25]
// Space between strip and diffuser. More space hides the separate LEDs but makes the holder larger.
slim_light_gap = 2; // [1:0.5:20]

// How far the rounded diffuser bulges out, as a share of its width. 50% is a half circle.
roundness = 40; // [15:5:50]
// Longest rounded diffuser to print in one piece. A longer one is split into equal pieces that stand on one plate.
round_piece_length = 175; // [50:5:300]

/* [Fit and strength] */
// Holder wall thickness
wall = 1.6; // [1.2:0.1:4]
// Gap on each side of the snap fit. Increase it if the diffuser is too tight.
snap_clearance = 0.15; // [0.05:0.05:0.5]
// Gap around the connector tab. Increase it if pieces do not slide together.
connector_clearance = 0.15; // [0.05:0.05:0.5]

/* [Hidden] */
// "holder" or "diffuser" renders one part, laid out for printing. The web page
// also uses "holder_view", "diffuser_view" and "strip_view" for its preview.
// The "_section" variants are the 2D side views for the shape selectors.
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

is_corner = profile == "corner";
is_flat = profile == "flat";
is_round = diffuser_shape == "round";

// Cross-section of the block and the flat profile, before tilting. x runs
// across the strip, y away from the wall.
block_tilt = profile == "block" ? tilt : 0;
strip_clearance = 0.3;
leg = 1; // thickness of the diffuser legs
hook = 3; // depth of the short diffuser legs on the slim profiles
// How far the ridge reaches into the wall. Short hooks bend less easily.
snap_overlap = is_flat || is_corner ? 0.2 : 0.25;
snap_inset = 1.2; // height of the ridge above the end of the leg
screw_seat = 0.8; // material under the narrow end of the countersink
screw_cone = (screw_head_diameter - screw_diameter) / 2;
screw_room = screw_head_diameter + 0.4;
has_connector = left_end != "plain" || right_end != "plain";
// A connector is as thick as the floor, so it needs a thicker one.
floor_thickness = max(is_flat ? 1.6 : 2, screw_holes ? screw_seat + screw_cone : 0, has_connector ? 3 : 0);

// Screw heads have to pass through the channel, also with a narrow strip.
pocket_width = max(strip_width + 2 * strip_clearance, screw_holes && !is_corner ? screw_room : 0);
slot_width = pocket_width + 2 * (leg + snap_clearance);
outer_width = slot_width + 2 * wall;
// In a block the strip sits in a pocket and the diffuser legs stop on the ledge
// above it. In the flat profile the short legs reach down beside the strip.
ledge = is_flat ? floor_thickness : floor_thickness + strip_height;
rim = ledge + (is_flat ? max(strip_height + slim_light_gap, hook + 0.1) : light_gap);
leg_length = (is_flat ? hook : light_gap) - 0.3;
snap_y = rim - leg_length + snap_inset;

// Tilting makes the back wider: the body is filled straight down to the wall,
// which keeps the back flat and the print free of supports.
block_left = -rim * sin(block_tilt);
block_width = outer_width * cos(block_tilt) + rim * sin(block_tilt);
block_height = rim * cos(block_tilt) + outer_width * sin(block_tilt);

// Screws sit under the strip, at a right angle to the back where possible. A
// tilted channel is only partly open from that side, so for steep tilts the
// screw leans toward the light until its head and the screwdriver fit through.
// `a` is the angle between the screw and the direction of the light.
function reach_left(a) = (outer_width - pocket_width) / 2 * cos(a) - floor_thickness * sin(a);
function reach_right(a) = min(reach_left(a) + pocket_width * cos(a),
    (wall + slot_width) * cos(a) - rim * sin(a));
screw_angle = max([for (a = [0:0.5:block_tilt])
    if (a == 0 || reach_right(a) - reach_left(a) >= screw_room) a]);
screw_lean = block_tilt - screw_angle;

// Slim corner: two thin legs against two surfaces at a right angle, a sloped
// platform for the strip and a diffuser across the opening. It is modeled with
// the platform at most 45 degrees from the long leg, and mirrored for more.
// u runs along the platform and v along the light, both from the outer corner.
slope = min(corner_tilt, 90 - corner_tilt);
leg_wall = max(wall, screw_holes ? screw_seat + screw_cone : 0, has_connector ? 2 : 0);
platform = 1.2; // thickness
hook_wall = 1.2; // least material outside a hook
corner_chamfer = 1; // clears paint and sealant in the corner of the room
// The platform sits where the legs are just far enough apart for the strip.
platform_v = leg_wall * (sin(slope) + cos(slope)) + pocket_width * sin(slope) * cos(slope);
strip_left_u = (leg_wall - platform_v * cos(slope)) / sin(slope);
hook_room = hook_wall + leg + snap_clearance;
// Leave room for the light, for the hooks beside the strip on both sides, and
// for a screwdriver between the hooks.
opening_v = max(
    platform_v + strip_height + slim_light_gap,
    hook + (hook_room - strip_left_u) * tan(slope),
    hook + (hook_room + strip_left_u + pocket_width) / tan(slope),
    screw_holes ? hook + ((screw_head_diameter + 0.4 + hook * sin(slope)) / cos(slope)
        + 2 * hook_wall) * sin(slope) * cos(slope) : 0);
opening_left = -opening_v / tan(slope);
opening_width = opening_v / (sin(slope) * cos(slope));
hook_left = -(opening_v - hook) / tan(slope) + hook_wall;
hook_right = (opening_v - hook) * tan(slope) - hook_wall;
long_leg = opening_v / sin(slope);
short_leg = opening_v / cos(slope);

// Sizes of the chosen profile.
diffuser_width = is_corner ? opening_width : outer_width;
face_height = is_round ? diffuser_width * roundness / 100 : face;
body_width = is_corner ? (corner_tilt > 45 ? short_leg : long_leg)
    : block_width;
body_height = is_corner ? (corner_tilt > 45 ? long_leg : short_leg) : block_height;
body_left = is_corner ? -body_width : block_left;
// Lying on its short leg, every sloped face of a corner prints without supports.
print_width = is_corner ? short_leg : body_width;

// Connector: a wide tab with a head that hooks behind shoulders in the slot. It
// is part of the side of the holder that lies on the bed, so it prints flat.
// Press the piece with the slot down onto the tab.
tab_length = length_mode == "custom" ? min(12, custom_length / 2 - 7) : 12;
tab_hook = 1.5; // how far the head is wider than the neck, on each side
// In a corner the tab fills the short leg between the long leg and the rim.
tab_from = is_corner ? leg_wall + 1 : 0.3;
tab_width = (is_corner ? (opening_v - hook) / cos(slope) - 1 : slot_width - 0.3) - tab_from;
tab_thickness = is_corner ? leg_wall : floor_thickness;
left_extra = parts != "diffuser" && left_end == "tab" ? tab_length : 0;
right_extra = parts != "diffuser" && right_end == "tab" ? tab_length : 0;
extra = left_extra + right_extra;

// Longest part of width w on the bed, turned by angle a from the bed's x axis.
function longest_at(a, w) = min(
    a == 90 ? 1e6 : (bed_width - w * sin(a)) / cos(a),
    a == 0 ? 1e6 : (bed_depth - w * cos(a)) / sin(a));
part_width = parts == "diffuser" ? diffuser_width
    : parts == "holder" || is_round ? print_width : max(print_width, diffuser_width);
straight_angle = bed_width >= bed_depth ? 0 : 90;
diagonal_lengths = [for (a = [0:90]) longest_at(a, part_width)];
diagonal_angle = search(max(diagonal_lengths), diagonal_lengths)[0];

length_wanted = length_mode == "custom" ? custom_length
    : length_mode == "bed" ? max(bed_width, bed_depth) - extra
    : floor(max(diagonal_lengths) - extra);
fits_straight = length_wanted + extra <= longest_at(straight_angle, part_width);
print_angle = fits_straight ? straight_angle : diagonal_angle;
fits = length_wanted + extra <= max(diagonal_lengths) || (parts == "diffuser" && is_round);
part_length = max(10, length_wanted);

module block_profile() {
    difference() {
        hull() {
            rotate(block_tilt) square([outer_width, rim]);
            translate([block_left, 0]) square([block_width, 0.01]);
        }
        rotate(block_tilt) {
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

module block_diffuser_profile() {
    leg_inside = (outer_width - slot_width) / 2 + snap_clearance + leg;
    diffuser_face(0, outer_width, leg_inside, outer_width - leg_inside, rim);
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

// The visible part of the diffuser, from `left` and standing on y = `base`. The
// legs are at inside_left and inside_right.
module diffuser_face(left, width, inside_left, inside_right, base) {
    if (!is_round) translate([left, base]) square([width, face]);
    else translate([left, base]) difference() {
        translate([width / 2, 0]) arc(width);
        // Hollow with an even wall, open between the legs.
        intersection() {
            offset(delta = -face) union() {
                translate([width / 2, 0]) arc(width);
                translate([0, -width]) square([width, width + 0.01]);
            }
            union() {
                translate([0, face]) square(width);
                translate([inside_left - left, -1]) square([inside_right - inside_left, width]);
            }
        }
    }
}

// Circle segment standing on y = 0.
module arc(width) {
    radius = (width * width / 4 + face_height * face_height) / (2 * face_height);
    half = roundness == 50 ? 90 : asin(width / 2 / radius);
    polygon([for (i = [-24:24]) [radius * sin(i / 24 * half), face_height - radius + radius * cos(i / 24 * half)]]);
}

// Diamond with 45 degree flanks, so it prints without supports.
module ridge(depth) {
    polygon([[-depth, 0], [0, depth], [depth, 0], [0, -depth]]);
}

// Corner profiles in their mounted position: one leg on y = 0, one on x = 0.
module corner_mirror() {
    if (corner_tilt > 45) mirror([1, 1, 0]) children(); else children();
}

module corner_profile() {
    difference() {
        polygon([[-long_leg, 0], [-corner_chamfer, 0], [0, corner_chamfer], [0, short_leg]]);
        // Hollow inside, except for the platform and the rims around the hooks.
        difference() {
            translate([-long_leg - 1, leg_wall])
                square([long_leg + 1 - leg_wall, short_leg]);
            rotate(slope) {
                translate([opening_left, platform_v - platform])
                    square([opening_width, platform]);
                translate([opening_left, opening_v - hook])
                    square([opening_width, hook + 1]);
            }
        }
        rotate(slope) {
            translate([hook_left, opening_v - hook - 0.01])
                square([hook_right - hook_left, hook + 1]);
            for (u = [hook_left, hook_right])
                translate([u, opening_v - hook + snap_inset]) ridge(snap_overlap + 0.1);
        }
    }
}

module corner_diffuser_profile() {
    diffuser_face(opening_left, opening_width, hook_left + snap_clearance + leg,
        hook_right - snap_clearance - leg, opening_v);
    for (side = [0, 1])
        translate([side == 0 ? hook_left : hook_right, 0]) mirror([side, 0]) {
            translate([snap_clearance, opening_v - hook + 0.3])
                square([leg, hook - 0.3 + face / 2]);
            intersection() {
                translate([snap_clearance, opening_v - hook + snap_inset])
                    ridge(snap_overlap + snap_clearance);
                translate([-1, 0]) square([1 + snap_clearance + leg / 2, opening_v]);
            }
        }
}

// The chosen profile, in its mounted position.
module holder_profile() {
    if (is_corner) corner_mirror() corner_profile(); else block_profile();
}

module diffuser_profile() {
    if (is_corner) corner_mirror() rotate(slope) corner_diffuser_profile();
    else rotate(block_tilt) block_diffuser_profile();
}

screw_inset = min(has_connector ? 24 : 15, part_length / 2);
screw_count = part_length < 60 ? 1 : ceil((part_length - 2 * screw_inset) / 150) + 1;
screw_positions = [for (i = [0:screw_count - 1]) screw_count == 1 ? part_length / 2
    : screw_inset + i * (part_length - 2 * screw_inset) / (screw_count - 1)];

// Drills from y = 0 upward: screw hole, countersink and room for a screwdriver.
// The hole leans by `lean` degrees and crosses y = 0 at x.
module screw_bore(x, z, depth, lean = 0) {
    seat = screw_seat / cos(lean) + screw_head_diameter / 2 * tan(lean);
    translate([x, 0, z]) rotate([-90, 0, lean]) {
        translate([0, 0, -screw_diameter]) cylinder(d = screw_diameter, h = depth, $fn = 48);
        translate([0, 0, seat])
            cylinder(d1 = screw_diameter, d2 = screw_head_diameter, h = screw_cone, $fn = 48);
        translate([0, 0, seat + screw_cone - 0.01])
            cylinder(d = screw_head_diameter, h = depth, $fn = 48);
    }
}

// The tab seen from above, pointing up from the end of the holder.
module tab_shape() {
    neck = tab_width / 2 - tab_hook;
    head = tab_width / 2;
    right = [[neck, -0.5], [neck, tab_length - 5], [head, tab_length - 5 + tab_hook],
        [head, tab_length - 1], [head - 1, tab_length]];
    polygon(concat(right, [for (i = [4:-1:0]) [-right[i][0], right[i][1]]]));
}

// Puts a shape at one end of the holder, on the side that is printed on the
// bed. For a corner this is the short leg, before mirroring.
module at_end(right, thickness) {
    translate([0, 0, right ? part_length : 0]) mirror([0, 0, right ? 0 : 1])
        if (is_corner) translate([-thickness, tab_from + tab_width / 2, 0])
            rotate([90, 0, 90]) linear_extrude(thickness) children();
        else translate([outer_width / 2 * cos(block_tilt) - floor_thickness * sin(block_tilt), thickness, 0])
            rotate([90, 0, 0]) linear_extrude(thickness) children();
}

module tabs() {
    for (right = [false, true]) if ((right ? right_end : left_end) == "tab")
        at_end(right, tab_thickness) tab_shape();
    // In a corner, the hollow behind the platform leaves room for a thick rib on
    // the tab. It starts inside the holder, joined to the short leg.
    if (is_corner) intersection() {
        for (right = [false, true]) if ((right ? right_end : left_end) == "tab")
            at_end(right, long_leg) union() {
                tab_shape();
                translate([-tab_width / 2 + tab_hook, -8]) square([tab_width - 2 * tab_hook, 8]);
            }
        translate([0, 0, -20]) linear_extrude(part_length + 40) difference() {
            translate([-long_leg, leg_wall]) square([long_leg, short_leg]);
            rotate(slope) translate([-long_leg, platform_v - platform - 0.3]) square(2 * long_leg);
        }
    }
}

// Cut slightly deeper than the tab, as a tilted block has material above it.
module slots() {
    for (right = [false, true]) if ((right ? right_end : left_end) == "slot")
        translate(is_corner ? [1, 0, 0] : [0, -1, 0]) at_end(right, tab_thickness + 1.2)
            mirror([0, 1]) offset(delta = connector_clearance) tab_shape();
}

// Both parts run along z here, in their mounted position.
module holder() {
    if (is_corner) corner_mirror() difference() {
        union() {
            linear_extrude(part_length, convexity = 6) corner_profile();
            tabs();
        }
        slots();
        // Through the long leg, centered between the hooks.
        x = (hook_left * cos(slope) - (opening_v - hook) * sin(slope)
            + hook_right * cos(slope) - opening_v * sin(slope)) / 2;
        if (screw_holes) for (z = screw_positions) screw_bore(x, z, 2 * long_leg);
    }
    else difference() {
        union() {
            linear_extrude(part_length, convexity = 6) block_profile();
            tabs();
        }
        slots();
        x = (reach_left(screw_angle) + reach_right(screw_angle)) / 2 / cos(screw_lean);
        if (screw_holes) for (z = screw_positions)
            screw_bore(x, z, 2 * (block_height + block_width), screw_lean);
    }
}

module diffuser() {
    linear_extrude(part_length, convexity = 6) diffuser_profile();
}

// Center a part on the bed. A negative angle keeps diagonal parts clear of the
// front left corner, which X1 and P1 printers cannot reach.
module on_bed(center_x, extra_left = 0, extra_right = 0) {
    rotate(-print_angle) translate([(extra_left - extra_right - part_length) / 2, 0, 0])
        rotate([90, 0, 90]) translate([-center_x, 0, 0]) children();
}

module holder_print() {
    if (!is_corner) on_bed(body_left + body_width / 2, left_extra, right_extra) holder();
    else on_bed(short_leg / 2, left_extra, right_extra) {
        // Turn the short leg onto the bed.
        if (corner_tilt > 45) translate([short_leg, 0, 0]) holder();
        else rotate(-90) holder();
    }
}

// Rounded diffusers stand on their end, in a grid around the middle of the bed.
module round_print() {
    count = ceil(part_length / round_piece_length);
    columns = ceil(sqrt(count));
    rows = ceil(count / columns);
    depth = face_height + (is_corner ? hook : leg_length);
    for (i = [0:count - 1])
        translate([(i % columns - (columns - 1) / 2) * (diffuser_width + 10),
            (floor(i / columns) - (rows - 1) / 2) * (depth + 10), 0])
            linear_extrude(part_length / count, convexity = 6)
                if (is_corner) translate([-opening_left - opening_width / 2, -opening_v + (depth - 2 * face_height) / 2])
                    corner_diffuser_profile();
                else translate([-outer_width / 2, -rim + (depth - 2 * face_height) / 2]) block_diffuser_profile();
}

module diffuser_print() {
    if (is_round) round_print();
    // Face down.
    else on_bed(0) linear_extrude(part_length, convexity = 6) rotate(180)
        if (is_corner) translate([-opening_left - opening_width / 2, -opening_v - face_height])
            corner_diffuser_profile();
        else translate([-outer_width / 2, -rim - face_height]) block_diffuser_profile();
}

// Turn a mounted part so that its back lies on the xy plane.
module mounted() {
    rotate([90, 0, 90]) translate([-(body_left + body_width / 2), 0, -part_length / 2]) children();
}

// Stand-in for the LED strip, for previews only.
module strip_dummy() {
    if (is_corner) corner_mirror() rotate(slope)
        translate([strip_left_u + (pocket_width - strip_width) / 2, platform_v]) square([strip_width, strip_height]);
    else rotate(block_tilt) translate([(outer_width - strip_width) / 2, floor_thickness])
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
echo("STRIPTEASE", part_length, body_width, body_height, diffuser_width, face,
    strip_width, strip_height, fits, print_angle,
    bed_width + 2 * bed_margin, bed_depth + 2 * bed_margin, max(diagonal_lengths) - extra);

if (render_part == "holder") holder_print();
else if (render_part == "diffuser") diffuser_print();
else if (render_part == "holder_view") mounted() holder();
else if (render_part == "diffuser_view") mounted() diffuser();
else if (render_part == "strip_view") mounted() linear_extrude(part_length) strip_dummy();
else if (render_part == "holder_section") holder_profile();
else if (render_part == "diffuser_section") diffuser_profile();
else if (render_part == "strip_section") strip_dummy();
else if ($preview) assembly();
