// Striptease: LED strip holders with snap-on diffuser, corners and end caps.
// SPDX-License-Identifier: GPL-3.0-or-later
// https://github.com/SeeDoubleYou/striptease
//
// Compatible with OpenSCAD 2021.01 and MakerWorld's Parametric Model Maker.
// The web page builds its form from the customizer comments in this file, so a
// parameter added here also appears there. All lengths are in millimeters.

/* [Parts] */
// Piece to make. A horizontal corner turns on the same surface, a vertical corner goes on to the next one. A tilted light shines to the inside or the outside of a horizontal corner. One outer corner per profile prints as two halves to glue together.
piece = "straight"; // [straight:Straight, horizontal_inner:Horizontal inner corner, horizontal_outer:Horizontal outer corner, vertical_inner:Vertical inner corner, vertical_outer:Vertical outer corner, caps:End caps]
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
printer = "bambu_256"; // [bambu_180:Bambu Lab A1 mini, bambu_256:Bambu Lab A1 / P1 / P2S / X1, bambu_h2d:Bambu Lab H2D, prusa_mk4s:Prusa MK4S, prusa_core_one:Prusa CORE One+, custom:Custom bed size]
// Bed width
custom_bed_width = 220; // [100:1:600]
// Bed depth
custom_bed_depth = 220; // [100:1:600]
// Space to keep free along the bed edges
bed_margin = 3; // [0:0.5:20]

// Length of each side of a corner, measured along its shortest edge
corner_length = 30; // [20:1:100]

/* [End caps] */
// Which caps to make. Keep all other settings the same as for the holder. The caps then fit its left and right end: a cap for a plain end presses on, a tab or slot gets the matching connector. On a slim corner for a strip of 6 mm or narrower, glue the cap on a plain end.
cap_ends = "both"; // [both:Left and right, left:Left only, right:Right only]
// Height of the caps
cap_cover = "diffuser"; // [diffuser:Cover holder and diffuser, holder:Cover the holder only]
// Opening for the strip or its cable
cable_opening = "left"; // [none:None, left:In the left cap, right:In the right cap, both:In both caps]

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
// How far the diffuser clips reach behind the edges of the holder. Increase it if the diffuser comes off too easily. Hook one long side in first, then press the other side down. On a slim corner or a tilted block, the diffuser fits only one way around.
snap_grip = 0.5; // [0.3:0.1:0.8]
// Gap on each side of the snap fit. Increase it if the diffuser is too tight.
snap_clearance = 0.15; // [0.05:0.05:0.5]
// Gap around the connector tab and in the end caps. Increase it if pieces do not slide together, decrease it if a cap is loose.
connector_clearance = 0.15; // [0.05:0.05:0.5]

/* [Hidden] */
// "holder" or "diffuser" renders one part, laid out for printing. The web page
// also uses "holder_view", "diffuser_view" and "strip_view" for its preview.
// The "_placed" variants start at the origin and run along x, to build a whole
// run from them. "info" only reports the sizes.
// The "_section" and "_icon" variants are the 2D views for the shape selectors.
// "holder_support" fills the slots that need support, laid out like "holder". It
// is empty if there are none. The web page passes it to the slicer.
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
    // P2S: the printer preset in Bambu Studio 2.9.2, https://github.com/bambulab/BambuStudio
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

// "Corner" in the names below is the slim corner profile. A piece that goes
// around a corner is called a turn.
is_caps = piece == "caps";
is_turn = piece != "straight" && !is_caps;
is_corner = profile == "corner";
is_flat = profile == "flat";
is_round = diffuser_shape == "round";

// Cross-section of the block and the flat profile, before tilting. x runs
// across the strip, y away from the wall.
block_tilt = profile == "block" ? tilt : 0;
strip_clearance = 0.3;
leg = 1; // thickness of the diffuser legs
hook = 3.5; // depth of the short diffuser legs on the slim profiles
// How far the ridge reaches into the wall. Keep some wall behind the groove.
snap_overlap = min(snap_grip, is_corner ? 1 : wall - 0.7);
// The ridge widens over snap_lead from the end of the leg, so that it slides in.
// The widest part is several layers high, or a printer rounds it away.
snap_lead = 0.9;
snap_crest = 0.4;

// On the bed, one side of a tilted opening hangs over the other. An edge to clip
// behind would hang there without anything below it. On that side the diffuser leg
// clips behind a finger instead, which rises from below between leg and strip.
has_finger = is_corner || block_tilt > 15;
finger_stem = 0.9; // thickness behind the groove
// The leg can bend away from the finger until it touches the wall.
finger_leg = snap_overlap + 0.1; // from the wall to the leg
finger_face = finger_leg + leg + snap_clearance; // from the wall to the finger
finger_room = finger_face + snap_overlap + 0.1 + finger_stem;
screw_seat = 0.8; // material under the narrow end of the countersink
screw_cone = (screw_head_diameter - screw_diameter) / 2;
screw_room = screw_head_diameter + 0.4;
has_connector = left_end != "plain" || right_end != "plain";
// A connector is as thick as the floor, so it needs a thicker one.
floor_thickness = max(is_flat ? 1.6 : 2, screw_holes ? screw_seat + screw_cone : 0, has_connector ? 3 : 0);

