import { Link, NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Sparkles } from 'lucide-react';

import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/cn';
import { NAV_GROUPS, getNavItemsByGroup } from './navItems';

export function Sidebar() {
  const { settings, toggleSidebar, storageDriver } = useSettings();
  const isCollapsed = settings.sidebarCollapsed;

  return (
    <aside
      className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 ease-out lg:flex"
      style={{ width: isCollapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)' }}
    >
      <div
        className={cn(
          'flex items-center gap-2.5',
          isCollapsed ? 'justify-center px-2 py-3' : 'px-3 pt-3.5 pb-2',
        )}
      >
        <Link
          to="/dashboard"
          aria-label="Personal Life OS — на дашборд"
          className="flex min-w-0 items-center gap-2.5"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-contrast shadow-sm">
            <Sparkles size={17} aria-hidden />
          </span>

          {isCollapsed ? null : (
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] leading-tight font-semibold text-ink">
                Personal Life OS
              </span>
              <span className="block truncate text-[11px] leading-tight text-ink-muted">
                Локальный органайзер
              </span>
            </span>
          )}
        </Link>

        {isCollapsed ? null : (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Свернуть меню"
            title="Свернуть меню"
            className="ml-auto grid size-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <PanelLeftClose size={16} aria-hidden />
          </button>
        )}
      </div>

      {isCollapsed ? (
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Развернуть меню"
          title="Развернуть меню"
          className="mx-auto mb-1 grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
        >
          <PanelLeftOpen size={16} aria-hidden />
        </button>
      ) : null}

      <nav
        aria-label="Основная навигация"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2 py-2"
      >
        {NAV_GROUPS.map((group, groupIndex) => {
          const items = getNavItemsByGroup(group.id);

          if (items.length === 0) {
            return null;
          }

          return (
            <div key={group.id} className="flex flex-col gap-0.5">
              {isCollapsed ? (
                groupIndex > 0 ? (
                  <span className="mx-auto my-1.5 h-px w-6 bg-line" aria-hidden />
                ) : null
              ) : (
                <p className="px-2 pb-1 text-[10.5px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                  {group.label}
                </p>
              )}

              {items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    title={isCollapsed ? item.label : undefined}
                    aria-label={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'app-nav-h relative flex items-center gap-2.5 rounded-md px-2 text-[13px] font-medium transition-colors',
                        isCollapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-accent-soft text-accent'
                          : 'text-ink-soft hover:bg-surface-hover hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span
                            aria-hidden
                            className="absolute top-1/2 left-0 h-4 w-[2.5px] -translate-y-1/2 rounded-full"
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                          />
                        ) : null}

                        <Icon size={16} strokeWidth={isActive ? 2.2 : 1.9} aria-hidden />

                        {isCollapsed ? null : <span className="truncate">{item.label}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className={cn('mt-auto border-t border-line', isCollapsed ? 'px-2 py-3' : 'px-3 py-3')}>
        {isCollapsed ? (
          <span
            aria-hidden
            title={`Хранилище: ${storageDriver}`}
            className="mx-auto block size-1.5 rounded-full bg-accent"
          />
        ) : (
          <p className="text-[11px] leading-snug text-ink-muted">
            Данные хранятся локально ·{' '}
            <span className="text-ink-soft">{storageDriver}</span>
          </p>
        )}
      </div>
    </aside>
  );
}
