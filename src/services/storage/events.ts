export const STORAGE_CHANGED_EVENT = 'lifeos:storage-changed';

export type StorageChangeReason = 'write' | 'import' | 'reset';

export interface StorageChangedDetail {
  keys: string[];
  reason: StorageChangeReason;
}

/** Сообщает приложению о массовом изменении данных (импорт, сброс). */
export function emitStorageChanged(detail: StorageChangedDetail): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent<StorageChangedDetail>(STORAGE_CHANGED_EVENT, { detail }));
}

export function onStorageChanged(listener: (detail: StorageChangedDetail) => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handler = (event: Event): void => {
    listener((event as CustomEvent<StorageChangedDetail>).detail);
  };

  window.addEventListener(STORAGE_CHANGED_EVENT, handler);
  return () => window.removeEventListener(STORAGE_CHANGED_EVENT, handler);
}
