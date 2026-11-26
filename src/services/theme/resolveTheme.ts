import type { ResolvedTheme, ThemeMode } from '@/types';

export const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

export function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_MEDIA_QUERY).matches
  );
}

/** Разрешает режим «Системная» в конкретную тему. */
export function resolveTheme(theme: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (theme === 'system') {
    return prefersDark ? 'dark' : 'light';
  }

  return theme;
}
