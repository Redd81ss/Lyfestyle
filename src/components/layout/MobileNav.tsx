import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';

import { cn } from '@/lib/cn';
import { MobileMoreSheet } from './MobileMoreSheet';
import { MOBILE_PRIMARY_PATHS, NAV_ITEMS } from './navItems';

const PRIMARY_ITEMS = NAV_ITEMS.filter((item) => MOBILE_PRIMARY_PATHS.includes(item.path));

/** Нижняя панель навигации для экранов < 1024px. */
export function MobileNav() {
  const { pathname } = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const isMoreActive = !PRIMARY_ITEMS.some((item) => item.path === pathname);

  return (
    <>
      <nav
        aria-label="Мобильная навигация"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-stretch">
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.id}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center gap-1 px-1 pt-2 pb-1.5 text-[10px] font-medium transition-colors',
                    isActive ? 'text-accent' : 'text-ink-muted hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'grid h-6 w-10 place-items-center rounded-md transition-colors',
                        isActive && 'bg-accent-soft',
                      )}
                    >
                      <Icon size={18} strokeWidth={isActive ? 2.2 : 1.9} aria-hidden />
                    </span>
                    <span className="max-w-full truncate">{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={isMoreOpen}
            className={cn(
              'flex flex-1 flex-col items-center gap-1 px-1 pt-2 pb-1.5 text-[10px] font-medium transition-colors',
              isMoreActive ? 'text-accent' : 'text-ink-muted hover:text-ink',
            )}
          >
            <span
              className={cn(
                'grid h-6 w-10 place-items-center rounded-md transition-colors',
                isMoreActive && 'bg-accent-soft',
              )}
            >
              <Menu size={18} strokeWidth={1.9} aria-hidden />
            </span>
            <span>Ещё</span>
          </button>
        </div>
      </nav>

      <MobileMoreSheet open={isMoreOpen} onClose={() => setIsMoreOpen(false)} />
    </>
  );
}
