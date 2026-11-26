import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { FINANCE_CURRENCIES } from '@/services/finance/catalog';
import type { FinanceCurrencyId } from '@/services/finance/types';
import {
  WISHLIST_STATUS_OPTIONS,
  isSupportedImageSource,
  isSupportedShopUrl,
} from '@/services/wishlist/catalog';
import type {
  WishlistCategory,
  WishlistItemInput,
  WishlistStatus,
} from '@/services/wishlist/types';
import type { SelectOption } from '@/types';

import { WishlistDesirePicker } from './WishlistDesirePicker';
import {
  WISHLIST_FIELD_CLASSES,
  WISHLIST_TEXTAREA_CLASSES,
  WishlistField,
} from './WishlistField';
import { WishlistImageField } from './WishlistImageField';

const FORM_ID = 'wishlist-item-form';

const STATUS_OPTIONS: SelectOption<WishlistStatus>[] = WISHLIST_STATUS_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}));

interface WishlistItemFormProps {
  mode: 'create' | 'edit';
  categories: WishlistCategory[];
  initial: WishlistItemInput;
  onClose: () => void;
  onSubmit: (input: WishlistItemInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма создания и редактирования желания. */
export function WishlistItemForm({
  mode,
  categories,
  initial,
  onClose,
  onSubmit,
  onDelete,
}: WishlistItemFormProps) {
  const [values, setValues] = useState<WishlistItemInput>(initial);
  const [priceInput, setPriceInput] = useState(
    initial.price === null ? '' : String(initial.price),
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof WishlistItemInput>(
    key: K,
    value: WishlistItemInput[K],
  ): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handlePriceChange = (raw: string): void => {
    setPriceInput(raw);
    const normalized = raw.replace(',', '.').trim();
    const parsed = normalized === '' ? null : Number(normalized);
    update('price', parsed !== null && Number.isFinite(parsed) ? parsed : null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название желания.');
      return;
    }

    if (
      priceInput.trim() !== '' &&
      (values.price === null || !Number.isFinite(values.price) || values.price < 0)
    ) {
      setError('Укажите корректную цену или оставьте поле пустым.');
      return;
    }

    if (!isSupportedImageSource(values.imageUrl)) {
      setError('Ссылка на фото должна начинаться с http:// или https://.');
      return;
    }

    if (!isSupportedShopUrl(values.shopUrl)) {
      setError('Ссылка на магазин должна начинаться с http:// или https://.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit({
        ...values,
        title,
        imageUrl: values.imageUrl.trim(),
        shopUrl: values.shopUrl.trim(),
        notes: values.notes.trim(),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Новое желание' : 'Редактировать желание'}
      description="Фото, примерная цена и ссылка на магазин помогут вернуться к покупке позже."
      footer={
        <>
          {onDelete ? (
            <Button variant="danger" size="sm" icon={Trash2} onClick={onDelete}>
              Удалить
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} disabled={isSaving}>
            {isSaving ? 'Сохраняем…' : mode === 'create' ? 'Добавить' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        <WishlistField label="Название" htmlFor="wishlist-item-title">
          <input
            id="wishlist-item-title"
            className={WISHLIST_FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={120}
            placeholder="Например, беспроводные наушники"
            autoFocus
            onChange={(event) => update('title', event.target.value)}
          />
        </WishlistField>

        <div className="grid gap-3 sm:grid-cols-2">
          <WishlistField label="Категория" htmlFor="wishlist-item-category">
            <select
              id="wishlist-item-category"
              className={WISHLIST_FIELD_CLASSES}
              value={values.categoryId}
              onChange={(event) => update('categoryId', event.target.value)}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </WishlistField>

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-ink-soft">Статус</p>
            <SegmentedControl
              label="Статус желания"
              value={values.status}
              options={STATUS_OPTIONS}
              onChange={(status) => update('status', status)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <WishlistField
            label="Примерная цена"
            htmlFor="wishlist-item-price"
            hint="Можно оставить пустым, если цена ещё не известна."
          >
            <input
              id="wishlist-item-price"
              className={WISHLIST_FIELD_CLASSES}
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={priceInput}
              placeholder="0"
              onChange={(event) => handlePriceChange(event.target.value)}
            />
          </WishlistField>

          <WishlistField label="Валюта" htmlFor="wishlist-item-currency">
            <select
              id="wishlist-item-currency"
              className={WISHLIST_FIELD_CLASSES}
              value={values.currency}
              onChange={(event) =>
                update('currency', event.target.value as FinanceCurrencyId)
              }
            >
              {FINANCE_CURRENCIES.map((currency) => (
                <option key={currency.id} value={currency.id}>
                  {currency.id}
                </option>
              ))}
            </select>
          </WishlistField>
        </div>
        <WishlistDesirePicker
          value={values.desireLevel}
          onChange={(level) => update('desireLevel', level)}
        />

        <WishlistImageField
          value={values.imageUrl}
          onChange={(imageUrl) => update('imageUrl', imageUrl)}
        />

        <WishlistField
          label="Ссылка на магазин"
          htmlFor="wishlist-item-shop"
          hint="Откроется в новой вкладке из карточки желания."
        >
          <input
            id="wishlist-item-shop"
            className={WISHLIST_FIELD_CLASSES}
            type="url"
            value={values.shopUrl}
            maxLength={2000}
            placeholder="https://…"
            onChange={(event) => update('shopUrl', event.target.value)}
          />
        </WishlistField>

        <WishlistField label="Заметки" htmlFor="wishlist-item-notes">
          <textarea
            id="wishlist-item-notes"
            className={WISHLIST_TEXTAREA_CLASSES}
            value={values.notes}
            rows={3}
            maxLength={500}
            placeholder="Размер, цвет, где видели, почему хочется"
            onChange={(event) => update('notes', event.target.value)}
          />
        </WishlistField>

        {error ? (
          <p
            role="alert"
            className="rounded-md bg-danger-soft px-3 py-2 text-[12px] leading-snug text-danger"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
