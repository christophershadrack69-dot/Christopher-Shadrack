import { CheckCircle2, CreditCard, Plus, Smartphone, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatBillingCycleLabel,
  formatCurrencyAmount,
  type BillingCycle,
  type Business,
  type CurrencyCode,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
  type ServicePackage,
} from '../types';
import { PaymentStatusText } from './StatusViews';

interface PaymentsViewProps {
  payments: PaymentRecord[];
  businesses: Business[];
  services: ServicePackage[];
  defaultBusinessId?: string;
  onCreatePayment: (data: {
    businessId: string;
    serviceId?: string;
    serviceName: string;
    amount: number;
    currency: CurrencyCode;
    billingCycle: BillingCycle;
    billingPeriod: string;
    paymentMethod: PaymentMethod;
    mpesaPhone: string;
    referenceCode: string;
    notes: string;
    status: PaymentStatus;
    paidDate: string;
  }) => Promise<void>;
  onUpdatePaymentStatus: (
    payment: PaymentRecord,
    nextStatus: PaymentStatus
  ) => Promise<void>;
}

export function PaymentsView({
  payments,
  businesses,
  services,
  defaultBusinessId,
  onCreatePayment,
  onUpdatePaymentStatus,
}: PaymentsViewProps) {
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const rank = (status: PaymentStatus) =>
      status === 'Pending' ? 0 : status === 'Failed' ? 1 : status === 'Paid' ? 2 : 3;
    return payments
      .filter((p) => methodFilter === 'All' || p.paymentMethod === methodFilter)
      .slice()
      .sort((a, b) => rank(a.status) - rank(b.status));
  }, [payments, methodFilter]);

  const totals = useMemo(() => {
    let paidUsd = 0;
    let paidKes = 0;
    let pendingCount = 0;
    for (const p of payments) {
      if (p.status === 'Paid') {
        if (p.currency === 'KES') paidKes += p.amount;
        else paidUsd += p.amount;
      } else if (p.status === 'Pending' || p.status === 'Failed') {
        pendingCount += 1;
      }
    }
    return { paidUsd, paidKes, pendingCount };
  }, [payments]);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Collected Revenue (USD)
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatCurrencyAmount(totals.paidUsd, 'USD')}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Settled card &amp; bank invoices
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Collected via M-Pesa (KES)
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatCurrencyAmount(totals.paidKes, 'KES')}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Verified KES mobile settlements
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Unpaid / Pending Confirmation
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {totals.pendingCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Urgent items shown first
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Subscriptions &amp; Payment Ledger ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Unpaid and pending invoices appear first for immediate confirmation
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg flex-wrap">
              {(['All', 'M-Pesa', 'Card', 'Bank Transfer'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    methodFilter === m
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={businesses.length === 0}
              onClick={() => setModalOpen(true)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Record Payment
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <CreditCard className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              No Payment Records Yet
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Payments submitted by clients via M-Pesa, Card, or Bank Transfer appear here in real time.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile stacked cards (zero horizontal scroll) */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((pay) => (
                <div
                  key={pay.id}
                  className={`p-4 space-y-2.5 ${
                    pay.status === 'Pending' || pay.status === 'Failed'
                      ? 'bg-amber-50/40 dark:bg-amber-950/15'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {pay.businessName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {pay.serviceName} · {pay.billingPeriod}
                      </div>
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                      {formatCurrencyAmount(pay.amount, pay.currency)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      {pay.paymentMethod} · {pay.referenceCode}
                    </span>
                    <PaymentStatusText status={pay.status} />
                  </div>

                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      {pay.paidDate}
                    </span>
                    {pay.status === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => onUpdatePaymentStatus(pay, 'Paid')}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm Paid
                      </button>
                    ) : pay.status !== 'Refunded' ? (
                      <select
                        value={pay.status}
                        onChange={(e) =>
                          onUpdatePaymentStatus(pay, e.target.value as PaymentStatus)
                        }
                        aria-label={`Payment status for ${pay.referenceCode}`}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-0 text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Failed">Failed</option>
                        <option value="Refunded">Refunded</option>
                      </select>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5">Client &amp; Package</th>
                    <th className="py-3 px-4">Method / Reference</th>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filtered.map((pay) => (
                    <tr
                      key={pay.id}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                        pay.status === 'Pending' || pay.status === 'Failed'
                          ? 'bg-amber-50/35 dark:bg-amber-950/15'
                          : ''
                      }`}
                    >
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {pay.businessName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {pay.serviceName} · {formatBillingCycleLabel(pay.billingCycle)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                        <div className="flex items-center gap-1.5 font-medium">
                          {pay.paymentMethod === 'M-Pesa' && (
                            <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          <span>{pay.paymentMethod}</span>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          Ref: {pay.referenceCode}
                          {pay.mpesaPhone ? ` · ${pay.mpesaPhone}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        <div>{pay.billingPeriod}</div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500">
                          {pay.paidDate}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <PaymentStatusText status={pay.status} />
                      </td>
                      <td className="py-3 px-4 text-right text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatCurrencyAmount(pay.amount, pay.currency)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        {pay.status === 'Pending' ? (
                          <button
                            type="button"
                            onClick={() => onUpdatePaymentStatus(pay, 'Paid')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm Paid
                          </button>
                        ) : pay.status !== 'Refunded' ? (
                          <select
                            value={pay.status}
                            onChange={(e) =>
                              onUpdatePaymentStatus(pay, e.target.value as PaymentStatus)
                            }
                            aria-label={`Payment status for ${pay.referenceCode}`}
                            className="text-xs border border-slate-200 dark:border-slate-700 rounded px-2 py-1 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                          >
                            <option value="Paid">Paid</option>
                            <option value="Pending">Pending</option>
                            <option value="Failed">Failed</option>
                            <option value="Refunded">Refunded</option>
                          </select>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            Closed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {modalOpen && businesses.length > 0 && (
        <RecordPaymentModal
          businesses={businesses}
          services={services}
          defaultBusinessId={defaultBusinessId}
          onClose={() => setModalOpen(false)}
          onSave={onCreatePayment}
        />
      )}
    </div>
  );
}

function RecordPaymentModal({
  businesses,
  services,
  defaultBusinessId,
  onClose,
  onSave,
}: {
  businesses: Business[];
  services: ServicePackage[];
  defaultBusinessId?: string;
  onClose: () => void;
  onSave: (data: {
    businessId: string;
    serviceId?: string;
    serviceName: string;
    amount: number;
    currency: CurrencyCode;
    billingCycle: BillingCycle;
    billingPeriod: string;
    paymentMethod: PaymentMethod;
    mpesaPhone: string;
    referenceCode: string;
    notes: string;
    status: PaymentStatus;
    paidDate: string;
  }) => Promise<void>;
}) {
  const initialBiz =
    businesses.find((b) => b.id === defaultBusinessId) ?? businesses[0];
  const initialSvc = services.find((s) => s.id === initialBiz?.selectedServiceId);
  const initialCurrency: CurrencyCode = initialBiz?.billingCurrency ?? 'KES';
  const initialMethod: PaymentMethod =
    initialCurrency === 'KES' ? 'M-Pesa' : 'Card';

  const [businessId, setBusinessId] = useState(initialBiz?.id ?? '');
  const [serviceName, setServiceName] = useState(
    initialSvc?.name ?? initialBiz?.selectedServiceName ?? 'Standard'
  );
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency);
  const [amount, setAmount] = useState(
    String(
      initialCurrency === 'KES'
        ? initialSvc?.priceKes ?? 40000
        : initialSvc?.priceUsd ?? 310
    )
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initialSvc?.billingCycle ?? initialBiz?.billingCycle ?? 'monthly'
  );
  const [billingPeriod, setBillingPeriod] = useState('December 2026');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialMethod);
  const [mpesaPhone, setMpesaPhone] = useState('+254');
  const [referenceCode, setReferenceCode] = useState('');
  const [status, setStatus] = useState<PaymentStatus>('Paid');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || saving) return;
    setSaving(true);
    try {
      const matchedSvc = services.find((s) => s.name === serviceName);
      await onSave({
        businessId,
        serviceId: matchedSvc?.id ?? '',
        serviceName,
        amount: Math.max(1, Number(amount) || 1),
        currency,
        billingCycle,
        billingPeriod,
        paymentMethod,
        mpesaPhone: paymentMethod === 'M-Pesa' ? mpesaPhone : '',
        referenceCode:
          referenceCode.trim() ||
          `INV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        notes,
        status,
        paidDate: new Date().toISOString().slice(0, 10),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Record Client Payment
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Business
              </label>
              <select
                required
                value={businessId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setBusinessId(nextId);
                  const nextBiz = businesses.find((b) => b.id === nextId);
                  if (nextBiz) {
                    const nextCurr: CurrencyCode = nextBiz.billingCurrency ?? 'KES';
                    const nextSvc = services.find(
                      (s) => s.id === nextBiz.selectedServiceId
                    );
                    setCurrency(nextCurr);
                    setPaymentMethod(nextCurr === 'KES' ? 'M-Pesa' : 'Card');
                    if (nextSvc) {
                      setServiceName(nextSvc.name);
                      setBillingCycle(nextSvc.billingCycle);
                      setAmount(
                        String(
                          nextCurr === 'KES' ? nextSvc.priceKes : nextSvc.priceUsd
                        )
                      );
                    }
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Service Package
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => {
                  const next = e.target.value as CurrencyCode;
                  setCurrency(next);
                  const matched = services.find((s) => s.name === serviceName);
                  if (matched) {
                    setAmount(
                      String(next === 'KES' ? matched.priceKes : matched.priceUsd)
                    );
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="USD">USD ($)</option>
                <option value="KES">KES (M-Pesa)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Amount
              </label>
              <input
                type="number"
                min={1}
                max={10000000}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Billing Type
              </label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="monthly">Monthly</option>
                <option value="per_task">Per Task</option>
                <option value="per_hour">Per Hour</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const m = e.target.value as PaymentMethod;
                  setPaymentMethod(m);
                  if (m === 'M-Pesa') setCurrency('KES');
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="M-Pesa">M-Pesa (Kenya Mobile Money)</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Billing Period / Invoice
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value)}
                placeholder="November 2026"
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {paymentMethod === 'M-Pesa' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  M-Pesa Phone Number
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                  placeholder="+254712345678"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Transaction / M-Pesa Code
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="e.g., SL89MP74KQ"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Receipt details or invoice reference..."
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
            >
              {saving ? 'Recording...' : 'Save Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
