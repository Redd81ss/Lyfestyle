import { useMemo, useState } from 'react';
import { FolderPlus, Gift, Plus, Search, Trash2, X } from 'lucide-react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import {
  WISHLIST_STATUS_OPTIONS,
  formatWishlistItemCount,
  getWishlistCategoryColor,
} from '@/services/wishlist/catalog';
import type {
  WishlistCategoryRemoval,
  WishlistItem,
  WishlistItemInput,
  WishlistStatus,
} from '@/services/wishlist/types';
import {
  getWishlistTotals,
  toWishlistItemInput,
} from '@/services/wishlist/wishlistService';
import type { SelectOption } from '@/types';

import { WishlistCategoryManager } from './components/WishlistCategoryManager';
import { WISHLIST_FIELD_CLASSES } from './components/WishlistField';
import { WishlistItemCard } from './components/WishlistItemCard';
import { WishlistItemForm } from './components/WishlistItemForm';
import { WishlistSummary } from './components/WishlistSummary';
import { useWishlist } from './hooks/useWishlist';
import {
  countWishlistItemsByCategory,
  countWishlistItemsByStatus,
  createWishlistDraft,
  filterWishlistItems,
} from './utils';

type StatusFilter = WishlistStatus | 'all';
type CategoryFilter = string | 'all';

const STATUS_FILTER_OPTIONS: SelectOption<StatusFilter>[] = [
  { value: 'all', label: 'Все' },
  ...WISHLIST_STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
  })),
];

type ItemEditorState =
  | { mode: 'create'; initial: WishlistItemInput }
  | { mode: 'edit'; item: WishlistItem; initial: WishlistItemInput };

