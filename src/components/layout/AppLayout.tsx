import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-app">
      <Sidebar />

      <div className="flex min-h-screen w-full min-w-0 flex-col">
        <Topbar />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pb-12">
          <div key={pathname} className="animate-page">
            <Outlet />
          </div>
        </main>

        <MobileNav />
      </div>
    </div>
  );
}