// Screw heads have to pass through the channel, also with a narrow strip.
pocket_width = max(strip_width + 2 * strip_clearance, screw_holes && !is_corner ? screw_room : 0);
pocket_left = wall + leg + snap_clearance;
slot_width = pocket_width + leg + snap_clearance + (has_finger ? finger_room : leg + snap_clearance);
outer_width = slot_width + 2 * wall;
// In a block the strip sits in a pocket and the diffuser legs stop on the ledge
// above it. In the flat profile the short legs reach down beside the strip.
ledge = is_flat ? floor_thickness : floor_thickness + strip_height;
rim = ledge + (is_flat ? max(strip_height + slim_light_gap, hook + 0.1) : light_gap);
leg_length = (is_flat ? hook : light_gap) - 0.3;

// Tilting makes the back wider: the body is filled straight down to the wall,
// which keeps the back flat and the print free of supports.
block_left = -rim * sin(block_tilt);
block_width = outer_width * cos(block_tilt) + rim * sin(block_tilt);
block_height = rim * cos(block_tilt) + outer_width * sin(block_tilt);

// Screws sit under the strip, at a right angle to the back where possible. A
// tilted channel is only partly open from that side, so for steep tilts the
// screw leans toward the light until its head and the screwdriver fit through.
// `a` is the angle between the screw and the direction of the light.
function reach_left(a) = pocket_left * cos(a) - floor_thickness * sin(a);
function reach_right(a) = min(reach_left(a) + pocket_width * cos(a),
    (wall + slot_width) * cos(a) - rim * sin(a),
    has_finger ? (pocket_left + pocket_width) * cos(a) - (ledge + hook) * sin(a) : 1e6);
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
// The faces beside the left leg rise at 45 degrees from the bed at any slope. Along
// the light, they move this much to the left per millimeter.
lean = tan(45 - slope);
// Leave room for the light, for the hooks beside the strip on both sides, and
// for a screwdriver between the hooks.
opening_v = max(
    platform_v + strip_height + slim_light_gap,
    // The finger is widest at the strip.
    (hook_wall + finger_room + hook / tan(slope) - platform_v * lean - strip_left_u) / (1 / tan(slope) - lean),
    hook + (hook_room + strip_left_u + pocket_width) / tan(slope),
    screw_holes ? sin(slope) * (screw_room + hook * sin(slope) + hook_wall * cos(slope) - leg_wall
        + (hook / tan(slope) + hook_wall + finger_room) * (cos(slope) + sin(slope))) : 0);
opening_left = -opening_v / tan(slope);
opening_width = opening_v / (sin(slope) * cos(slope));
hook_left = -(opening_v - hook) / tan(slope) + hook_wall;
hook_right = (opening_v - hook) * tan(slope) - hook_wall;
// Open part of the long leg, seen along the screws: from the foot of the finger to
// the rim on the other side.
screw_left = (hook_left + finger_room) * (cos(slope) + sin(slope))
    + opening_v * (cos(slope) - sin(slope)) - leg_wall;
screw_right = hook_right * cos(slope) - opening_v * sin(slope);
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
tab_length = length_mode == "custom" && !is_turn ? min(12, custom_length / 2 - 7) : 12;
tab_hook = 1.5; // how far the head is wider than the neck, on each side
// Shorter pieces get a shorter tab, which does not lock into a full slot.
shortest_run_piece = 38;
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
straight_fits = length_wanted + extra <= max(diagonal_lengths) || (parts == "diffuser" && is_round);
part_length = max(10, length_wanted);

// Turns: two arms that meet in a miter at 45 degrees. Like everything below,
// they are modeled before corner_mirror(). `turn` is the direction in the cross
// section that the second arm goes to. Mirroring swaps the two surfaces of a slim
// corner, and with that horizontal and vertical.
is_mirrored = is_corner && corner_tilt > 45;
turn_sign = piece == "horizontal_outer" || piece == "vertical_outer" ? 1 : -1;
turn = (piece == "horizontal_inner" || piece == "horizontal_outer") != is_mirrored
    ? [turn_sign, 0] : [0, -turn_sign];
// Points around the cross-section, with the diffuser face up to height h.
function spin(a, p) = [p[0] * cos(a) - p[1] * sin(a), p[0] * sin(a) + p[1] * cos(a)];
function outline_points(h) = is_corner
    ? concat([[-long_leg, 0], [0, 0], [0, short_leg]],
        [for (u = [opening_left, opening_left + opening_width]) spin(slope, [u, opening_v + h])])
    : concat([[block_left, 0], [block_left + block_width, 0]],
        [for (x = [0, outer_width], y = [0, rim + h]) spin(block_tilt, [x, y])]);