export function WishlistPage() {
  const wishlist = useWishlist();
  const { notify } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<ItemEditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WishlistItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [isManagerOpen, setIsManagerOpen] = useState(false);

  const categoryCounts = useMemo(
    () => countWishlistItemsByCategory(wishlist.items),
    [wishlist.items],
  );
  const categoryItems = useMemo(
    () =>
      categoryFilter === 'all'
        ? wishlist.items
        : wishlist.items.filter((item) => item.categoryId === categoryFilter),
    [wishlist.items, categoryFilter],
  );
  const statusCounts = useMemo(() => countWishlistItemsByStatus(categoryItems), [categoryItems]);
  const totals = useMemo(() => getWishlistTotals(categoryItems), [categoryItems]);
  const activeCategory = wishlist.categories.find((category) => category.id === categoryFilter);
  const categoryName = activeCategory?.name ?? 'Все категории';

  const visibleItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = filterWishlistItems(wishlist.items, categoryFilter, statusFilter);

    if (!normalizedQuery) {
      return filtered;
    }

    return filtered.filter((item) =>
      `${item.title}\n${item.notes}\n${item.shopUrl}`.toLowerCase().includes(normalizedQuery),
    );
  }, [wishlist.items, categoryFilter, statusFilter, query]);


  const openCreate = (): void => {
    const draft = createWishlistDraft(wishlist.categories);

    setEditor({
      mode: 'create',
      initial:
        categoryFilter === 'all' ? draft : { ...draft, categoryId: categoryFilter },
    });
  };

  const openEdit = (item: WishlistItem): void => {
    setEditor({ mode: 'edit', item, initial: toWishlistItemInput(item) });
  };

  const handleSubmit = async (input: WishlistItemInput): Promise<void> => {
    if (!editor) {
      return;
    }

    if (editor.mode === 'edit') {
      const saved = await wishlist.updateItem(editor.item.id, input);

      if (!saved) {
        return;
      }

      setEditor(null);
      setCategoryFilter(saved.categoryId);
      setStatusFilter('all');
      notify({
        variant: 'success',
        title: 'Желание обновлено',
        description: saved.title,
      });
      return;
    }

    const created = await wishlist.createItem(input);

    if (!created) {
      return;
    }

    setEditor(null);
    setCategoryFilter(created.categoryId);
    setStatusFilter('all');
    notify({
      variant: 'success',
      title: 'Желание добавлено',
      description: created.title,
    });
  };

  const handleToggleStatus = async (item: WishlistItem): Promise<void> => {
    setProcessingId(item.id);
    const saved = await wishlist.toggleItemStatus(item);
    setProcessingId(null);

    if (!saved) {
      return;
    }

    notify({
      variant: 'success',
      title: saved.status === 'purchased' ? 'Покупка отмечена' : 'Возвращено в желания',
      description: saved.title,
    });
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    const removed = await wishlist.removeItem(pendingDelete.id);
    setIsDeleting(false);

    if (!removed) {
      return;
    }

    notify({
      variant: 'success',
      title: 'Желание удалено',
      description: pendingDelete.title,
    });
    setPendingDelete(null);
  };

  const handleDeleteCategory = async (
    id: string,
  ): Promise<WishlistCategoryRemoval | null> => {
    const result = await wishlist.removeCategory(id);

    if (!result) {
      return null;
    }

    if (categoryFilter === id) {
      setCategoryFilter('all');
    }

    notify({
      variant: 'success',
      title: 'Категория удалена',
      description:
        result.movedCount > 0
          ? `${result.categoryName} → ${result.fallbackCategoryName} · ${formatWishlistItemCount(result.movedCount)}`
          : `«${result.categoryName}» была пуста.`,
    });

    return result;
  };

  const resetFilters = (): void => {
    setCategoryFilter('all');
    setStatusFilter('all');
    setQuery('');
  };

  const wantedCount = wishlist.items.filter((item) => item.status === 'wanted').length;


  return (
    <>
      <PageHeader
        title="Вишлист"
        description="Список желаний по категориям: фото, цена, ссылка на магазин, уровень желания и статус покупки."
        badge={
          <StatusBadge tone="accent">{formatWishlistItemCount(wantedCount)}</StatusBadge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={FolderPlus}
              onClick={() => setIsManagerOpen(true)}
            >
              Категории
            </Button>
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              Новое желание
            </Button>
          </>
        }
      />

      <WishlistSummary categoryName={categoryName} totals={totals} counts={statusCounts} />

      <Card className="mt-3 overflow-hidden">
        <div className="app-section-head flex flex-wrap items-start justify-between gap-2 border-b border-line">
          <div className="min-w-0">
            <h2 className="text-[14px] font-semibold text-ink">Категории</h2>
            <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
              Выберите категорию, чтобы увидеть её желания и общую стоимость.
            </p>
          </div>

          <StatusBadge tone="neutral">
            {wishlist.categories.length}{' '}
            {pluralize(
              wishlist.categories.length,
              'категория',
              'категории',
              'категорий',
            )}
          </StatusBadge>
        </div>

        <div className="app-section-pad py-2.5">
          <div
            role="group"
            aria-label="Фильтр по категориям"
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              aria-pressed={categoryFilter === 'all'}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
                categoryFilter === 'all'
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line text-ink-soft hover:bg-surface-hover',
              )}
            >
              Все
              <span className="text-[10.5px] opacity-70">{wishlist.items.length}</span>
            </button>

            {wishlist.categories.map((category) => {
              const isActive = categoryFilter === category.id;
              const color = getWishlistCategoryColor(category.color).value;

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setCategoryFilter(category.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
                    isActive
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line text-ink-soft hover:bg-surface-hover',
                  )}
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: color }}
                    aria-hidden
                  />
                  {category.name}
                  <span className="text-[10.5px] opacity-70">
                    {categoryCounts[category.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="app-section-pad flex flex-col gap-2 border-t border-line py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedControl
            label="Фильтр по статусу"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={setStatusFilter}
            className="sm:w-auto"
          />

          <div className="relative sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted"
              aria-hidden
            />
            <input
              type="text"
              value={query}
              placeholder="Поиск по желаниям"
              aria-label="Поиск по желаниям"
              className={cn(WISHLIST_FIELD_CLASSES, 'pl-8 pr-8')}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистить поиск"
                className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <X size={13} aria-hidden />
              </button>
            ) : null}
          </div>
        </div>
      </Card>


      {wishlist.isLoading ? (
        <Card className="mt-3">
          <p className="py-10 text-center text-[13px] text-ink-muted">Загружаем вишлист…</p>
        </Card>
      ) : wishlist.items.length === 0 ? (
        <Card className="mt-3">
          <div className="py-8">
            <EmptyState
              icon={Gift}
              title="Желаний пока нет"
              description="Добавьте первое желание: фото, цену и ссылку на магазин, чтобы не потерять находку."
              action={
                <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
                  Добавить желание
                </Button>
              }
            />
          </div>
        </Card>
      ) : visibleItems.length === 0 ? (
        <Card className="mt-3">
          <div className="py-8">
            <EmptyState
              icon={Search}
              title="Ничего не найдено"
              description="Попробуйте изменить категорию, статус или поисковый запрос."
              action={
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Сбросить фильтры
                </Button>
              }
            />
          </div>
        </Card>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((item) => (
            <WishlistItemCard
              key={item.id}
              item={item}
              categories={wishlist.categories}
              isProcessing={processingId === item.id}
              onEdit={openEdit}
              onDelete={setPendingDelete}
              onToggleStatus={(entry) => void handleToggleStatus(entry)}
            />
          ))}
        </div>
      )}

      {editor ? (
        <WishlistItemForm
          mode={editor.mode}
          categories={wishlist.categories}
          initial={editor.initial}
          onClose={() => setEditor(null)}
          onSubmit={handleSubmit}
          onDelete={
            editor.mode === 'edit'
              ? () => {
                  setPendingDelete(editor.item);
                  setEditor(null);
                }
              : undefined
          }
        />
      ) : null}

      {isManagerOpen ? (
        <WishlistCategoryManager
          categories={wishlist.categories}
          counts={categoryCounts}
          onClose={() => setIsManagerOpen(false)}
          onCreate={wishlist.createCategory}
          onUpdate={wishlist.updateCategory}
          onDelete={handleDeleteCategory}
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Удалить желание?"
        description="Действие нельзя отменить."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
            >
              {isDeleting ? 'Удаляем…' : 'Удалить'}
            </Button>
          </>
        }
      >
        {pendingDelete ? (
          <div className="space-y-2 text-[12.5px] leading-snug text-ink-soft">
            <p className="text-[13px] font-medium text-ink">{pendingDelete.title}</p>
            <p className="text-warning">
              Фото и ссылка на магазин тоже будут удалены из локального хранилища.
            </p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

