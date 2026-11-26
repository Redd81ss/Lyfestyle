import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import { onStorageChanged, storageAdapter } from '@/services/storage';
import type {
  WishlistCategory,
  WishlistCategoryInput,
  WishlistCategoryRemoval,
  WishlistItem,
  WishlistItemInput,
  WishlistStatus,
} from '@/services/wishlist/types';
import {
  createWishlistCategory,
  createWishlistItem,
  deleteWishlistCategory,
  deleteWishlistItem,
  loadWishlistCategories,
  loadWishlistItems,
  setWishlistItemStatus,
  sortWishlistItems,
  updateWishlistCategory,
  updateWishlistItem,
} from '@/services/wishlist/wishlistService';

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface WishlistApi {
  categories: WishlistCategory[];
  items: WishlistItem[];
  isLoading: boolean;
  createCategory: (input: WishlistCategoryInput) => Promise<WishlistCategory | null>;
  updateCategory: (
    id: string,
    input: WishlistCategoryInput,
  ) => Promise<WishlistCategory | null>;
  removeCategory: (id: string) => Promise<WishlistCategoryRemoval | null>;
  createItem: (input: WishlistItemInput) => Promise<WishlistItem | null>;
  updateItem: (id: string, input: WishlistItemInput) => Promise<WishlistItem | null>;
  removeItem: (id: string) => Promise<boolean>;
  toggleItemStatus: (item: WishlistItem) => Promise<WishlistItem | null>;
}

/** Категории и желания: загрузка из хранилища, операции и тосты об ошибках. */
export function useWishlist(): WishlistApi {
  const { notify } = useToast();
  const [categories, setCategories] = useState<WishlistCategory[]>([]);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [nextCategories, nextItems] = await Promise.all([
        loadWishlistCategories(storageAdapter),
        loadWishlistItems(storageAdapter),
      ]);
      setCategories(nextCategories);
      setItems(nextItems);
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить вишлист',
        description: describeError(error, 'Попробуйте перезагрузить страницу.'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void reload();

    return onStorageChanged((detail) => {
      if (detail.reason !== 'write') {
        void reload();
      }
    });
  }, [reload]);

  const createCategory = useCallback(
    async (input: WishlistCategoryInput): Promise<WishlistCategory | null> => {
      try {
        const created = await createWishlistCategory(storageAdapter, input);
        setCategories((current) => [...current, created]);
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать категорию',
          description: describeError(error, 'Проверьте название и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateCategory = useCallback(
    async (
      id: string,
      input: WishlistCategoryInput,
    ): Promise<WishlistCategory | null> => {
      try {
        const saved = await updateWishlistCategory(storageAdapter, id, input);
        setCategories((current) =>
          current.map((category) => (category.id === id ? saved : category)),
        );
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить категорию',
          description: describeError(error, 'Проверьте название и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const removeCategory = useCallback(
    async (id: string): Promise<WishlistCategoryRemoval | null> => {
      try {
        const result = await deleteWishlistCategory(storageAdapter, id);

        if (!result) {
          return null;
        }

        const [nextCategories, nextItems] = await Promise.all([
          loadWishlistCategories(storageAdapter),
          loadWishlistItems(storageAdapter),
        ]);
        setCategories(nextCategories);
        setItems(nextItems);
        return result;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить категорию',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const createItem = useCallback(
    async (input: WishlistItemInput): Promise<WishlistItem | null> => {
      try {
        const created = await createWishlistItem(storageAdapter, input);
        setItems((current) => sortWishlistItems([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось добавить желание',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateItem = useCallback(
    async (id: string, input: WishlistItemInput): Promise<WishlistItem | null> => {
      try {
        const saved = await updateWishlistItem(storageAdapter, id, input);
        setItems((current) =>
          sortWishlistItems(current.map((item) => (item.id === id ? saved : item))),
        );
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить желание',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const removeItem = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const removed = await deleteWishlistItem(storageAdapter, id);

        if (removed) {
          setItems((current) => current.filter((item) => item.id !== id));
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить желание',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  const toggleItemStatus = useCallback(
    async (item: WishlistItem): Promise<WishlistItem | null> => {
      const nextStatus: WishlistStatus = item.status === 'wanted' ? 'purchased' : 'wanted';

      try {
        const saved = await setWishlistItemStatus(storageAdapter, item.id, nextStatus);
        setItems((current) =>
          sortWishlistItems(current.map((entry) => (entry.id === item.id ? saved : entry))),
        );
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось изменить статус',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  return {
    categories,
    items,
    isLoading,
    createCategory,
    updateCategory,
    removeCategory,
    createItem,
    updateItem,
    removeItem,
    toggleItemStatus,
  };
}