function along_turn(h) = [for (p = outline_points(h)) p * turn];
// Straight part of each arm, with room for the connector and a screw.
turn_connector_room = has_connector ? tab_length + 1 + connector_clearance : 0;
turn_screw_z = max(corner_length / 2, turn_connector_room + screw_head_diameter / 2);
arm = max(corner_length, turn_connector_room + 2, screw_holes ? turn_screw_z + screw_head_diameter / 2 + 1 : 0);
// The miter runs through all points where z = miter_z - p * turn.
miter_z = arm + max(along_turn(face_height));
turn_side = miter_z - min(along_turn(0)); // longest edge of an arm
diffuser_side = miter_z - min(along_turn(face_height));

// Distance along the wall that a corner covers on each side. It is measured to
// the corner of the wall, or for a turn on one surface to its outside edge.
turn_reach = is_corner || turn * [1, 0] == 0 ? miter_z : turn_side;

// Holders lie on the side that carries the connectors: the back, or the short
// leg of a slim corner. A turn in that plane, or up from it, prints in one piece.
// A turn down from it prints as two mitered halves to glue together.
bed_normal = is_corner ? [-1, 0] : [0, 1];
turn_flat = turn * bed_normal == 0;
turn_halves = turn * bed_normal < 0;
// One arm stands up. If only one end has a tab, that arm lies down, because a
// tab is stronger when its layers run along it.
turn_up = !turn_flat && !turn_halves;
right_lies = left_end != "tab" && right_end == "tab";
// A diffuser is only one piece if its whole face can lie on the bed. Otherwise
// each half snaps on by itself.
diffuser_whole = turn_flat && !is_corner && block_tilt == 0 && !is_round;
part_gap = 5; // between parts on the bed
turn_holder_size = turn_flat ? [turn_side + left_extra, turn_side + right_extra]
    : turn_halves ? [turn_side + max(left_extra, right_extra), 2 * print_width + part_gap]
    : [turn_side + max(left_extra, right_extra), print_width];
turn_diffuser_size = diffuser_whole ? [diffuser_side, diffuser_side]
    : is_round ? [face_height + rim, 2 * diffuser_width + part_gap]
    : [diffuser_side, 2 * diffuser_width + part_gap];
turn_spare = min([for (size = concat(parts != "diffuser" ? [turn_holder_size] : [],
        parts != "holder" ? [turn_diffuser_size] : []))
    min(bed_width - size[0], bed_depth - size[1])]);

// End caps. A cap that takes a tab is a block with a slot in it.
cap_wall = 2;
cap_plug = 3; // depth of the plug between the diffuser legs
// A cap on a plain end holds on to the holder over this depth. On a slim corner a
// peg fills the hollow behind the platform. Other profiles have no such hollow, so
// there a lip goes around them. Small ribs press against the holder.
cap_grip = 4;
cap_lip = is_corner ? 0 : 1.2; // thickness
cap_rib = 0.25;
function cap_length(end) = cap_wall + (end == "tab" ? tab_length + connector_clearance : 0);
cap_points = outline_points(cap_cover == "diffuser" ? face_height : 0);
cap_edge = left_end == "plain" || right_end == "plain" ? cap_lip + connector_clearance : 0;
cap_x = [min([for (p = cap_points) p[0]]) - cap_edge, max([for (p = cap_points) p[0]]) + cap_edge];
cap_y = [min([for (p = cap_points) p[1]]), max([for (p = cap_points) p[1]]) + cap_edge];
cap_count = cap_ends == "both" ? 2 : 1;
caps_width = cap_count * (cap_x[1] - cap_x[0] + part_gap) - part_gap;

fits = is_turn ? turn_spare >= 0
    : is_caps ? caps_width <= bed_width && cap_y[1] <= bed_depth
    : straight_fits;
shown_length = is_turn ? turn_side
    : is_caps ? max(cap_length(left_end), cap_length(right_end)) : part_length;
longest = is_turn ? corner_length + turn_spare : max(diagonal_lengths) - extra;

module block_profile() {
    difference() {
        hull() {
            rotate(block_tilt) square([outer_width, rim]);
            translate([block_left, 0]) square([block_width, 0.01]);
        }
        rotate(block_tilt) {
            translate([pocket_left, floor_thickness])
                square([pocket_width, rim]);
            translate([wall, ledge]) square([slot_width, rim]);
            translate([wall, rim - leg_length]) groove();
            if (!has_finger) translate([wall + slot_width, rim - leg_length]) mirror([1, 0]) groove();
        }
    }
    if (has_finger) rotate(block_tilt)
        translate([wall + slot_width, rim - leg_length]) mirror([1, 0]) finger(leg_length - light_gap + hook, 0.4, 0);
}

module block_diffuser_profile() {
    block_diffuser_face();
    block_diffuser_legs();
}

module block_diffuser_face() {
    diffuser_face(0, outer_width, pocket_left,
        wall + slot_width - (has_finger ? finger_leg + leg : leg + snap_clearance), rim);
}

