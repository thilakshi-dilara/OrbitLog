import { Platform } from 'react-native';

/**
 * OrbitLog design tokens. Every screen and component reads colours, spacing,
 * typography and radii from here so the space theme stays consistent.
 *
 * Direction: a mission-control console at night. Surfaces are a quiet ink ramp,
 * cyan is the only accent (primary action, selection, links), and the colour on
 * screen comes from the article photography. Dates and times are set in mono, like
 * a mission clock.
 */
export const colors = {
  backgroundDeep: '#07080D', // tab bar, deepest surface
  background: '#0B0D14', // page: deep space ink
  surface: '#11141C', // cards
  surfaceRaised: '#1A1E28', // inputs, selected rows, pressed states
  border: 'rgba(238, 240, 245, 0.09)', // hairline
  borderStrong: 'rgba(238, 240, 245, 0.18)', // inputs and dashed drop zones
  text: '#EEF0F5', // primary text
  textMuted: '#A3A9B8', // secondary text, 8:1 on background
  textFaint: '#7A8296', // meta, captions and icons, 4.9:1 on background
  accent: '#67E8F9', // brand cyan, used as text and icon colour
  primary: '#22D3EE', // brand cyan, used as a fill
  onPrimary: '#04121A', // dark text on cyan fills
  favourite: '#FBBF24', // saved-article bookmark
  overlay: 'rgba(7, 8, 13, 0.72)',
  danger: '#F2A0A3',
  dangerSurface: '#2A1418',
  info: '#A9C7F5',
  infoSurface: '#121A2A',
  success: '#86D9A9',
  successSurface: '#10231A',
} as const;

/** Neutral scrims only, used to keep text readable over photos. Never hue-to-hue. */
export const gradients = {
  card: ['rgba(11, 13, 20, 0)', 'rgba(11, 13, 20, 0.94)'] as const,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

export const typography = {
  display: { fontSize: 30, fontWeight: '600' as const, lineHeight: 36 },
  title: { fontSize: 22, fontWeight: '600' as const, lineHeight: 28 },
  heading: { fontSize: 18, fontWeight: '500' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '500' as const, lineHeight: 18 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  /** News source names above titles. Sentence case, never tracked. */
  source: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  /** Signature: mission-clock dates and counts in mono with tabular figures. */
  meta: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16, fontFamily: mono, fontVariant: ['tabular-nums' as const] },
} as const;

export const layout = {
  /** Minimum touch target: 48 dp (Android) also satisfies 44 pt (iOS). */
  minTouchTarget: 48,
  maxContentWidth: 480,
  screenPadding: 20,
} as const;
