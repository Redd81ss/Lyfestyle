import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';

import { useSettings } from '@/hooks/useSettings';
import { formatTodayLong } from '@/lib/date';
import { findNavItemByPath } from './navItems';

export function Topbar() {
  const { pathname } = useLocation();
  const { resolvedTheme, updateAppearance } = useSettings();
  const currentItem = findNavItemByPath(pathname);
  const isDark = resolvedTheme === 'dark';
  const nextThemeLabel = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-app/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
          <Link
            to="/dashboard"
            className="hidden shrink-0 text-ink-muted transition-colors hover:text-ink sm:block"
          >
            Life OS
          </Link>
          <span className="hidden text-ink-muted sm:block" aria-hidden>
            /
          </span>
          <span className="truncate font-medium text-ink">
            {currentItem?.label ?? 'Страница не найдена'}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <time className="hidden text-[12px] text-ink-muted sm:block">{formatTodayLong()}</time>

          <button
            type="button"
            onClick={() => updateAppearance({ theme: isDark ? 'light' : 'dark' })}
            aria-label={nextThemeLabel}
            title={nextThemeLabel}
            className="grid size-8 place-items-center rounded-md border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {isDark ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />}
          </button>
        </div>
      </div>
    </header>
  );
}