module block_diffuser_legs() {
    translate([wall, rim - leg_length]) diffuser_leg(leg_length);
    translate([wall + slot_width, rim - leg_length]) mirror([1, 0])
        if (has_finger) finger_diffuser_leg(leg_length, 0); else diffuser_leg(leg_length);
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

// Clip on the outside of a diffuser leg, which ends at y = 0 and has its outer
// face on x = 0. The 45 degree flank holds the diffuser, and prints without supports.
module ridge() {
    depth = snap_overlap + snap_clearance;
    top = snap_lead + snap_crest;
    polygon([[0, 0], [-depth, snap_lead], [-depth, top], [0, top + depth], [0.3, top + depth], [0.3, 0]]);
}

// Height of the edge that the ridge clips behind.
snap_top = snap_lead + snap_crest + snap_overlap + 0.15;

// Room for the ridge in a wall with its face on x = 0.
module groove() {
    depth = snap_overlap + 0.1;
    polygon([[0.01, 0], [0, 0], [-depth, snap_lead - 0.15], [-depth, snap_top - depth],
        [0, snap_top], [0.01, snap_top]]);
}

// The modules below place the end of a leg on y = 0 and the wall beside it on x = 0.
module diffuser_leg(length) {
    translate([snap_clearance, 0]) {
        square([leg, length + face / 2]);
        ridge();
    }
}

// Clips behind a finger on its inside. The wide root keeps the diffuser in place,
// below that there is room to bend.
module finger_diffuser_leg(length, lean) {
    root = length - 0.6;
    translate([finger_leg, 0]) square([leg, length + face / 2]);
    translate([finger_leg + leg, 0]) mirror([1, 0]) ridge();
    polygon([[snap_clearance - lean * root, root], [finger_leg + 0.1, root],
        [finger_leg + 0.1, length + face / 2], [snap_clearance - lean * length, length + face / 2],
        [snap_clearance - lean * length, length]]);
}

// `length` is the distance to the rim, and `base` how far the finger goes down.
module finger(length, base, lean) {
    top = length - 0.2;
    difference() {
        polygon([[finger_face, -base], [finger_room + lean * (length + base), -base],
            [finger_room + lean * (length - top), top], [finger_face + 0.3, top], [finger_face, top - 0.3]]);
        translate([finger_face, 0]) mirror([1, 0]) groove();
    }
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
            translate([hook_left, opening_v - hook]) polygon([[0, 0], [0.01, 0], [0.01, hook + 1],
                [-lean * (hook + 1), hook + 1]]);
            translate([hook_right, opening_v - hook + 0.3]) mirror([1, 0]) groove();
        }
    }
    // Down to the inside of the long leg.
    intersection() {
        translate([-long_leg, leg_wall / 2]) square([long_leg - leg_wall / 2, 2 * short_leg]);
        rotate(slope) translate([hook_left, opening_v - hook + 0.3]) finger(hook - 0.3, opening_v, lean);
    }
}

module corner_diffuser_profile() {
    corner_diffuser_face();
    corner_diffuser_legs();
}

module corner_diffuser_face() {
    diffuser_face(opening_left, opening_width, hook_left + finger_leg + leg,
        hook_right - snap_clearance - leg, opening_v);
}

