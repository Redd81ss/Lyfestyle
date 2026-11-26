import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import {
  WISHLIST_CATEGORY_COLORS,
  getWishlistCategoryColor,
} from '@/services/wishlist/catalog';
import type {
  WishlistCategory,
  WishlistCategoryColorId,
  WishlistCategoryInput,
  WishlistCategoryRemoval,
} from '@/services/wishlist/types';

import { WISHLIST_FIELD_CLASSES } from './WishlistField';

interface WishlistColorPickerProps {
  value: WishlistCategoryColorId;
  onChange: (color: WishlistCategoryColorId) => void;
  label: string;
}

function WishlistColorPicker({ value, onChange, label }: WishlistColorPickerProps) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {WISHLIST_CATEGORY_COLORS.map((preset) => {
        const isActive = preset.id === value;

        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={preset.label}
            title={preset.label}
            onClick={() => onChange(preset.id)}
            className={cn(
              'grid size-6 place-items-center rounded-full border-2 transition-transform hover:scale-110',
              isActive ? 'border-ink' : 'border-transparent',
            )}
          >
            <span
              className="size-4 rounded-full"
              style={{ backgroundColor: preset.value }}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}

interface WishlistCategoryManagerProps {
  categories: WishlistCategory[];
  counts: Record<string, number>;
  onClose: () => void;
  onCreate: (input: WishlistCategoryInput) => Promise<WishlistCategory | null>;
  onUpdate: (id: string, input: WishlistCategoryInput) => Promise<WishlistCategory | null>;
  onDelete: (id: string) => Promise<WishlistCategoryRemoval | null>;
}

/** Управление категориями: создание, переименование, цвет и удаление. */
export function WishlistCategoryManager({
  categories,
  counts,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: WishlistCategoryManagerProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<WishlistCategoryColorId>('blue');
  const [editing, setEditing] = useState<{
    id: string;
    name: string;
    color: WishlistCategoryColorId;
  } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (): Promise<void> => {
    const name = newName.trim();

    if (!name) {
      setError('Введите название новой категории.');
      return;
    }

    setIsSubmitting(true);
    const created = await onCreate({ name, color: newColor });
    setIsSubmitting(false);

    if (!created) {
      setError('Не удалось создать категорию. Возможно, такое название уже есть.');
      return;
    }

    setNewName('');
    setNewColor('blue');
    setError(null);
  };

  const handleUpdate = async (): Promise<void> => {
    if (!editing) {
      return;
    }

    const name = editing.name.trim();

    if (!name) {
      setError('Название категории не может быть пустым.');
      return;
    }

    setIsSubmitting(true);
    const saved = await onUpdate(editing.id, { name, color: editing.color });
    setIsSubmitting(false);

    if (!saved) {
      setError('Не удалось сохранить категорию. Возможно, такое название уже есть.');
      return;
    }

    setEditing(null);
    setError(null);
  };

  const handleDelete = async (id: string): Promise<void> => {
    const result = await onDelete(id);

    if (result) {
      setConfirmId(null);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Категории вишлиста"
      description="Создавайте свои категории и назначайте цвет. При удалении желания переносятся в резервную категорию."
      className="sm:max-w-lg"
    >
      <div className="space-y-4">
        <section className="rounded-lg border border-line bg-subtle p-3">
          <p className="text-[12px] font-medium text-ink">Новая категория</p>

          <div className="mt-2 flex gap-2">
            <input
              className={cn(WISHLIST_FIELD_CLASSES, 'min-w-0')}
              type="text"
              value={newName}
              maxLength={40}
              placeholder="Например, Музыка"
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void handleCreate();
                }
              }}
            />

            <Button
              variant="primary"
              icon={Plus}
              disabled={isSubmitting}
              onClick={() => void handleCreate()}
            >
              Добавить
            </Button>
          </div>

          <div className="mt-2.5">
            <p className="mb-1.5 text-[11px] text-ink-muted">Цвет</p>
            <WishlistColorPicker
              value={newColor}
              onChange={setNewColor}
              label="Цвет новой категории"
            />
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-md bg-danger-soft px-3 py-2 text-[12px] leading-snug text-danger"
          >
            {error}
          </p>
        ) : null}

        <section>
          <p className="text-[12px] font-medium text-ink">
            Все категории
            <span className="ml-1.5 font-normal text-ink-muted">({categories.length})</span>
          </p>

          <ul className="mt-2 space-y-2">
            {categories.map((category) => {
              const isEditing = editing?.id === category.id;
              const isConfirming = confirmId === category.id;
              const count = counts[category.id] ?? 0;
              const fallbackCategory =
                categories.find((entry) => entry.id === 'other' && entry.id !== category.id) ??
                categories.find((entry) => entry.id !== category.id);

              return (
                <li
                  key={category.id}
                  className="rounded-md border border-line bg-surface px-3 py-2"
                >
                  {isEditing && editing ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          className={cn(WISHLIST_FIELD_CLASSES, 'min-w-0')}
                          type="text"
                          value={editing.name}
                          maxLength={40}
                          autoFocus
                          onChange={(event) =>
                            setEditing({ ...editing, name: event.target.value })
                          }
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              void handleUpdate();
                            }
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => void handleUpdate()}
                          disabled={isSubmitting}
                          aria-label="Сохранить категорию"
                          className="grid size-8 shrink-0 place-items-center rounded-md text-success transition-colors hover:bg-success-soft disabled:opacity-50"
                        >
                          <Check size={15} aria-hidden />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditing(null);
                            setError(null);
                          }}
                          aria-label="Отменить редактирование"
                          className="grid size-8 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                        >
                          <X size={15} aria-hidden />
                        </button>
                      </div>

                      <WishlistColorPicker
                        value={editing.color}
                        onChange={(color) => setEditing({ ...editing, color })}
                        label={`Цвет категории «${editing.name}»`}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: getWishlistCategoryColor(category.color).value,
                        }}
                        aria-hidden
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-ink">
                          {category.name}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {count > 0 ? `${count} в списке` : 'Пока пусто'}
                        </p>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={isSubmitting}
                            onClick={() => void handleDelete(category.id)}
                          >
                            Удалить
                          </Button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            aria-label="Отменить удаление"
                            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                          >
                            <X size={15} aria-hidden />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing({
                                id: category.id,
                                name: category.name,
                                color: category.color,
                              });
                              setError(null);
                            }}
                            aria-label={`Изменить категорию «${category.name}»`}
                            title="Переименовать"
                            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                          >
                            <Pencil size={14} aria-hidden />
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmId(category.id)}
                            disabled={categories.length <= 1}
                            aria-label={`Удалить категорию «${category.name}»`}
                            title={
                              categories.length <= 1
                                ? 'Должна остаться хотя бы одна категория'
                                : 'Удалить'
                            }
                            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 size={14} aria-hidden />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isConfirming ? (
                    <p className="mt-1.5 text-[11px] leading-snug text-warning">
                      {count > 0
                        ? `Желания из «${category.name}» перейдут в «${fallbackCategory?.name ?? 'другую категорию'}».`
                        : 'Категория пуста — удаление безопасно.'}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        <p className="text-[11px] leading-snug text-ink-muted">
          Категории хранятся локально вместе с желаниями и попадают в JSON-бэкап.
        </p>
      </div>
    </Modal>
  );
}

