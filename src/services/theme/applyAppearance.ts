import type { AppearanceSettings, ResolvedTheme } from '@/types';

const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#f5f6f8',
  dark: '#0a0b0e',
};

/**
 * Применяет оформление через data-атрибуты и CSS-переменные.
 * Никакие цвета не задаются в компонентах напрямую.
 */
export function applyAppearance(
  appearance: Pick<AppearanceSettings, 'accent' | 'density' | 'radius'>,
  theme: ResolvedTheme,
): void {
  const root = document.documentElement;

  root.dataset.theme = theme;
  root.dataset.accent = appearance.accent;
  root.dataset.density = appearance.density;
  root.dataset.radius = appearance.radius;
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', THEME_COLORS[theme]);
  }
}
