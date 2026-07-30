// ─────────────────────────────────────────────────────────────────────────────
// Design Tokens — "Titanium Forge" Design System by Stitch
// Premium dark industrial theme for Raj Aluminiums
// ─────────────────────────────────────────────────────────────────────────────

export const colors = {
  // ── Background Tiers (Tonal Layering) ───────────────────────────────────
  bg: {
    primary:    '#0b1326',  // L0: Floor — main app background
    secondary:  '#171f33',  // L1: Plates — cards, sections
    tertiary:   '#222a3d',  // L2: Active — hovered/focused cards
    elevated:   '#2d3449',  // L3: Input fields, elevated surfaces
    deepWell:   '#060e20',  // Inset — deep wells, inner areas
    bright:     '#31394d',  // Bright — surface bright state
  },

  // ── Brand Colors ────────────────────────────────────────────────────────
  accent: {
    primary:   '#2563EB',  // Royal Blue — CTA, active tabs
    primaryLight: '#b4c5ff', // Light blue — text highlights
    secondary: '#3e495d',  // Muted secondary container
    success:   '#10B981',  // Emerald — healthy stock, totals
    warning:   '#F59E0B',  // Amber — low stock, caution
    danger:    '#EF4444',  // Rose — critical alerts, errors
    info:      '#06B6D4',  // Cyan — informational
    purple:    '#8B5CF6',  // Purple — special badges
  },

  // ── Text ─────────────────────────────────────────────────────────────────
  text: {
    primary:   '#dae2fd',  // on_background — headings, values
    secondary: '#c3c6d7',  // on_surface_variant — body text
    muted:     '#aeb9d0',  // on_secondary_container — supporting text
    disabled:  '#8d90a0',  // outline — disabled, timestamps
    hint:      '#606e84',  // tertiary_container — hints
    inverse:   '#283044',  // inverse_on_surface
  },

  // ── Borders & Outlines ──────────────────────────────────────────────────
  border: {
    default:  'transparent',        // No-border rule from design system
    subtle:   'rgba(67,70,85,0.15)', // Ghost border — outline_variant@15%
    focus:    '#b4c5ff',             // Focus state blue glow
  },

  // ── Error ────────────────────────────────────────────────────────────────
  error: {
    bg:   '#93000a',
    text: '#ffb4ab',
  },
} as const;

// ── Spacing Scale (x2) ───────────────────────────────────────────────────────

export const spacing = {
  xxs: 2,
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20,
  xxl: 28,
  xxxl: 40,
  section: 48,   // vertical section spacing (cards)
} as const;

// ── Typography ───────────────────────────────────────────────────────────────

export const fontSize = {
  xs:    11,
  sm:    13,
  md:    15,
  lg:    17,
  xl:    20,
  xxl:   24,
  xxxl:  32,
  display: 40,   // hero metrics
} as const;

export const fontWeight = {
  regular:   '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
  extrabold: '800' as const,
};

export const letterSpacing = {
  tight:   -0.5,
  normal:   0,
  wide:     0.5,
  label:    1.2,   // uppercase industrial labels
} as const;

// ── Border Radius ────────────────────────────────────────────────────────────

export const borderRadius = {
  none: 0,
  xs:   4,
  sm:   8,     // inputs, small elements
  md:   12,    // cards, containers
  lg:   16,    // large containers
  xl:   20,    // modals
  full: 9999,  // chips, pills, avatars
} as const;

// ── Elevation (Tinted Shadows) ───────────────────────────────────────────────

export const shadow = {
  none: {},
  ambient: {
    shadowColor: 'rgba(0,0,0,0.4)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 4,
  },
  glow: {
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  float: {
    shadowColor: 'rgba(0,0,0,0.5)',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 1,
    shadowRadius: 40,
    elevation: 8,
  },
} as const;

// ── Gradient Helper ──────────────────────────────────────────────────────────
// React Native doesn't support CSS gradients natively.
// Use these with expo-linear-gradient or as reference colors.

export const gradients = {
  primary: ['#2563EB', '#b4c5ff'] as const,  // 135° CTA gradient
  surface: ['#171f33', '#222a3d'] as const,   // surface depth
} as const;
