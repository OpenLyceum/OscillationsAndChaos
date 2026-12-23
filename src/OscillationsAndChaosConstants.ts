/**
 * OscillationsAndChaosConstants.ts
 *
 * Sim-wide named constants, grouped by topic: accessibility announcement delays,
 * layout, fonts, play-area drawing, slider ranges with the drawing sizes they map to,
 * spring drawing and vector scales. Physics presets and model Property ranges stay
 * with the screen models that own them.
 */
import { Range } from "scenerystack/dot";
import OscillationsAndChaosNamespace from "./OscillationsAndChaosNamespace.js";

/**
 * Delay for parameter change announcements (ms).
 * Wait for rapid changes (e.g., slider drag events) to stabilize.
 */
export const PARAMETER_CHANGE_ANNOUNCEMENT_DELAY = 300;

/**
 * Delay for graph change announcements (ms).
 * Shorter delay for graph updates since they're less frequent.
 */
export const GRAPH_CHANGE_ANNOUNCEMENT_DELAY = 200;

// ── Layout spacing and margins ──

/**
 * Small gaps between elements
 */
export const SPACING_SMALL = 10;

/**
 * Medium gaps (e.g., panel spacing)
 */
export const SPACING_MEDIUM = 15;

/**
 * Large gaps between sections
 */
export const SPACING_LARGE = 20;

/**
 * Standard panel horizontal padding
 */
export const PANEL_MARGIN_X = 10;

/**
 * Standard panel vertical padding
 */
export const PANEL_MARGIN_Y = 10;

// ── Font sizes ──

/**
 * Standard body text and UI labels
 */
export const FONT_SIZE_BODY_TEXT = 12;

/**
 * Secondary labels and descriptions
 */
export const FONT_SIZE_SECONDARY_LABEL = 14;

/**
 * Screen section titles
 */
export const FONT_SIZE_SCREEN_TITLE = 18;

/**
 * Preset selector items
 */
export const FONT_SIZE_PRESET_LABEL = 12;

// ── Dialog and panel sizing ──

/**
 * Left margin for graphs
 */
export const GRAPH_LEFT_MARGIN = 10;

/**
 * Space between vector panel and graph
 */
export const GRAPH_TO_VECTOR_PANEL_SPACING = 10;

/**
 * Space kept between the graph's right edge and the horizontal center of the layout
 */
export const GRAPH_RIGHT_MARGIN = 100;

/**
 * Initial graph height (pixels); the graph is resizable
 */
export const GRAPH_HEIGHT = 300;

/**
 * Maximum number of points the graph keeps
 */
export const GRAPH_MAX_DATA_POINTS = 2000;

/**
 * Inset of panels and buttons from the edges of the layout bounds
 */
export const SCREEN_VIEW_MARGIN = 10;

/**
 * Distance from the right edge of the layout to the right edge of the info button
 */
export const INFO_BUTTON_RIGHT_INSET = 60;

/**
 * Maximum width of the info dialog's description and equations
 */
export const INFO_DIALOG_MAX_WIDTH = 700;

/**
 * Vertical space between stacked equations in the info dialog
 */
export const INFO_DIALOG_EQUATION_SPACING = 12;

// ── Play area (view pixels unless noted) ──

/**
 * Height of the spring screens' ceiling, where the top spring is attached
 */
export const SPRING_ANCHOR_Y = 80;

/**
 * Largest model-view scale of the spring screens (pixels per meter). The scene zooms out
 * from it when the motion needs more room.
 */
export const SPRING_PIXELS_PER_METER = 50;

/**
 * Space kept clear for the spring scene's edges: above the masses at the top of the layout,
 * and for the time controls at the bottom
 */
export const SPRING_SCENE_TOP_MARGIN = 5;
export const SPRING_SCENE_BOTTOM_MARGIN = 80;

/**
 * Shortest that a drag may leave the spring between the ceiling and a mass
 */
export const MIN_DRAGGED_SPRING_LENGTH = 10;

/**
 * Half the width of the ceiling bar the springs hang from
 */
export const CEILING_HALF_WIDTH = 20;

