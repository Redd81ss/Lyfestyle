import { useState } from 'react';
import { addMonths, startOfMonth, subMonths } from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Receipt,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useNow } from '@/hooks/useNow';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import {
  getExpenseCategoryBreakdown,
  getTransactionCurrencies,
  getTransactionSummary,
  getTransactionsForMonth,
} from '@/services/finance/calculations';
import { formatMoney } from '@/services/finance/catalog';
import {
  formatFinanceDate,
  formatFinanceMonth,
  parseFinanceDate,
} from '@/services/finance/datetime';
import type {
  FinanceCurrencyId,
  FinanceTransaction,
  FinanceTransactionInput,
  RecurringPayment,
  RecurringPaymentInput,
} from '@/services/finance/types';
import type { SelectOption } from '@/types';

import { CategoryBreakdown } from './components/CategoryBreakdown';
import { FinanceReminderBanner } from './components/FinanceReminderBanner';
import { FinanceSummary } from './components/FinanceSummary';
import { RecurringPaymentForm } from './components/RecurringPaymentForm';
import { RecurringPaymentList } from './components/RecurringPaymentList';
import { TransactionForm } from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { useFinance } from './hooks/useFinance';
import { createPaymentDraft, createTransactionDraft } from './utils';

type FinanceView = 'recurring' | 'transactions';

const VIEW_OPTIONS: SelectOption<FinanceView>[] = [
  { value: 'recurring', label: 'Регулярные платежи', icon: Wallet },
  { value: 'transactions', label: 'Разовые операции', icon: Receipt },
];

type PaymentEditorState =
  | { mode: 'create'; initial: RecurringPaymentInput }
  | { mode: 'edit'; payment: RecurringPayment; initial: RecurringPaymentInput };

type TransactionEditorState =
  | { mode: 'create'; initial: FinanceTransactionInput }
  | { mode: 'edit'; transaction: FinanceTransaction; initial: FinanceTransactionInput };

interface DeleteTarget {
  kind: 'payment' | 'transaction';
  id: string;
  title: string;
  warning?: string;
}

interface MetricCardProps {
  label: string;
  value: string;
  icon: typeof TrendingUp;
  tone: 'success' | 'danger' | 'accent';
}

const METRIC_TONE_CLASSES: Record<MetricCardProps['tone'], string> = {
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent-soft text-accent',
};

const METRIC_VALUE_CLASSES: Record<MetricCardProps['tone'], string> = {
  success: 'text-success',
  danger: 'text-danger',
  accent: 'text-ink',
};

function MetricCard({ label, value, icon: Icon, tone }: MetricCardProps) {
  return (
    <Card className="app-card-pad flex items-center gap-3">
      <span
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-lg',
          METRIC_TONE_CLASSES[tone],
        )}
        aria-hidden
      >
        <Icon size={16} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-medium text-ink-muted">{label}</p>
        <p
          className={cn(
            'mt-0.5 truncate text-[16px] leading-tight font-semibold',
            METRIC_VALUE_CLASSES[tone],
          )}
        >
          {value}
        </p>
      </div>
    </Card>
  );
}

