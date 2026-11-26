import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  BILLING_PERIODS,
  EXPENSE_CATEGORY_OPTIONS,
  FINANCE_CURRENCIES,
  PAYMENT_REMINDER_OPTIONS,
} from '@/services/finance/catalog';
import { FINANCE_DATE_PATTERN } from '@/services/finance/datetime';
import type {
  ExpenseCategoryId,
  FinanceCurrencyId,
  PaymentReminderDays,
  RecurringPaymentInput,
} from '@/services/finance/types';
import type { SelectOption } from '@/types';

import {
  FINANCE_FIELD_CLASSES,
  FINANCE_TEXTAREA_CLASSES,
  FinanceField,
} from './FinanceField';

const FORM_ID = 'finance-payment-form';

const PERIOD_OPTIONS: SelectOption<RecurringPaymentInput['period']>[] = BILLING_PERIODS.map(
  (period) => ({ value: period.id, label: period.label }),
);

interface RecurringPaymentFormProps {
  mode: 'create' | 'edit';
  initial: RecurringPaymentInput;
  onClose: () => void;
  onSubmit: (input: RecurringPaymentInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма создания и редактирования регулярного платежа. */
export function RecurringPaymentForm({
  mode,
  initial,
  onClose,
  onSubmit,
  onDelete,
}: RecurringPaymentFormProps) {
  const [values, setValues] = useState<RecurringPaymentInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof RecurringPaymentInput>(
    key: K,
    value: RecurringPaymentInput[K],
  ): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название платежа.');
      return;
    }

    if (!Number.isFinite(values.amount) || values.amount <= 0) {
      setError('Укажите сумму больше нуля.');
      return;
    }

    if (!FINANCE_DATE_PATTERN.test(values.nextPaymentDate)) {
      setError('Укажите дату следующего списания.');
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

  const reminderValue =
    values.reminderDaysBefore === null ? 'none' : String(values.reminderDaysBefore);

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Новый регулярный платёж' : 'Редактировать платёж'}
      description="Подписка, аренда, коммуналка или кредит. Дату можно сдвигать кнопкой «Оплачено»."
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
            {isSaving ? 'Сохраняем…' : mode === 'create' ? 'Создать' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        <FinanceField label="Название" htmlFor="finance-payment-title">
          <input
            id="finance-payment-title"
            className={FINANCE_FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={120}
            placeholder="Например, аренда квартиры"
            autoFocus
            onChange={(event) => update('title', event.target.value)}
          />
        </FinanceField>

        <div className="grid gap-3 sm:grid-cols-2">
          <FinanceField label="Сумма" htmlFor="finance-payment-amount">
            <input
              id="finance-payment-amount"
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

          <FinanceField label="Валюта" htmlFor="finance-payment-currency">
            <select
              id="finance-payment-currency"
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

        <FinanceField label="Категория" htmlFor="finance-payment-category">
          <select
            id="finance-payment-category"
            className={FINANCE_FIELD_CLASSES}
            value={values.category}
            onChange={(event) =>
              update('category', event.target.value as ExpenseCategoryId)
            }
          >
            {EXPENSE_CATEGORY_OPTIONS.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </FinanceField>

        <div className="space-y-1.5">
          <p className="text-[12px] font-medium text-ink-soft">Периодичность</p>
          <SegmentedControl
            label="Периодичность платежа"
            value={values.period}
            options={PERIOD_OPTIONS}
            onChange={(period) => update('period', period)}
          />
        </div>

        <FinanceField
          label="Дата следующего списания"
          htmlFor="finance-payment-date"
          hint="Кнопка «Оплачено в этом периоде» перенесёт дату на следующий период."
        >
          <input
            id="finance-payment-date"
            className={FINANCE_FIELD_CLASSES}
            type="date"
            value={values.nextPaymentDate}
            onChange={(event) => update('nextPaymentDate', event.target.value)}
          />
        </FinanceField>

        <FinanceField
          label="Уведомление перед списанием"
          htmlFor="finance-payment-reminder"
          hint="Напоминание сработает, пока вкладка приложения открыта."
        >
          <select
            id="finance-payment-reminder"
            className={FINANCE_FIELD_CLASSES}
            value={reminderValue}
            onChange={(event) => {
              const next = event.target.value;
              update(
                'reminderDaysBefore',
                next === 'none' ? null : (Number(next) as PaymentReminderDays),
              );
            }}
          >
            {PAYMENT_REMINDER_OPTIONS.map((option) => (
              <option
                key={option.value === null ? 'none' : String(option.value)}
                value={option.value === null ? 'none' : String(option.value)}
              >
                {option.label}
              </option>
            ))}
          </select>
        </FinanceField>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-subtle px-3 py-2.5">
          <input
            type="checkbox"
            checked={values.reminderInSchedule}
            className="mt-0.5 size-4 shrink-0 accent-[var(--accent-primary)]"
            onChange={(event) => update('reminderInSchedule', event.target.checked)}
          />
          <span className="min-w-0">
            <span className="block text-[12.5px] font-medium text-ink">
              Добавить напоминание в расписание
            </span>
            <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
              Событие «Списание: {values.title.trim() || 'название платежа'}» появится в
              «Расписании» в день списания и будет сдвигаться вместе с датой.
            </span>
          </span>
        </label>

        <FinanceField label="Заметки" htmlFor="finance-payment-notes">
          <textarea
            id="finance-payment-notes"
            className={FINANCE_TEXTAREA_CLASSES}
            value={values.notes}
            rows={3}
            maxLength={400}
            placeholder="Например, номер договора или ссылка на оплату"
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