/**
 * Distance of the pendulum pivot below the top of the layout. With PENDULUM_REACH it leaves
 * room for the largest bob to pass over the pivot and above the time controls.
 */
export const PENDULUM_PIVOT_Y_OFFSET = 275;

/**
 * Farthest that a bob's center may be drawn from the pivot
 */
export const PENDULUM_REACH = 240;

/**
 * Largest model-view scale of the pendulum screens (pixels per meter): the longest single
 * pendulum spans PENDULUM_REACH. The double pendulum zooms out when it is longer than that.
 */
export const PENDULUM_PIXELS_PER_METER = 80;

/**
 * Radius of the pendulum pivot
 */
export const PIVOT_RADIUS = 8;

/**
 * Stroke width of pendulum rods and the spring ceiling bar
 */
export const ROD_LINE_WIDTH = 4;

/**
 * Stroke width of masses, bobs and the pivot outline
 */
export const OBJECT_LINE_WIDTH = 2;

/**
 * Radius of the dot marking a bob's center of mass
 */
export const CENTER_OF_MASS_DOT_RADIUS = 3;

/**
 * Margin between a bob's edge and its keyboard focus highlight
 */
export const FOCUS_HIGHLIGHT_MARGIN = 5;

/**
 * Horizontal offsets of the velocity, acceleration and force arrows from a spring mass's
 * center, so the three vertical arrows don't overlap
 */
export const VELOCITY_VECTOR_X_OFFSET = -15;
export const ACCELERATION_VECTOR_X_OFFSET = 10;
export const FORCE_VECTOR_X_OFFSET = 25;

// ── Slider ranges and the drawing sizes they map to ──

/**
 * Mass slider range on every screen (kg); also the domain of the mass-to-size mapping
 */
export const MASS_RANGE = new Range(0.1, 5.0);

/**
 * Spring constant slider range (N/m); also the domain of the spring line-width mapping
 */
export const SPRING_CONSTANT_RANGE = new Range(1.0, 50.0);

/**
 * Gravity slider range on every screen (m/s²)
 */
export const GRAVITY_RANGE = new Range(0.0, 20.0);

/**
 * Pendulum length slider range on both pendulum screens (m)
 */
export const PENDULUM_LENGTH_RANGE = new Range(0.5, 3.0);

/**
 * Damping slider range on the pendulum and double spring screens
 */
export const DAMPING_RANGE = new Range(0.0, 2.0);

/**
 * Damping slider range on the single spring screen, wide enough to show overdamping (N·s/m)
 */
export const SINGLE_SPRING_DAMPING_RANGE = new Range(0.0, 20.0);

/**
 * Spring stroke width across the spring constant range: stiffer springs look thicker
 */
export const SPRING_LINE_WIDTH_RANGE = new Range(1, 2.5);

/**
 * Mass block edge length across the mass range, single and double spring screens
 */
export const SINGLE_SPRING_MASS_SIZE_RANGE = new Range(30, 70);
export const DOUBLE_SPRING_MASS_SIZE_RANGE = new Range(25, 60);

/**
 * Bob radius across the mass range, pendulum and double pendulum screens
 */
export const PENDULUM_BOB_RADIUS_RANGE = new Range(12, 35);
export const DOUBLE_PENDULUM_BOB_RADIUS_RANGE = new Range(10, 30);

// ── Spring drawing (view pixels) ──

/**
 * Number of coils for single spring
 */
export const SINGLE_SPRING_LOOPS = 12;

/**
 * Number of coils for double spring
 */
export const DOUBLE_SPRING_LOOPS = 10;

/**
 * Radius of spring coils for single spring (pixels)
 */
export const SPRING_RADIUS = 5;

/**
 * Radius of spring coils for double spring (pixels)
 */
export const DOUBLE_SPRING_RADIUS = 4;

/**
 * Spring stroke width
 */
export const SPRING_LINE_WIDTH = 1;

/**
 * Left attachment segment length
 */
export const SPRING_LEFT_END_LENGTH = 5;

/**
 * Right attachment segment length
 */
export const SPRING_RIGHT_END_LENGTH = 5;

