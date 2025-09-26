import { MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const colors = {
  background: '#F4F6F8',
  primary: '#0F6CBD',
  accent: '#FF9F1C',
  text: '#1A1C1E',
  muted: '#6C757D',
  card: '#FFFFFF',
  border: '#E0E4EA',
  success: '#2ECC71',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const typography = {
  title: 24,
  subtitle: 18,
  body: 16,
  small: 14,
};

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    secondary: colors.accent,
    background: colors.background,
    surface: colors.card,
    onPrimary: '#FFFFFF',
    onSecondary: '#1A1C1E',
    onSurface: colors.text,
    surfaceVariant: '#E9EEF6',
    outline: colors.border,
    error: '#E74C3C',
  },
};

export type Theme = typeof paperTheme;
