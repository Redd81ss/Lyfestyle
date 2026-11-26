import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  FINANCE_CURRENCIES,
  getTransactionCategories,
} from '@/services/finance/catalog';
import { FINANCE_DATE_PATTERN } from '@/services/finance/datetime';
import type {
  FinanceCurrencyId,
  FinanceTransactionInput,
  FinanceTransactionType,
  TransactionCategoryId,
} from '@/services/finance/types';
import type { SelectOption } from '@/types';

import {
  FINANCE_FIELD_CLASSES,
  FINANCE_TEXTAREA_CLASSES,
  FinanceField,
} from './FinanceField';

const FORM_ID = 'finance-transaction-form';

const TYPE_OPTIONS: SelectOption<FinanceTransactionType>[] = [
  { value: 'expense', label: 'Расход' },
  { value: 'income', label: 'Доход' },
];

interface TransactionFormProps {
  mode: 'create' | 'edit';
  initial: FinanceTransactionInput;
  onClose: () => void;
  onSubmit: (input: FinanceTransactionInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма разовой траты или дохода. */
export function TransactionForm({
  mode,
  initial,
  onClose,
  onSubmit,
  onDelete,
}: TransactionFormProps) {
  const [values, setValues] = useState<FinanceTransactionInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const categories = getTransactionCategories(values.type);

  const update = <K extends keyof FinanceTransactionInput>(
    key: K,
    value: FinanceTransactionInput[K],
  ): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleTypeChange = (type: FinanceTransactionType): void => {
    setValues((current) => {
      const available = getTransactionCategories(type);
      const hasCurrent = available.some((category) => category.id === current.category);

      return {
        ...current,
        type,
        category: (hasCurrent ? current.category : available[0].id) as TransactionCategoryId,
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название операции.');
      return;
    }

    if (!Number.isFinite(values.amount) || values.amount <= 0) {
      setError('Укажите сумму больше нуля.');
      return;
    }

    if (!FINANCE_DATE_PATTERN.test(values.date)) {
      setError('Укажите дату операции.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit({
        ...values,
        title,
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
      title={mode === 'create' ? 'Новая операция' : 'Редактировать операцию'}
      description="Разовый расход или доход. Аналитика по категориям строится по расходам месяца."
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
        <div className="space-y-1.5">
          <p className="text-[12px] font-medium text-ink-soft">Тип операции</p>
          <SegmentedControl
            label="Тип операции"
            value={values.type}
            options={TYPE_OPTIONS}
            onChange={handleTypeChange}
          />
        </div>

        <FinanceField label="Название" htmlFor="finance-transaction-title">
          <input
            id="finance-transaction-title"
            className={FINANCE_FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={120}
            placeholder={values.type === 'income' ? 'Например, зарплата' : 'Например, продукты'}
            autoFocus
            onChange={(event) => update('title', event.target.value)}
          />
        </FinanceField>

        <div className="grid gap-3 sm:grid-cols-2">
          <FinanceField label="Сумма" htmlFor="finance-transaction-amount">
            <input
              id="finance-transaction-amount"
              className={FINANCE_FIELD_CLASSES}
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={values.amount === 0 ? '' : values.amount}
              placeholder="0"
              onChange={(event) => update('amount', Number(event.target.value))}
            />
          </FinanceField>

          <FinanceField label="Валюта" htmlFor="finance-transaction-currency">
            <select
              id="finance-transaction-currency"
              className={FINANCE_FIELD_CLASSES}
              value={values.currency}
              onChange={(event) =>
                update('currency', event.target.value as FinanceCurrencyId)
              }
            >
              {FINANCE_CURRENCIES.map((currency) => (
                <option key={currency.id} value={currency.id}>
                  {currency.id} · {currency.label}
                </option>
              ))}
            </select>
          </FinanceField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FinanceField label="Категория" htmlFor="finance-transaction-category">
            <select
              id="finance-transaction-category"
              className={FINANCE_FIELD_CLASSES}
              value={values.category}
              onChange={(event) =>
                update('category', event.target.value as TransactionCategoryId)
              }
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </FinanceField>

          <FinanceField label="Дата" htmlFor="finance-transaction-date">
            <input
              id="finance-transaction-date"
              className={FINANCE_FIELD_CLASSES}
              type="date"
              value={values.date}
              onChange={(event) => update('date', event.target.value)}
            />
          </FinanceField>
        </div>

        <FinanceField label="Заметки" htmlFor="finance-transaction-notes">
          <textarea
            id="finance-transaction-notes"
            className={FINANCE_TEXTAREA_CLASSES}
            value={values.notes}
            rows={3}
            maxLength={400}
            placeholder="Детали операции"
            onChange={(event) => update('notes', event.target.value)}
          />
        </FinanceField>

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
