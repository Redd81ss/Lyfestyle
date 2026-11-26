import type {
  BillingPeriod,
  ExpenseCategoryId,
  FinanceCurrencyId,
  FinanceTransactionType,
  IncomeCategoryId,
  PaymentReminderDays,
  TransactionCategoryId,
} from './types';

export interface FinanceCategoryPreset {
  id: TransactionCategoryId;
  label: string;
  /** Цвет метки категории — кодирование данных, не акцент интерфейса. */
  color: string;
  /** Для каких операций доступна категория. */
  kind: FinanceTransactionType;
}

const EXPENSE_CATEGORIES: readonly FinanceCategoryPreset[] = [
  { id: 'housing', label: 'Жильё', color: '#3b82f6', kind: 'expense' },
  { id: 'subscriptions', label: 'Подписки', color: '#8b5cf6', kind: 'expense' },
  { id: 'communication', label: 'Связь', color: '#06b6d4', kind: 'expense' },
  { id: 'transport', label: 'Транспорт', color: '#f59e0b', kind: 'expense' },
  { id: 'food', label: 'Продукты', color: '#10b981', kind: 'expense' },
  { id: 'health', label: 'Здоровье', color: '#f97316', kind: 'expense' },
  { id: 'education', label: 'Образование', color: '#6366f1', kind: 'expense' },
  { id: 'credit', label: 'Кредиты', color: '#ef4444', kind: 'expense' },
  { id: 'insurance', label: 'Страхование', color: '#14b8a6', kind: 'expense' },
  { id: 'entertainment', label: 'Развлечения', color: '#ec4899', kind: 'expense' },
  { id: 'shopping', label: 'Покупки', color: '#a855f7', kind: 'expense' },
  { id: 'other', label: 'Другое', color: '#64748b', kind: 'expense' },
];

const INCOME_CATEGORIES: readonly FinanceCategoryPreset[] = [
  { id: 'salary', label: 'Зарплата', color: '#10b981', kind: 'income' },
  { id: 'freelance', label: 'Фриланс', color: '#06b6d4', kind: 'income' },
  { id: 'gift', label: 'Подарки', color: '#8b5cf6', kind: 'income' },
  { id: 'investment', label: 'Инвестиции', color: '#f59e0b', kind: 'income' },
  { id: 'other-income', label: 'Другое', color: '#64748b', kind: 'income' },
];

export const FINANCE_CATEGORIES: readonly FinanceCategoryPreset[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
];

export const EXPENSE_CATEGORY_OPTIONS = EXPENSE_CATEGORIES;

const DEFAULT_EXPENSE_CATEGORY: FinanceCategoryPreset = EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
const DEFAULT_INCOME_CATEGORY: FinanceCategoryPreset = INCOME_CATEGORIES[INCOME_CATEGORIES.length - 1];

export function getFinanceCategory(id: string): FinanceCategoryPreset {
  return FINANCE_CATEGORIES.find((category) => category.id === id) ?? DEFAULT_EXPENSE_CATEGORY;
}

export function getTransactionCategories(
  type: FinanceTransactionType,
): readonly FinanceCategoryPreset[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

/** Приводит категорию к типу операции, подменяя несовместимую на «Другое». */
export function resolveTransactionCategory(
  id: string,
  type: FinanceTransactionType,
): TransactionCategoryId {
  const found = getTransactionCategories(type).find((category) => category.id === id);

  if (found) {
    return found.id as ExpenseCategoryId | IncomeCategoryId;
  }

  return type === 'income' ? DEFAULT_INCOME_CATEGORY.id : DEFAULT_EXPENSE_CATEGORY.id;
}

export interface BillingPeriodPreset {
  id: BillingPeriod;
  label: string;
  shortLabel: string;
}

export const BILLING_PERIODS: readonly BillingPeriodPreset[] = [
  { id: 'monthly', label: 'Ежемесячно', shortLabel: 'Каждый месяц' },
  { id: 'yearly', label: 'Ежегодно', shortLabel: 'Каждый год' },
  { id: 'weekly', label: 'Раз в неделю', shortLabel: 'Каждую неделю' },
];

const DEFAULT_PERIOD = BILLING_PERIODS[0];

export function getBillingPeriod(id: string): BillingPeriodPreset {
  return BILLING_PERIODS.find((period) => period.id === id) ?? DEFAULT_PERIOD;
}

export interface FinanceCurrencyPreset {
  id: FinanceCurrencyId;
  label: string;
  symbol: string;
}

export const FINANCE_CURRENCIES: readonly FinanceCurrencyPreset[] = [
  { id: 'RUB', label: 'Российский рубль', symbol: '₽' },
  { id: 'USD', label: 'Доллар США', symbol: '$' },
  { id: 'EUR', label: 'Евро', symbol: '€' },
  { id: 'KZT', label: 'Казахстанский тенге', symbol: '₸' },
];

const DEFAULT_CURRENCY = FINANCE_CURRENCIES[0];

export function getFinanceCurrency(id: string): FinanceCurrencyPreset {
  return FINANCE_CURRENCIES.find((currency) => currency.id === id) ?? DEFAULT_CURRENCY;
}

/** Пример: «1 250 ₽», «12,5 $». */
export function formatMoney(amount: number, currency: FinanceCurrencyId): string {
  try {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString('ru-RU')} ${getFinanceCurrency(currency).symbol}`;
  }
}

export interface PaymentReminderOption {
  value: PaymentReminderDays | null;
  label: string;
}

export const PAYMENT_REMINDER_OPTIONS: readonly PaymentReminderOption[] = [
  { value: null, label: 'Без уведомления' },
  { value: 0, label: 'В день списания' },
  { value: 1, label: 'За 1 день' },
  { value: 2, label: 'За 2 дня' },
  { value: 3, label: 'За 3 дня' },
];

export function getPaymentReminderLabel(days: PaymentReminderDays | null): string {
  if (days === null) {
    return 'Без уведомления';
  }

  return days === 0 ? 'В день списания' : `За ${days} дн.`;
}

/** Текст уведомления: «Списание через 2 дня» или «Списание сегодня». */
export function getPaymentReminderLeadText(daysLeft: number): string {
  if (daysLeft < 0) {
    const overdue = Math.abs(daysLeft);
    return `Платёж просрочен на ${overdue} дн.`;
  }

  if (daysLeft === 0) {
    return 'Списание сегодня';
  }

  if (daysLeft === 1) {
    return 'Списание завтра';
  }

  return `Списание через ${daysLeft} дн.`;
}

export const FINANCE_TRANSACTION_TYPE_LABELS: Record<FinanceTransactionType, string> = {
  expense: 'Расход',
  income: 'Доход',
};
