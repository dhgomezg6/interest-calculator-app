export const COLORS = {
  background: '#0a0a0c',     // Deep dark space background
  surface: '#141418',        // Main cards container background
  surfaceLight: '#1e1e24',   // Input backgrounds, selected tabs
  surfaceActive: '#26262f',  // Active/pressed elements
  border: '#24242b',         // Subdued borders
  borderLight: '#32323e',    // Interactive/highlighted borders
  
  text: '#ffffff',           // Primary text
  textSecondary: '#9ca3af',  // Subheadings and labels (gray-400)
  textMuted: '#6b7280',      // Hints, footnotes, disabled items (gray-500)
  
  // Investments Mode (Cyan/Blue)
  investment: '#38bdf8',      // sky-400
  investmentGlow: 'rgba(56, 189, 248, 0.15)',
  investmentText: '#0ea5e9',  // sky-500
  
  // Debts Mode (Rose/Pink-Coral)
  debt: '#fb7185',            // rose-400
  debtGlow: 'rgba(251, 113, 133, 0.15)',
  debtText: '#f43f5e',        // rose-500
  
  // Auxiliary
  accent: '#a855f7',          // purple-500 for mixed metrics/stats
  success: '#10b981',         // emerald-500
  danger: '#ef4444',          // red-500
  info: '#3b82f6',            // blue-500
  
  white: '#ffffff',
  transparent: 'transparent',
};

export const FONTS = {
  // Use system fonts that look beautiful on both platforms
  regular: 'System',
  medium: 'System',
  semibold: 'System',
  bold: 'System',
  mono: 'System',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BORDER_RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  round: 9999,
};

export const SHADOWS = {
  glow: {
    shadowColor: COLORS.investment,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
};
