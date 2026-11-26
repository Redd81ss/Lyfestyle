import { createHashRouter, Navigate } from 'react-router-dom';

import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { FinancePage } from '@/modules/finance/FinancePage';
import { HabitsPage } from '@/modules/habits/HabitsPage';
import { NotesPage } from '@/modules/notes/NotesPage';
import { RouteErrorPage } from '@/modules/shared/RouteErrorPage';
import { SchedulePage } from '@/modules/schedule/SchedulePage';
import { SettingsPage } from '@/modules/settings/SettingsPage';
import { TasksPage } from '@/modules/tasks/TasksPage';
import { WishlistPage } from '@/modules/wishlist/WishlistPage';
import { NotFoundPage } from '@/modules/shared/NotFoundPage';

/**
 * HashRouter выбран осознанно: приложение можно открыть из подпапки
 * или статического хостинга без настройки rewrite-правил.
 */
export const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'schedule', element: <SchedulePage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'finance', element: <FinancePage /> },
      { path: 'habits', element: <HabitsPage /> },
      { path: 'wishlist', element: <WishlistPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
