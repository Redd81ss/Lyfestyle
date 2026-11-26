import { STORAGE_NAMESPACE, qualifyKey } from './keys';
import type { StorageAdapter } from './types';

export class StorageWriteError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'StorageWriteError';
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

function parseJson<T>(raw: string | null): T | null {
  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Проверяет, доступен ли localStorage (приватный режим, запрет cookies и т.п.). */
function isLocalStorageAvailable(): boolean {
  try {
    const probeKey = qualifyKey('__probe__');
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly driver = 'localStorage';

  async read<T>(key: string): Promise<T | null> {
    return parseJson<T>(window.localStorage.getItem(qualifyKey(key)));
  }

  async write<T>(key: string, value: T): Promise<void> {
    try {
      window.localStorage.setItem(qualifyKey(key), JSON.stringify(value));
    } catch (error) {
      throw new StorageWriteError(
        'Не удалось сохранить данные: хранилище браузера переполнено или недоступно.',
        error,
      );
    }
  }

  async remove(key: string): Promise<void> {
    window.localStorage.removeItem(qualifyKey(key));
  }

  async keys(prefix = ''): Promise<string[]> {
    const result: string[] = [];
    const { length } = window.localStorage;

    for (let index = 0; index < length; index += 1) {
      const fullKey = window.localStorage.key(index);
      if (!fullKey || !fullKey.startsWith(STORAGE_NAMESPACE)) {
        continue;
      }

      const key = fullKey.slice(STORAGE_NAMESPACE.length);
      if (key.startsWith(prefix)) {
        result.push(key);
      }
    }

    return result.sort();
  }

  async clear(prefix = ''): Promise<void> {
    const keys = await this.keys(prefix);
    keys.forEach((key) => window.localStorage.removeItem(qualifyKey(key)));
  }

  async estimateBytes(): Promise<number> {
    const keys = await this.keys();
    return keys.reduce((total, key) => {
      const raw = window.localStorage.getItem(qualifyKey(key)) ?? '';
      return total + (key.length + raw.length) * 2;
    }, 0);
  }
}

/** Запасной драйвер: работает в памяти, данные живут до перезагрузки страницы. */
export class MemoryStorageAdapter implements StorageAdapter {
  readonly driver = 'в памяти (хранилище браузера недоступно)';

  private readonly store = new Map<string, string>();

  async read<T>(key: string): Promise<T | null> {
    return parseJson<T>(this.store.get(key) ?? null);
  }

  async write<T>(key: string, value: T): Promise<void> {
    this.store.set(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.store.delete(key);
  }

  async keys(prefix = ''): Promise<string[]> {
    return [...this.store.keys()].filter((key) => key.startsWith(prefix)).sort();
  }

  async clear(prefix = ''): Promise<void> {
    const keys = await this.keys(prefix);
    keys.forEach((key) => this.store.delete(key));
  }

  async estimateBytes(): Promise<number> {
    let total = 0;
    this.store.forEach((value, key) => {
      total += (key.length + value.length) * 2;
    });
    return total;
  }
}

export function createStorageAdapter(): StorageAdapter {
  if (typeof window !== 'undefined' && isLocalStorageAvailable()) {
    return new LocalStorageAdapter();
  }

  return new MemoryStorageAdapter();
}