module corner_diffuser_legs() {
    translate([hook_left, opening_v - hook + 0.3]) finger_diffuser_leg(hook - 0.3, lean);
    translate([hook_right, opening_v - hook + 0.3]) mirror([1, 0]) diffuser_leg(hook - 0.3);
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

// Puts a shape on the side that is printed on the bed, pointing up from z = 0.
// For a corner this is the short leg, before mirroring.
module on_side(thickness) {
    if (is_corner) translate([-thickness, tab_from + tab_width / 2, 0])
        rotate([90, 0, 90]) linear_extrude(thickness) children();
    else translate([outer_width / 2 * cos(block_tilt) - floor_thickness * sin(block_tilt), thickness, 0])
        rotate([90, 0, 0]) linear_extrude(thickness) children();
}

// Moves a shape that belongs above z = 0 to one end of the holder.
module at_end(right) {
    translate([0, 0, right ? part_length : 0]) mirror([0, 0, right ? 0 : 1]) children();
}

// A tab on top of a holder that ends at z = 0.
module tab() {
    difference() {
        on_side(tab_thickness) tab_shape();
        // Stay clear of the diffuser hook in the next piece.
        if (is_corner) translate([0, 0, -1]) linear_extrude(tab_length + 2) rotate(slope)
            translate([hook_left, opening_v - hook + 0.1]) square([hook_right - hook_left, hook]);
    }
    // In a corner, the hollow behind the platform leaves room for a thick rib on
    // the tab. It starts inside the holder, joined to the short leg.
    if (is_corner) intersection() {
        on_side(long_leg) union() {
            tab_shape();
            translate([-tab_width / 2 + tab_hook, -8]) square([tab_width - 2 * tab_hook, 8]);
        }
        translate([0, 0, -20]) linear_extrude(40) difference() {
            translate([-long_leg, leg_wall]) square([long_leg, short_leg]);
            rotate(slope) translate([-long_leg, platform_v - platform - 0.3]) square(2 * long_leg);
        }
    }
}

// Cuts a slot into a holder that ends at z = 0. It is slightly deeper than the
// tab, as a tilted block has material above it.
module slot() {
    translate(is_corner ? [1, 0, 0] : [0, -1, 0]) on_side(tab_thickness + 1.2)
        mirror([0, 1]) offset(delta = connector_clearance) tab_shape();
}

// Slot ceilings narrower than this print well without support.
least_ceiling = 1.2;
slot_height = tab_thickness + 0.2; // see slot()

// The part of the slot that has material above it, seen from above. Under a
// tilted channel that is nearly all of it, beside a straight one nearly nothing.
module slot_ceiling() {
    across = is_corner ? tab_from + tab_width / 2
        : outer_width / 2 * cos(block_tilt) - floor_thickness * sin(block_tilt);
    offset(delta = least_ceiling / 2) offset(delta = -least_ceiling / 2) intersection() {
        offset(delta = connector_clearance) tab_shape();
        translate([-across, 0]) projection(cut = true) translate([0, 0, -slot_height - 0.01])
            multmatrix(is_corner ? [[0, 1, 0, 0], [0, 0, -1, 0], [-1, 0, 0, 0], [0, 0, 0, 1]]
                : [[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]])
                translate([0, 0, -2 * tab_length]) linear_extrude(2 * tab_length, convexity = 6)
                    unmirrored_profile();
    }
}

// Where a slot needs support, for a holder that ends at z = 0. It reaches a bit
// into the ceiling, so that a slicer sees which overhang it belongs to.
module slot_support() {
    on_side(slot_height + 0.6) mirror([0, 1]) slot_ceiling();
}

module tabs() {
    if (left_end == "tab") at_end(false) tab();
    if (right_end == "tab") at_end(true) tab();
}

module slots() {
    if (left_end == "slot") at_end(false) slot();
    if (right_end == "slot") at_end(true) slot();
}

// A screw at height z, in the middle of the opening it is reached through.
module screw_at(z) {
    // Through the long leg, beside the finger.
    if (is_corner) screw_bore((screw_left + screw_right) / 2, z, 2 * long_leg);
    else screw_bore((reach_left(screw_angle) + reach_right(screw_angle)) / 2 / cos(screw_lean),
        z, 2 * (block_height + block_width), screw_lean);
}

// Both parts run along z here, in their mounted position.
module holder() {
    if (is_corner) corner_mirror() unmirrored_holder(); else unmirrored_holder();
}

module unmirrored_holder() {
    if (render_part == "holder_support") {
        if (left_end == "slot") at_end(false) slot_support();
        if (right_end == "slot") at_end(true) slot_support();
    }
    else difference() {
        union() {
            linear_extrude(part_length, convexity = 6) unmirrored_profile();
            tabs();
        }
        slots();
        if (screw_holes) for (z = screw_positions) screw_at(z);
    }
}

module unmirrored_profile() {
    if (is_corner) corner_profile(); else block_profile();
}

module diffuser() {
    linear_extrude(part_length, convexity = 6) diffuser_profile();
}

// Keeps the part of the first arm up to the miter.
module mitered() {
    size = 4 * (miter_z + long_leg + block_width + block_height);
    intersection() {
        children();
        multmatrix([[1, 0, 0, 0], [0, 1, 0, 0], [-turn[0], -turn[1], 1, miter_z], [0, 0, 0, 1]])
            translate([-size / 2, -size / 2, -size]) cube(size);
    }
}

// Mirrors the first arm in the miter, which makes it the second arm.
module second_arm() {
    x = turn[0];
    y = turn[1];
    multmatrix([[1 - x * x, -x * y, -x, x * miter_z], [-x * y, 1 - y * y, -y, y * miter_z],
        [-x, -y, 0, miter_z], [0, 0, 0, 1]]) children();
}

module turn_holder_arm(end, stands = false) {
    if (render_part == "holder_support") {
        // The slot of an arm that stands up is open at the top.
        if (end == "slot" && !stands) mirror([0, 0, 1]) slot_support();
    }
    else difference() {
        union() {
            mitered() linear_extrude(2 * turn_side + miter_z, convexity = 6) unmirrored_profile();
            if (end == "tab") mirror([0, 0, 1]) tab();
        }
        if (end == "slot") mirror([0, 0, 1]) slot();
        if (screw_holes) screw_at(turn_screw_z);
    }
}

module turn_holder() {
    turn_holder_arm(left_end, turn_up && right_lies);
    second_arm() turn_holder_arm(right_end, turn_up && !right_lies);
}

module diffuser_angle() {
    rotate(is_corner ? slope : block_tilt) children();
}

// The legs of a separate half stop where the miter begins, so that the second
// half can still be pressed in after the first.
module turn_diffuser_arm() {
    length = 2 * turn_side + miter_z;
    mitered() linear_extrude(length, convexity = 6) diffuser_angle()
        if (is_corner) corner_diffuser_face(); else block_diffuser_face();
    mitered() linear_extrude(diffuser_whole ? length : arm, convexity = 6) diffuser_angle()
        if (is_corner) corner_diffuser_legs(); else block_diffuser_legs();
}

module turn_diffuser() {
    turn_diffuser_arm();
    second_arm() turn_diffuser_arm();
}

module turn_strip() {
    module strip_arm() {
        mitered() linear_extrude(2 * turn_side + miter_z) unmirrored_strip();
    }
    strip_arm();
    second_arm() strip_arm();
}

// A cap for a holder that starts at z = 0. The cap is below that.
module cap(end, opening) {
    length = cap_length(end);
    difference() {
        union() {
            difference() {
                translate([0, 0, -length]) linear_extrude(length, convexity = 4)
                    if (end == "plain" && !is_corner) cap_around(connector_clearance + cap_lip);
                    else cap_outline();
                if (end == "tab") {
                    slot();
                    // Room for the rib on the tab of a slim corner.
                    if (is_corner) translate([0, 0, cap_wall - length]) linear_extrude(length) difference() {
                        translate([-long_leg, leg_wall]) square([long_leg - leg_wall, short_leg]);
                        rotate(slope) translate([-long_leg, platform_v - platform]) square(2 * long_leg);
                    }
                }
            }
            if (end == "slot") intersection() {
                tab();
                translate([-500, -500, -cap_wall / 2]) cube(1000);
            }
            if (end == "plain") translate([0, 0, -cap_wall / 2]) {
                linear_extrude(cap_wall / 2 + cap_plug) cap_plug_profile();
                linear_extrude(cap_wall / 2 + cap_grip) cap_grip_profile();
                // The ribs start a bit later, so that the cap finds its place first.
                linear_extrude(cap_wall / 2 + cap_grip - 1) cap_rib_profile();
            }
        }
        if (opening) translate([0, 0, -length - 1])
            linear_extrude(length + cap_grip + 2) cable_profile();
    }
}

// The end of the holder, with or without the diffuser.
module cap_outline() {
    hull() {
        unmirrored_profile();
        if (cap_cover == "diffuser") diffuser_angle()
            if (is_corner) corner_diffuser_face(); else block_diffuser_face();
    }
}

// The outline of a block or flat profile, enlarged but still flat on the wall. A
// cap for only the holder leaves the front free.
module cap_around(distance) {
    size = 4 * (block_width + block_height + face_height);
    intersection() {
        offset(r = distance, $fn = 32) cap_outline();
        translate([-size, 0]) square(2 * size);
        if (cap_cover == "holder") rotate(block_tilt) translate([-size, rim - 2 * size]) square(2 * size);
    }
}

// The hollow between the legs and the platform of a slim corner. Its corners are
// where the legs meet, at the long leg and at the short leg.
hollow_v = platform_v - platform;
hollow = [[-leg_wall, leg_wall], [(leg_wall * cos(slope) - hollow_v) / sin(slope), leg_wall],
    [-leg_wall, (hollow_v - leg_wall * sin(slope)) / cos(slope)]];

// What holds a cap on a plain end: a peg in a slim corner, else a lip.
module cap_grip_profile() {
    // Beside a narrow strip the hollow is too small for a useful peg.
    if (is_corner) offset(delta = 0.6) offset(delta = -0.6 - connector_clearance) polygon(hollow);
    else difference() {
        cap_around(connector_clearance + cap_lip);
        cap_around(connector_clearance);
        // Stays open at the front if there is no diffuser to hold.
        if (cap_cover == "holder") hull() block_profile();
    }
}

// Rounded ribs that reach through the gap and press against the holder.
module cap_rib_profile() {
    radius = 0.8;
    // Halfway each side of the hollow, pointing outward.
    if (is_corner) intersection() {
        for (i = [0:2]) {
            a = hollow[i];
            b = hollow[(i + 1) % 3];
            out = [a[1] - b[1], b[0] - a[0]] / norm(b - a);
            translate((a + b) / 2 - out * (radius + connector_clearance - cap_rib)) circle(radius, $fn = 24);
        }
        // Only where there is a peg.
        offset(delta = cap_rib) cap_grip_profile();
    }
    else intersection() {
        // Long enough to join the lip, which is further away beside a steep tilt.
        union() {
            translate([block_left - connector_clearance + cap_rib, rim * cos(block_tilt) / 2])
                hull() for (x = [0, 5]) translate([-radius - x, 0]) circle(radius, $fn = 24);
            rotate(block_tilt) translate([outer_width + connector_clearance - cap_rib, rim / 2])
                hull() for (x = [0, 5]) translate([radius + x, 0]) circle(radius, $fn = 24);
        }
        cap_around(connector_clearance + cap_lip);
    }
}

// Fills the space above the strip, between the legs of the diffuser.
module cap_plug_profile() {
    gap = 0.2;
    difference() {
        diffuser_angle() if (is_corner)
            translate([hook_left + finger_room + gap, platform_v + strip_height + gap])
                square([hook_right - hook_left - finger_room - snap_clearance - leg - 2 * gap,
                    opening_v - platform_v - strip_height - 2 * gap]);
        else translate([pocket_left + gap, floor_thickness + strip_height + gap])
            square([pocket_width - 2 * gap, rim - floor_thickness - strip_height - 2 * gap]);
        offset(delta = gap) unmirrored_profile();
    }
}

// At least 4 mm high for a cable, if there is room for that below the diffuser.
module cable_profile() {
    base = is_corner ? platform_v : floor_thickness;
    height = min(max(strip_height, 4), (is_corner ? opening_v : rim) - base - 1);
    diffuser_angle() translate([is_corner ? strip_left_u : pocket_left, base])
        square([pocket_width, max(strip_height, height)]);
}

module left_cap() {
    cap(left_end, cable_opening == "left" || cable_opening == "both");
}

// Before mirroring it to the right end.
module right_cap() {
    cap(right_end, cable_opening == "right" || cable_opening == "both");
}

// Around a holder of the given length, moved away from it by `gap`.
module caps(length, gap) {
    if (cap_ends != "right") translate([0, 0, -gap]) left_cap();
    if (cap_ends != "left") translate([0, 0, length + gap]) mirror([0, 0, 1]) right_cap();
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

// Undoes the model's mirroring on the bed, where any mirror direction will do.
module unmirror() {
    mirror([0, is_mirrored ? 1 : 0, 0]) children();
}

// Lays an arm along the bed's x axis, on the side with the connectors.
module lay() {
    rotate([90, 0, 90]) rotate(is_corner ? -90 : 0) children();
}

// Two halves next to each other. They are mirror images.
module mirrored_pair(width) {
    for (side = [0, 1]) mirror([0, side, 0]) translate([0, (width + part_gap) / 2, 0]) children(side);
}

module turn_holder_print() {
    // Middle of the holder's width on the bed.
    middle = is_corner ? short_leg / 2 : block_left + block_width / 2;
    if (turn_flat) {
        across = is_corner ? turn[1] : turn[0];
        translate([(left_extra - turn_side) / 2,
            across * (turn_side - right_extra) / 2 - across * miter_z, 0]) lay() turn_holder();
    }
    else if (turn_halves) translate([(max(left_extra, right_extra) - turn_side) / 2, 0, 0])
        mirrored_pair(print_width) {
            translate([0, -middle, 0]) lay() turn_holder_arm(left_end);
            translate([0, -middle, 0]) lay() turn_holder_arm(right_end);
        }
    else if (right_lies) translate([(right_extra - miter_z) / 2, 0, 0])
        rotate(180) translate([-miter_z, -middle, miter_z]) rotate([0, 90, 0])
            lay() turn_holder();
    else translate([(left_extra - miter_z) / 2, -middle, 0]) lay() turn_holder();
}

module turn_diffuser_print() {
    top = (is_corner ? opening_v : rim) + face_height;
    left = is_corner ? opening_left : 0;
    if (diffuser_whole) translate([-diffuser_side / 2, turn[0] * (miter_z - diffuser_side / 2), top])
        rotate([180, 0, 0]) lay() turn_diffuser();
    // Standing on their square ends.
    else if (is_round) mirrored_pair(diffuser_width) {
        rotate(90) translate([-left - diffuser_width / 2, face_height / 2 - top, 0]) diffuser_angle_back() turn_diffuser_arm();
        rotate(90) translate([-left - diffuser_width / 2, face_height / 2 - top, 0]) diffuser_angle_back() turn_diffuser_arm();
    }
    // Face down.
    else translate([-diffuser_side / 2, 0, 0]) mirrored_pair(diffuser_width) {
        face_down(left, top) turn_diffuser_arm();
        face_down(left, top) turn_diffuser_arm();
    }
}

module diffuser_angle_back() {
    rotate(is_corner ? -slope : -block_tilt) children();
}

module face_down(left, top) {
    rotate([90, 0, 90]) rotate(180) translate([-left - diffuser_width / 2, -top, 0]) diffuser_angle_back() children();
}

// Caps stand on their outside.
module caps_print() {
    module placed(end, side) {
        translate([side * (caps_width - (cap_x[1] - cap_x[0])) / 2, 0, cap_length(end)])
            mirror([side > 0 ? 1 : 0, 0, 0])
                translate([-(cap_x[0] + cap_x[1]) / 2, -(cap_y[0] + cap_y[1]) / 2, 0]) children();
    }
    if (cap_ends != "right") placed(left_end, -1) left_cap();
    if (cap_ends != "left") placed(right_end, 1) right_cap();
}

// The chosen piece, laid out for printing.
module piece_holder_print() {
    if (is_turn) unmirror() turn_holder_print();
    else if (is_caps) unmirror() caps_print();
    else holder_print();
}

module piece_diffuser_print() {
    if (is_turn) unmirror() turn_diffuser_print();
    else if (!is_caps) diffuser_print();
}

// The chosen piece, mounted with its back on the xy plane.
context_length = 40; // of the piece of holder shown between the caps
module piece_mounted() {
    if (is_turn) rotate(piece == "vertical_inner" ? 180 : 0)
        rotate([90, 0, 90]) mirror_if_needed() children();
    else if (is_caps) rotate([90, 0, 90])
        translate([0, 0, -context_length / 2]) mirror_if_needed() children();
    else mounted() children();
}

module mirror_if_needed() {
    if (is_corner) corner_mirror() children(); else children();
}

module piece_holder_view() {
    piece_mounted() if (is_turn) turn_holder();
    else if (is_caps) caps(context_length, tab_length + 3);
    else holder();
}

module piece_diffuser_view() {
    if (!is_caps) piece_mounted() if (is_turn) turn_diffuser(); else diffuser();
}

module piece_strip_view() {
    if (!is_caps) piece_mounted() if (is_turn) turn_strip();
    else linear_extrude(part_length) strip_dummy();
}

// Without centering. The caps belong at x = 0, before or after a run.
module placed_holder() {
    rotate([90, 0, 90]) mirror_if_needed()
        if (is_turn) turn_holder();
        else if (is_caps) caps(0, 0);
        else unmirrored_holder();
}

module placed_diffuser() {
    if (!is_caps) rotate([90, 0, 90])
        if (is_turn) mirror_if_needed() turn_diffuser(); else diffuser();
}

// The ends of the holder that the caps go on, for previews only.
module context_view() {
    if (is_caps) piece_mounted() difference() {
        union() {
            linear_extrude(context_length, convexity = 6) unmirrored_profile();
            if (left_end == "tab") mirror([0, 0, 1]) tab();
            if (right_end == "tab") translate([0, 0, context_length]) tab();
        }
        if (left_end == "slot") mirror([0, 0, 1]) slot();
        if (right_end == "slot") translate([0, 0, context_length]) slot();
    }
}

// Pictures for the piece selector. Vertical corners, caps and the straight piece
// are cut lengthwise through the middle, horizontal corners are seen from above.
module icon() {
    if (piece == "horizontal_inner" || piece == "horizontal_outer") projection() children();
    else projection(cut = true) rotate([-90, 0, 0]) translate([0, -outer_width / 2, 0]) children();
}

module icon_side() {
    rotate([90, 0, 90]) children();
}

module holder_icon() {
    icon() icon_side() if (is_turn) turn_holder();
    else if (is_caps) {
        caps(context_length, 5);
        linear_extrude(context_length, convexity = 6) unmirrored_profile();
    }
    else linear_extrude(context_length, convexity = 6) unmirrored_profile();
}

module diffuser_icon() {
    icon() icon_side() if (is_turn) turn_diffuser();
    else linear_extrude(context_length, convexity = 6) diffuser_profile();
}

module strip_icon() {
    icon() icon_side() if (is_turn) turn_strip();
    else linear_extrude(context_length) unmirrored_strip();
}

// The surface that the holder is mounted on.
module wall_icon() {
    depth = 5;
    module arm() {
        mitered() translate([0, 0, -8]) linear_extrude(2 * turn_side + miter_z) translate([0, -depth]) square([outer_width, depth]);
    }
    if (is_turn) icon() icon_side() {
        arm();
        second_arm() arm();
    }
    else translate([-8, -depth]) square([context_length + 16, depth]);
}

// Turn a mounted part so that its back lies on the xy plane.
module mounted() {
    rotate([90, 0, 90]) translate([-(body_left + body_width / 2), 0, -part_length / 2]) children();
}

// Stand-in for the LED strip, for previews only.
module strip_dummy() {
    if (is_corner) corner_mirror() unmirrored_strip(); else unmirrored_strip();
}

module unmirrored_strip() {
    if (is_corner) rotate(slope)
        translate([strip_left_u + (pocket_width - strip_width) / 2, platform_v]) square([strip_width, strip_height]);
    else rotate(block_tilt) translate([pocket_left + (pocket_width - strip_width) / 2, floor_thickness])
        square([strip_width, strip_height]);
}

module assembly() {
    if (parts != "diffuser" || is_caps) color("#3a3d44") piece_holder_view();
    if (parts != "holder") color("#f4f1e8") piece_diffuser_view();
    color("#b8b4a8") context_view();
}

// MakerWorld print plates. The first plate must not be empty.
module mw_plate_1() {
    if (parts == "diffuser" && !is_caps) piece_diffuser_print(); else piece_holder_print();
}

module mw_plate_2() {
    if (parts == "both" && !is_caps) piece_diffuser_print();
}

module mw_assembly_view() {
    assembly();
}

// The web page reads this line to show the resulting sizes.
echo("STRIPTEASE", shown_length, body_width, body_height, diffuser_width, face,
    strip_width, strip_height, fits, print_angle,
    bed_width + 2 * bed_margin, bed_depth + 2 * bed_margin, longest,
    is_turn ? turn_reach : 0, is_turn ? miter_z : 0, shortest_run_piece);

if (render_part == "holder") piece_holder_print();
else if (render_part == "holder_support") {
    if (!is_caps) piece_holder_print();
}
else if (render_part == "diffuser") piece_diffuser_print();
else if (render_part == "holder_view") piece_holder_view();
else if (render_part == "diffuser_view") piece_diffuser_view();
else if (render_part == "strip_view") piece_strip_view();
else if (render_part == "holder_placed") placed_holder();
else if (render_part == "diffuser_placed") placed_diffuser();
else if (render_part == "info") cube(1);
else if (render_part == "context_view") context_view();
else if (render_part == "holder_section") holder_profile();
else if (render_part == "diffuser_section") diffuser_profile();
else if (render_part == "strip_section") strip_dummy();
else if (render_part == "holder_icon") holder_icon();
else if (render_part == "diffuser_icon") diffuser_icon();
else if (render_part == "strip_icon") strip_icon();
else if (render_part == "wall_icon") wall_icon();
else if ($preview) assembly();
