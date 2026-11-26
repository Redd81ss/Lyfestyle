import { createStorageAdapter } from './localStorageAdapter';

export {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  BackupValidationError,
  createBackup,
  downloadBackup,
  getStorageStats,
  parseBackupText,
  resetAllData,
  restoreBackup,
} from './backupService';
export { emitStorageChanged, onStorageChanged, STORAGE_CHANGED_EVENT } from './events';
export type { StorageChangeReason, StorageChangedDetail } from './events';
export { qualifyKey, STORAGE_KEYS, STORAGE_NAMESPACE } from './keys';
export type { StorageKey } from './keys';
export {
  createStorageAdapter,
  LocalStorageAdapter,
  MemoryStorageAdapter,
  StorageWriteError,
} from './localStorageAdapter';
export { createEntityId, nowIso, Repository } from './repository';
export type { RepositoryEntity } from './repository';
export type { StorageAdapter } from './types';

/**
 * Единственный экземпляр адаптера на всё приложение.
 * Провайдеры и сервисы принимают адаптер аргументом, поэтому в тестах
 * можно подставить другую реализацию (например, Dexie).
 */
export const storageAdapter = createStorageAdapter();
