import type { StorageAdapter } from './types';

export interface RepositoryEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/** Универсальный репозиторий коллекции — точка входа для модулей следующих этапов. */
export class Repository<T extends RepositoryEntity> {
  private readonly adapter: StorageAdapter;
  private readonly key: string;

  constructor(adapter: StorageAdapter, key: string) {
    this.adapter = adapter;
    this.key = key;
  }

  async getAll(): Promise<T[]> {
    const items = await this.adapter.read<T[]>(this.key);
    return Array.isArray(items) ? items : [];
  }

  async getById(id: string): Promise<T | null> {
    const items = await this.getAll();
    return items.find((item) => item.id === id) ?? null;
  }

  async create(item: T): Promise<T> {
    const items = await this.getAll();
    await this.adapter.write(this.key, [...items, item]);
    return item;
  }

  async update(id: string, patch: Partial<Omit<T, 'id'>>): Promise<T | null> {
    const items = await this.getAll();
    const index = items.findIndex((item) => item.id === id);
    const current = items[index];

    if (!current) {
      return null;
    }

    const updated = { ...current, ...patch, id: current.id, updatedAt: nowIso() } as T;
    const next = [...items];
    next[index] = updated;
    await this.adapter.write(this.key, next);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const items = await this.getAll();
    const next = items.filter((item) => item.id !== id);

    if (next.length === items.length) {
      return false;
    }

    await this.adapter.write(this.key, next);
    return true;
  }

  async replaceAll(items: T[]): Promise<void> {
    await this.adapter.write(this.key, items);
  }
}

export function createEntityId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
