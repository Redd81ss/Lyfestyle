import {
  Activity,
  CalendarDays,
  Gift,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Settings,
  Wallet,
} from 'lucide-react';

import type { NavGroup, NavGroupId, NavItem } from '@/types';

export const NAV_GROUPS: NavGroup[] = [
  { id: 'overview', label: 'Обзор' },
  { id: 'planning', label: 'Планирование' },
  { id: 'life', label: 'Жизнь' },
  { id: 'system', label: 'Система' },
];

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    path: '/dashboard',
    label: 'Дашборд',
    shortLabel: 'Дашборд',
    description: 'Сводка дня: события, фокус-задачи, привычки и списания',
    icon: LayoutDashboard,
    group: 'overview',
  },
  {
    id: 'schedule',
    path: '/schedule',
    label: 'Расписание',
    shortLabel: 'План',
    description: 'Таймлайн дня и недели, повторяющиеся события',
    icon: CalendarDays,
    group: 'planning',
  },
  {
    id: 'tasks',
    path: '/tasks',
    label: 'Задачи и цели',
    shortLabel: 'Задачи',
    description: 'Рутины, задачи с дедлайнами и долгосрочные цели',
    icon: ListChecks,
    group: 'planning',
  },
  {
    id: 'finance',
    path: '/finance',
    label: 'Финансы и подписки',
    shortLabel: 'Финансы',
    description: 'Регулярные траты, подписки и разовые транзакции',
    icon: Wallet,
    group: 'life',
  },
  {
    id: 'habits',
    path: '/habits',
    label: 'Трекер привычек',
    shortLabel: 'Привычки',
    description: 'Матрица недели, heatmap месяца и стрики',
    icon: Activity,
    group: 'life',
  },
  {
    id: 'wishlist',
    path: '/wishlist',
    label: 'Вишлист',
    shortLabel: 'Вишлист',
    description: 'Желания по категориям, приоритеты и цены',
    icon: Gift,
    group: 'life',
  },
  {
    id: 'notes',
    path: '/notes',
    label: 'Заметки',
    shortLabel: 'Заметки',
    description: 'Быстрые записи с тегами, поиском и закреплением',
    icon: NotebookPen,
    group: 'life',
  },
  {
    id: 'settings',
    path: '/settings',
    label: 'Настройки',
    shortLabel: 'Настройки',
    description: 'Тема, акцент, данные и уведомления',
    icon: Settings,
    group: 'system',
  },
];

/** Разделы, которые всегда видны в нижней панели на мобильных. */
export const MOBILE_PRIMARY_PATHS: readonly string[] = [
  '/dashboard',
  '/schedule',
  '/tasks',
  '/finance',
];

export function getNavItemsByGroup(groupId: NavGroupId): NavItem[] {
  return NAV_ITEMS.filter((item) => item.group === groupId);
}

export function findNavItemByPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.path === pathname);
}