// ── Vector arrows: pixels per unit and display thresholds ──

/**
 * Scale for velocity vectors (pixels per m/s)
 */
export const VELOCITY_VECTOR_SCALE = 50;

/**
 * Scale for force vectors (pixels per Newton)
 */
export const FORCE_VECTOR_SCALE = 10;

/**
 * Scale for acceleration vectors (pixels per m/s²)
 */
export const ACCELERATION_VECTOR_SCALE = 20;

/**
 * Minimum magnitude for velocity vector display (m/s)
 */
export const VELOCITY_MIN_MAGNITUDE = 0.05;

/**
 * Minimum magnitude for force vector display (N)
 */
export const FORCE_MIN_MAGNITUDE = 0.1;

/**
 * Minimum magnitude for acceleration vector display (m/s²)
 */
export const ACCELERATION_MIN_MAGNITUDE = 0.1;

OscillationsAndChaosNamespace.register("OscillationsAndChaosConstants", {
  PARAMETER_CHANGE_ANNOUNCEMENT_DELAY,
  GRAPH_CHANGE_ANNOUNCEMENT_DELAY,
  SPACING_SMALL,
  SPACING_MEDIUM,
  SPACING_LARGE,
  PANEL_MARGIN_X,
  PANEL_MARGIN_Y,
  FONT_SIZE_BODY_TEXT,
  FONT_SIZE_SECONDARY_LABEL,
  FONT_SIZE_SCREEN_TITLE,
  FONT_SIZE_PRESET_LABEL,
  GRAPH_LEFT_MARGIN,
  GRAPH_TO_VECTOR_PANEL_SPACING,
  GRAPH_RIGHT_MARGIN,
  GRAPH_HEIGHT,
  GRAPH_MAX_DATA_POINTS,
  SCREEN_VIEW_MARGIN,
  INFO_BUTTON_RIGHT_INSET,
  INFO_DIALOG_MAX_WIDTH,
  INFO_DIALOG_EQUATION_SPACING,
  SPRING_ANCHOR_Y,
  SPRING_PIXELS_PER_METER,
  SPRING_SCENE_TOP_MARGIN,
  SPRING_SCENE_BOTTOM_MARGIN,
  MIN_DRAGGED_SPRING_LENGTH,
  CEILING_HALF_WIDTH,
  PENDULUM_PIVOT_Y_OFFSET,
  PENDULUM_REACH,
  PENDULUM_PIXELS_PER_METER,
  PIVOT_RADIUS,
  ROD_LINE_WIDTH,
  OBJECT_LINE_WIDTH,
  CENTER_OF_MASS_DOT_RADIUS,
  FOCUS_HIGHLIGHT_MARGIN,
  VELOCITY_VECTOR_X_OFFSET,
  ACCELERATION_VECTOR_X_OFFSET,
  FORCE_VECTOR_X_OFFSET,
  MASS_RANGE,
  SPRING_CONSTANT_RANGE,
  GRAVITY_RANGE,
  PENDULUM_LENGTH_RANGE,
  DAMPING_RANGE,
  SINGLE_SPRING_DAMPING_RANGE,
  SPRING_LINE_WIDTH_RANGE,
  SINGLE_SPRING_MASS_SIZE_RANGE,
  DOUBLE_SPRING_MASS_SIZE_RANGE,
  PENDULUM_BOB_RADIUS_RANGE,
  DOUBLE_PENDULUM_BOB_RADIUS_RANGE,
  SINGLE_SPRING_LOOPS,
  DOUBLE_SPRING_LOOPS,
  SPRING_RADIUS,
  DOUBLE_SPRING_RADIUS,
  SPRING_LINE_WIDTH,
  SPRING_LEFT_END_LENGTH,
  SPRING_RIGHT_END_LENGTH,
  VELOCITY_VECTOR_SCALE,
  FORCE_VECTOR_SCALE,
  ACCELERATION_VECTOR_SCALE,
  VELOCITY_MIN_MAGNITUDE,
  FORCE_MIN_MAGNITUDE,
  ACCELERATION_MIN_MAGNITUDE,
});
