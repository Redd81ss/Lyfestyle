import { NavLink } from 'react-router-dom';

import { cn } from '@/lib/cn';
import { NAV_ITEMS } from './navItems';

interface MobileMoreSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Все разделы в виде сетки — «шторка» для мобильной нижней навигации. */
export function MobileMoreSheet({ open, onClose }: MobileMoreSheetProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center lg:hidden">
      <div
        className="animate-overlay app-overlay absolute inset-0 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Все разделы"
        className="animate-sheet relative w-full rounded-t-2xl border border-line bg-elevated pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-[var(--shadow-popover)]"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="text-[13.5px] font-semibold text-ink">Все разделы</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            Закрыть
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'border-transparent bg-accent-soft text-accent'
                      : 'border-line text-ink-soft hover:bg-surface-hover hover:text-ink',
                  )
                }
              >
                <Icon size={17} aria-hidden />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>
    </div>
  );
}