export function FinancePage() {
  const finance = useFinance();
  const { settings, setNotificationsEnabled } = useSettings();
  const notification = useNotificationPermission();
  const { notify } = useToast();
  const now = useNow(60_000);

  const [view, setView] = useState<FinanceView>('recurring');
  const [month, setMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [chartCurrency, setChartCurrency] = useState<FinanceCurrencyId>('RUB');
  const [paymentEditor, setPaymentEditor] = useState<PaymentEditorState | null>(null);
  const [transactionEditor, setTransactionEditor] =
    useState<TransactionEditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);

  const remindersEnabled = settings.notifications.remindersEnabled;
  const monthTransactions = getTransactionsForMonth(finance.transactions, month);
  const monthCurrencies = getTransactionCurrencies(monthTransactions);
  const activeCurrency = monthCurrencies.includes(chartCurrency)
    ? chartCurrency
    : (monthCurrencies[0] ?? chartCurrency);
  const summary = getTransactionSummary(monthTransactions, activeCurrency);
  const breakdown = getExpenseCategoryBreakdown(monthTransactions, activeCurrency);
  const currencyOptions: SelectOption<FinanceCurrencyId>[] = monthCurrencies.map(
    (currency) => ({ value: currency, label: currency }),
  );

  const section =
    view === 'recurring'
      ? {
          title: 'Регулярные платежи',
          description:
            'Подписки, аренда, коммуналка и кредиты. Срочные списания выделяются за 3 дня и раньше.',
          createLabel: 'Новый платёж',
        }
      : {
          title: 'Разовые операции',
          description:
            'Траты и доходы месяца. Ниже — баланс и график расходов по категориям.',
          createLabel: 'Новая операция',
        };

  const openCreatePayment = (): void => {
    setPaymentEditor({ mode: 'create', initial: createPaymentDraft(now) });
  };

  const openEditPayment = (payment: RecurringPayment): void => {
    setPaymentEditor({
      mode: 'edit',
      payment,
      initial: {
        title: payment.title,
        amount: payment.amount,
        currency: payment.currency,
        category: payment.category,
        period: payment.period,
        nextPaymentDate: payment.nextPaymentDate,
        reminderDaysBefore: payment.reminderDaysBefore,
        reminderInSchedule: payment.reminderInSchedule,
        notes: payment.notes,
      },
    });
  };

  const openCreateTransaction = (): void => {
    setTransactionEditor({ mode: 'create', initial: createTransactionDraft(now) });
  };

  const openEditTransaction = (transaction: FinanceTransaction): void => {
    setTransactionEditor({
      mode: 'edit',
      transaction,
      initial: {
        title: transaction.title,
        amount: transaction.amount,
        currency: transaction.currency,
        type: transaction.type,
        category: transaction.category,
        date: transaction.date,
        notes: transaction.notes,
      },
    });
  };

  const handlePageCreate = (): void => {
    if (view === 'recurring') {
      openCreatePayment();
      return;
    }

    openCreateTransaction();
  };

  const handlePaymentSubmit = async (input: RecurringPaymentInput): Promise<void> => {
    if (!paymentEditor) {
      return;
    }

    if (paymentEditor.mode === 'edit') {
      const saved = await finance.updatePayment(paymentEditor.payment.id, input);

      if (!saved) {
        return;
      }

      setPaymentEditor(null);
      notify({
        variant: 'success',
        title: 'Платёж обновлён',
        description: `${saved.title} · следующее списание ${formatFinanceDate(saved.nextPaymentDate)}`,
      });
      return;
    }

    const created = await finance.createPayment(input);

    if (!created) {
      return;
    }

    setPaymentEditor(null);
    notify({
      variant: 'success',
      title: 'Платёж добавлен',
      description: `${created.title} · ${formatMoney(created.amount, created.currency)}`,
    });
  };

  const focusTransactionMonth = (dateKey: string): void => {
    const date = parseFinanceDate(dateKey);

    if (date) {
      setMonth(startOfMonth(date));
    }
  };

  const handleTransactionSubmit = async (
    input: FinanceTransactionInput,
  ): Promise<void> => {
    if (!transactionEditor) {
      return;
    }

    if (transactionEditor.mode === 'edit') {
      const saved = await finance.updateTransaction(transactionEditor.transaction.id, input);

      if (!saved) {
        return;
      }

      setTransactionEditor(null);
      focusTransactionMonth(saved.date);
      notify({ variant: 'success', title: 'Операция обновлена', description: saved.title });
      return;
    }

    const created = await finance.createTransaction(input);

    if (!created) {
      return;
    }

    setTransactionEditor(null);
    focusTransactionMonth(created.date);
    notify({
      variant: 'success',
      title: created.type === 'income' ? 'Доход добавлен' : 'Расход добавлен',
      description: `${created.title} · ${formatMoney(created.amount, created.currency)}`,
    });
  };

  const handleMarkPaid = async (payment: RecurringPayment): Promise<void> => {
    setProcessingId(payment.id);
    const saved = await finance.markPaymentPaid(payment);
    setProcessingId(null);

    if (!saved) {
      return;
    }

    notify({
      variant: 'success',
      title: 'Оплата отмечена',
      description: `${saved.title} · следующее списание ${formatFinanceDate(saved.nextPaymentDate)}`,
    });
  };

  const handlePaymentDelete = (payment: RecurringPayment): void => {
    setPendingDelete({
      kind: 'payment',
      id: payment.id,
      title: payment.title,
      warning: payment.scheduleEventId
        ? 'Связанное событие в расписании тоже будет удалено.'
        : undefined,
    });
  };

  const handleTransactionDelete = (transaction: FinanceTransaction): void => {
    setPendingDelete({
      kind: 'transaction',
      id: transaction.id,
      title: transaction.title,
    });
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);

    let removed = false;

    if (pendingDelete.kind === 'payment') {
      const payment = finance.payments.find((item) => item.id === pendingDelete.id);
      removed = payment ? await finance.removePayment(payment) : false;
    } else {
      const transaction = finance.transactions.find(
        (item) => item.id === pendingDelete.id,
      );
      removed = transaction ? await finance.removeTransaction(transaction) : false;
    }

    setIsDeleting(false);

    if (!removed) {
      return;
    }

    notify({
      variant: 'success',
      title: pendingDelete.kind === 'payment' ? 'Платёж удалён' : 'Операция удалена',
      description: pendingDelete.title,
    });
    setPendingDelete(null);
  };

  const handleEnableReminders = async (): Promise<void> => {
    setIsEnabling(true);

    try {
      if (!notification.isGranted && notification.isSupported) {
        await notification.request();
      }

      setNotificationsEnabled(true);
      notify({
        variant: 'success',
        title: 'Напоминания включены',
        description:
          'Планировщик проверяет списания каждые 20 секунд, пока вкладка открыта.',
      });
    } finally {
      setIsEnabling(false);
    }
  };

  const handleRequestPermission = async (): Promise<void> => {
    setIsEnabling(true);

    try {
      const next = await notification.request();

      notify(
        next === 'granted'
          ? {
              variant: 'success',
              title: 'Уведомления разрешены',
              description: 'Напоминания о списаниях появятся, даже если вкладка свёрнута.',
            }
          : {
              variant: 'error',
              title: 'Разрешение не выдано',
              description: 'Проверьте настройки уведомлений для этого сайта в браузере.',
            },
      );
    } finally {
      setIsEnabling(false);
    }
  };

  const paymentsCountLabel = `${finance.payments.length} ${pluralize(
    finance.payments.length,
    'платёж',
    'платежа',
    'платежей',
  )}`;
  const transactionsCountLabel = `${monthTransactions.length} ${pluralize(
    monthTransactions.length,
    'операция',
    'операции',
    'операций',
  )}`;
  const balanceTone: MetricCardProps['tone'] = summary.balance >= 0 ? 'success' : 'danger';

  return (
    <>
      <PageHeader
        title="Финансы и подписки"
        description="Регулярные списания, подписки и разовые операции. Напоминания и события в расписании создаются автоматически."
        badge={
          <StatusBadge tone="accent">
            {view === 'recurring' ? paymentsCountLabel : transactionsCountLabel}
          </StatusBadge>
        }
        actions={
          <Button variant="primary" icon={Plus} onClick={handlePageCreate}>
            {section.createLabel}
          </Button>
        }
      />

      <FinanceSummary payments={finance.payments} now={now} />

      <FinanceReminderBanner
        remindersEnabled={remindersEnabled}
        permission={notification.permission}
        isRequesting={isEnabling}
        onEnable={() => void handleEnableReminders()}
        onRequestPermission={() => void handleRequestPermission()}
      />

      <div className="mt-3">
        <SegmentedControl
          label="Раздел финансов"
          value={view}
          options={VIEW_OPTIONS}
          onChange={setView}
          className="w-full sm:w-auto"
        />
      </div>

      {view === 'recurring' ? (
        <Card className="mt-3 overflow-hidden">
          <div className="app-section-head flex flex-wrap items-start justify-between gap-2 border-b border-line">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-ink">{section.title}</h2>
              <p className="mt-0.5 max-w-2xl text-[12px] leading-snug text-ink-muted">
                {section.description}
              </p>
            </div>
            <StatusBadge tone="accent">{paymentsCountLabel}</StatusBadge>
          </div>

          {finance.isLoading ? (
            <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">
              Загружаем платежи…
            </p>
          ) : (
            <RecurringPaymentList
              payments={finance.payments}
              now={now}
              processingId={processingId}
              onCreate={openCreatePayment}
              onEdit={openEditPayment}
              onDelete={handlePaymentDelete}
              onMarkPaid={(payment) => void handleMarkPaid(payment)}
            />
          )}
        </Card>
      ) : (
        <>

          <Card className="app-section-head mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMonth((current) => subMonths(current, 1))}
                aria-label="Предыдущий месяц"
                className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <ChevronLeft size={16} aria-hidden />
              </button>

              <p className="min-w-36 text-center text-[13px] font-medium text-ink">
                {formatFinanceMonth(month)}
              </p>

              <button
                type="button"
                onClick={() => setMonth((current) => addMonths(current, 1))}
                aria-label="Следующий месяц"
                className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <ChevronRight size={16} aria-hidden />
              </button>
            </div>

            <Button size="sm" variant="ghost" onClick={() => setMonth(startOfMonth(now))}>
              Текущий месяц
            </Button>
          </Card>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <MetricCard
              label="Доходы за месяц"
              value={formatMoney(summary.income, activeCurrency)}
              icon={TrendingUp}
              tone="success"
            />
            <MetricCard
              label="Расходы за месяц"
              value={formatMoney(summary.expense, activeCurrency)}
              icon={TrendingDown}
              tone="danger"
            />
            <MetricCard
              label="Баланс"
              value={formatMoney(summary.balance, activeCurrency)}
              icon={Wallet}
              tone={balanceTone}
            />
          </div>

          {currencyOptions.length > 1 ? (
            <div className="mt-3">
              <SegmentedControl
                label="Валюта аналитики"
                value={activeCurrency}
                options={currencyOptions}
                onChange={setChartCurrency}
              />
            </div>
          ) : null}

          <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <CategoryBreakdown breakdown={breakdown} currency={activeCurrency} />

            <Card className="overflow-hidden">
              <div className="app-section-head flex flex-wrap items-start justify-between gap-2 border-b border-line">
                <div className="min-w-0">
                  <h2 className="text-[14px] font-semibold text-ink">Операции месяца</h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                    Расходы и доходы за выбранный период
                  </p>
                </div>
                <StatusBadge tone="accent">{transactionsCountLabel}</StatusBadge>
              </div>

              {finance.isLoading ? (
                <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">
                  Загружаем операции…
                </p>
              ) : (
                <TransactionList
                  transactions={monthTransactions}
                  onCreate={openCreateTransaction}
                  onEdit={openEditTransaction}
                  onDelete={handleTransactionDelete}
                />
              )}
            </Card>
          </div>
        </>
      )}


      {paymentEditor ? (
        <RecurringPaymentForm
          mode={paymentEditor.mode}
          initial={paymentEditor.initial}
          onClose={() => setPaymentEditor(null)}
          onSubmit={handlePaymentSubmit}
          onDelete={
            paymentEditor.mode === 'edit'
              ? () => {
                  handlePaymentDelete(paymentEditor.payment);
                  setPaymentEditor(null);
                }
              : undefined
          }
        />
      ) : null}

      {transactionEditor ? (
        <TransactionForm
          mode={transactionEditor.mode}
          initial={transactionEditor.initial}
          onClose={() => setTransactionEditor(null)}
          onSubmit={handleTransactionSubmit}
          onDelete={
            transactionEditor.mode === 'edit'
              ? () => {
                  handleTransactionDelete(transactionEditor.transaction);
                  setTransactionEditor(null);
                }
              : undefined
          }
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title={pendingDelete?.kind === 'payment' ? 'Удалить платёж?' : 'Удалить операцию?'}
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
            {pendingDelete.warning ? (
              <p className="text-warning">{pendingDelete.warning}</p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}

