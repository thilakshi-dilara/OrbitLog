/**
 * OrbitLog design tokens. Every screen and component reads colours, spacing,
 * typography and radii from here so the space theme stays consistent.
 */
export const colors = {
  background: '#080D1C', // deep space navy (brand background)
  backgroundDeep: '#050814',
  surface: '#111A2E',
  surfaceRaised: '#18233B',
  border: '#26344F',
  text: '#F1F5F9',
  textMuted: '#A3B1C6', // 8:1 contrast on background
  accent: '#67E8F9', // brand cyan
  primary: '#22D3EE',
  onPrimary: '#04121A', // dark text on cyan buttons for contrast
  purple: '#A78BFA', // nebula purple accent (7:1 on background)
  purpleDeep: '#6D28D9',
  electric: '#60A5FA', // electric blue accent
  favourite: '#FBBF24', // saved-article star
  overlay: 'rgba(5, 8, 20, 0.72)',
  danger: '#FCA5A5',
  dangerSurface: '#3B1219',
  info: '#93C5FD',
  infoSurface: '#11233F',
  success: '#86EFAC',
  successSurface: '#0F2A1C',
} as const;

/** Gradient stops for `expo-linear-gradient`. Typed as tuples so they satisfy its `colors` prop. */
export const gradients = {
  brand: ['#22D3EE', '#6366F1', '#A855F7'] as const,
  screen: ['#0B1330', '#080D1C', '#050814'] as const,
  card: ['rgba(5, 8, 20, 0)', 'rgba(5, 8, 20, 0.95)'] as const,
  surface: ['#18233B', '#111A2E'] as const,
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
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 32, fontWeight: '700' as const, lineHeight: 38 },
  title: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  heading: { fontSize: 18, fontWeight: '700' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '600' as const, lineHeight: 18 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  overline: { fontSize: 11, fontWeight: '700' as const, lineHeight: 14, letterSpacing: 1.2 },
} as const;

export const layout = {
  /** Minimum touch target: 48 dp (Android) also satisfies 44 pt (iOS). */
  minTouchTarget: 48,
  maxContentWidth: 480,
  screenPadding: 20,
} as const;
