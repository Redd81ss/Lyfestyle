/** Префикс всех ключей приложения в localStorage. */
export const STORAGE_NAMESPACE = 'lifeos:';

/**
 * Реестр коллекций. Ключ, добавленный здесь, автоматически попадает
 * в экспорт/импорт JSON-бэкапа (он собирает все ключи с префиксом namespace).
 */
export const STORAGE_KEYS = {
  settings: 'settings',
  scheduleEvents: 'schedule.events',
  tasks: 'tasks.items',
  taskGoals: 'tasks.goals',
  financeSubscriptions: 'finance.subscriptions',
  financeTransactions: 'finance.transactions',
  habits: 'habits.items',
  habitEntries: 'habits.entries',
  wishlist: 'wishlist.items',
  wishlistCategories: 'wishlist.categories',
  notes: 'notes.items',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export function qualifyKey(key: string): string {
  return `${STORAGE_NAMESPACE}${key}`;
}
