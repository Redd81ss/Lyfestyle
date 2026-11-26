/** Периодичность регулярного платежа. */
export type BillingPeriod = 'monthly' | 'yearly' | 'weekly';

/** Валюты, поддерживаемые модулем финансов. */
export type FinanceCurrencyId = 'RUB' | 'USD' | 'EUR' | 'KZT';

/** Категории регулярных и разовых расходов. */
export type ExpenseCategoryId =
  | 'housing'
  | 'subscriptions'
  | 'communication'
  | 'transport'
  | 'food'
  | 'health'
  | 'education'
  | 'credit'
  | 'insurance'
  | 'entertainment'
  | 'shopping'
  | 'other';

/** Категории доходов. */
export type IncomeCategoryId = 'salary' | 'freelance' | 'gift' | 'investment' | 'other-income';

export type TransactionCategoryId = ExpenseCategoryId | IncomeCategoryId;

/** За сколько дней до списания напоминать; null — напоминание отключено. */
export type PaymentReminderDays = 0 | 1 | 2 | 3;

export type FinanceTransactionType = 'expense' | 'income';

/**
 * Регулярный платёж: подписка, аренда, коммуналка, кредит и т.п.
 * Сумма хранится в исходной валюте; пересчёт в месяц/год — в calculations.
 */
export interface RecurringPayment {
  id: string;
  title: string;
  /** Положительная сумма списания. */
  amount: number;
  currency: FinanceCurrencyId;
  category: ExpenseCategoryId;
  period: BillingPeriod;
  /** Дата следующего списания, 'yyyy-MM-dd'. */
  nextPaymentDate: string;
  /**
   * День месяца, на который ориентировано списание (1–31).
   * Нужен, чтобы аренда 31-го числа не «съезжала» на 28-е после февраля.
   */
  billingDay: number;
  /** null — уведомление перед списанием отключено. */
  reminderDaysBefore: PaymentReminderDays | null;
  /** Создавать/поддерживать событие в модуле «Расписание». */
  reminderInSchedule: boolean;
  /** Блок расписания, связанный с платежом. */
  scheduleEventId: string | null;
  /** ISO-момент последней отметки «Оплачено». */
  lastPaidAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Данные формы регулярного платежа.
 * Служебные поля (связь с расписанием и дата оплаты) сохраняет сервис.
 */
export type RecurringPaymentInput = Pick<
  RecurringPayment,
  | 'title'
  | 'amount'
  | 'currency'
  | 'category'
  | 'period'
  | 'nextPaymentDate'
  | 'reminderDaysBefore'
  | 'reminderInSchedule'
  | 'notes'
>;

/** Разовая трата или доход. */
export interface FinanceTransaction {
  id: string;
  title: string;
  amount: number;
  currency: FinanceCurrencyId;
  type: FinanceTransactionType;
  category: TransactionCategoryId;
  /** Дата операции, 'yyyy-MM-dd'. */
  date: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/** Данные формы разовой операции. */
export type FinanceTransactionInput = Omit<
  FinanceTransaction,
  'id' | 'createdAt' | 'updatedAt'
>;

export interface CurrencyTotal {
  currency: FinanceCurrencyId;
  /** Сумма регулярных трат в пересчёте на месяц. */
  monthly: number;
  /** Сумма регулярных трат в пересчёте на год. */
  yearly: number;
}

export interface PaymentDateInfo {
  /** Разница в календарных днях: отрицательная — платёж просрочен. */
  daysLeft: number;
  /** Меньше 3 дней до списания (включая сегодняшний день). */
  isUrgent: boolean;
  isOverdue: boolean;
}

export interface TransactionMoneySummary {
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryExpenseTotal {
  category: ExpenseCategoryId;
  amount: number;
  /** Доля категории в расходах выбранной валюты, 0–100. */
  percent: number;
}
