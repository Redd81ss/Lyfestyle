import { FINANCE_CURRENCIES, getFinanceCategory } from './catalog';
import { formatFinanceMonthKey } from './datetime';
import type {
  CategoryExpenseTotal,
  CurrencyTotal,
  FinanceCurrencyId,
  FinanceTransaction,
  RecurringPayment,
  TransactionMoneySummary,
} from './types';

const MONTHS_PER_YEAR = 12;
const WEEKS_PER_YEAR = 52;

/** Сумма платежа в пересчёте на месяц. */
export function getPaymentMonthlyAmount(payment: RecurringPayment): number {
  if (payment.period === 'monthly') {
    return payment.amount;
  }

  if (payment.period === 'yearly') {
    return payment.amount / MONTHS_PER_YEAR;
  }

  return (payment.amount * WEEKS_PER_YEAR) / MONTHS_PER_YEAR;
}

/** Сумма платежа в пересчёте на год. */
export function getPaymentYearlyAmount(payment: RecurringPayment): number {
  return getPaymentMonthlyAmount(payment) * MONTHS_PER_YEAR;
}

/**
 * Итоги регулярных трат по валютам.
 * Валюты не смешиваются: для каждой считаются месячная и годовая суммы.
 */
export function getRecurringTotals(payments: RecurringPayment[]): CurrencyTotal[] {
  const totals = new Map<FinanceCurrencyId, CurrencyTotal>();

  payments.forEach((payment) => {
    const current = totals.get(payment.currency) ?? {
      currency: payment.currency,
      monthly: 0,
      yearly: 0,
    };

    current.monthly += getPaymentMonthlyAmount(payment);
    current.yearly += getPaymentYearlyAmount(payment);
    totals.set(payment.currency, current);
  });

  return [...totals.values()].sort(
    (left, right) =>
      FINANCE_CURRENCIES.findIndex((currency) => currency.id === left.currency) -
      FINANCE_CURRENCIES.findIndex((currency) => currency.id === right.currency),
  );
}

/** Ближайший по дате платёж; просроченный тоже считается ближайшим. */
export function getNearestPayment(payments: RecurringPayment[]): RecurringPayment | null {
  if (payments.length === 0) {
    return null;
  }

  return [...payments].sort(
    (left, right) =>
      left.nextPaymentDate.localeCompare(right.nextPaymentDate) ||
      left.title.localeCompare(right.title, 'ru'),
  )[0];
}

/** Стабильная сортировка платежей по дате списания. */
export function sortRecurringPayments(payments: RecurringPayment[]): RecurringPayment[] {
  return [...payments].sort(
    (left, right) =>
      left.nextPaymentDate.localeCompare(right.nextPaymentDate) ||
      left.title.localeCompare(right.title, 'ru'),
  );
}

/** Стабильная сортировка транзакций: новые сверху. */
export function sortTransactions(transactions: FinanceTransaction[]): FinanceTransaction[] {
  return [...transactions].sort(
    (left, right) =>
      right.date.localeCompare(left.date) ||
      right.createdAt.localeCompare(left.createdAt) ||
      left.title.localeCompare(right.title, 'ru'),
  );
}

/** Транзакции выбранного месяца. */
export function getTransactionsForMonth(
  transactions: FinanceTransaction[],
  month: Date,
): FinanceTransaction[] {
  const monthKey = formatFinanceMonthKey(month);
  return sortTransactions(transactions.filter((transaction) => transaction.date.slice(0, 7) === monthKey));
}

/** Валюты, которые встречаются в операциях месяца, в порядке пресетов. */
export function getTransactionCurrencies(
  transactions: FinanceTransaction[],
): FinanceCurrencyId[] {
  const used = new Set(transactions.map((transaction) => transaction.currency));

  return FINANCE_CURRENCIES.filter((currency) => used.has(currency.id)).map(
    (currency) => currency.id,
  );
}

/** Доходы, расходы и баланс за период в одной валюте. */
export function getTransactionSummary(
  transactions: FinanceTransaction[],
  currency: FinanceCurrencyId,
): TransactionMoneySummary {
  const summary: TransactionMoneySummary = { income: 0, expense: 0, balance: 0 };

  transactions.forEach((transaction) => {
    if (transaction.currency !== currency) {
      return;
    }

    if (transaction.type === 'income') {
      summary.income += transaction.amount;
    } else {
      summary.expense += transaction.amount;
    }
  });

  summary.balance = summary.income - summary.expense;
  return summary;
}

/** Расходы по категориям с долями внутри выбранной валюты. */
export function getExpenseCategoryBreakdown(
  transactions: FinanceTransaction[],
  currency: FinanceCurrencyId,
): CategoryExpenseTotal[] {
  const totals = new Map<string, number>();

  transactions.forEach((transaction) => {
    if (transaction.type !== 'expense' || transaction.currency !== currency) {
      return;
    }

    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  });

  const totalExpense = [...totals.values()].reduce((sum, amount) => sum + amount, 0);

  return [...totals.entries()]
    .map(([categoryId, amount]) => {
      const category = getFinanceCategory(categoryId);

      return {
        category: category.id as CategoryExpenseTotal['category'],
        amount,
        percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      };
    })
    .sort((left, right) => right.amount - left.amount);
}
