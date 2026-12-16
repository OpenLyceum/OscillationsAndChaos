/**
 * OscillationsAndChaosConstants.ts
 *
 * Sim-wide named constants, grouped by topic: accessibility announcement delays,
 * layout, fonts, spring drawing and vector scales. Physics presets and ranges stay
 * with the screen models that own them.
 */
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
