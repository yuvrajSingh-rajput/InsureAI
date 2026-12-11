import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { PolicyDetail, PolicyInstallmentDetail, PaymentExecutionResponse, PaymentHistoryItem } from '../types';
import { formatINR, formatDate } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { ResponsiveTable, Column } from '../components/ResponsiveTable';
import { toast } from '../components/ui/Toast';
import { CreditCard, Search, CheckCircle2, AlertTriangle, ArrowRight, X, ChevronLeft, ChevronRight, CheckCheck, ListOrdered, History, Table as TableIcon } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import confetti from 'canvas-confetti';
import { EmptyPaymentsIllustration } from '../components/illustrations/EmptyStates';
import { Tabs } from '../components/ui/Tabs';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { CountUp, SPRINGS, Skeleton, fadeUp, scaleIn, useMotionEnabled } from '../lib/motion';

export const PaymentsPage: React.FC = () => {
  const motionEnabled = useMotionEnabled();
  const [searchParams, setSearchParams] = useSearchParams();
  const policyParam = searchParams.get('policy') || '';

  const [policyNumberInput, setPolicyNumberInput] = useState(policyParam);
  const [policyDetail, setPolicyDetail] = useState<PolicyDetail | null>(null);
  const [history, setHistory] = useState<PaymentHistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<'schedule' | 'timeline' | 'history'>('schedule');
  const timelineRef = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 80%', 'end 60%'],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Selection for payment
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NET_BANKING'>('UPI');
  const [customAmounts, setCustomAmounts] = useState<Record<number, string>>({});
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState<PaymentExecutionResponse | null>(null);

  // Pagination states
  const [schedulePage, setSchedulePage] = useState(0);
  const [schedulePageSize, setSchedulePageSize] = useState(10);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const fetchPolicyData = async (pNum: string) => {
    if (!pNum.trim()) return;
    setLoading(true);
    setError(null);
    setPaymentSuccess(null);
    setSelectedIds([]);
    setSchedulePage(0);
    setHistoryPage(0);
    try {
      const [detailRes, histRes] = await Promise.all([
        api.get<PolicyDetail>(`/policies/${pNum.trim()}`),
        api.get<PaymentHistoryItem[]>(`/policies/${pNum.trim()}/payments`),
      ]);
      setPolicyDetail(detailRes.data);
      setHistory(histRes.data);
      setSearchParams({ policy: pNum.trim() });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Policy not found or access denied';
      setError(msg);
      setPolicyDetail(null);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (policyParam) {
      fetchPolicyData(policyParam);
    }
  }, [policyParam]);

  // Escape key listener for payment modal
  useEffect(() => {
    if (!paymentModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPaymentModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paymentModalOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPolicyData(policyNumberInput);
  };

  const toggleSelectInstallment = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openPaymentModal = () => {
    if (!policyDetail) return;
    const initialAmounts: Record<number, string> = {};
    policyDetail.installments
      .filter((i) => selectedIds.includes(i.installmentId))
      .forEach((i) => {
        initialAmounts[i.installmentId] = String(i.outstandingAmount);
      });
    setCustomAmounts(initialAmounts);
    setPaymentModalOpen(true);
  };

  const handleExecutePayment = async () => {
    if (!policyDetail) return;
    setSubmittingPayment(true);
    setError(null);
    try {
      const paymentsPayload = selectedIds.map((id) => ({
        installmentId: id,
        amount: parseFloat(customAmounts[id] || '0'),
      }));

      const res = await api.post<PaymentExecutionResponse>(
        `/policies/${policyDetail.policyNumber}/payments`,
        {
          paymentMethod,
          payments: paymentsPayload,
        }
      );

      setPaymentSuccess(res.data);
      setPaymentModalOpen(false);

      toast.success(
        `Payment settled! Transaction reference(s): ${res.data.transactionReferences.join(', ')}`,
        { title: 'Payment Confirmed' }
      );

      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#0d9488', '#6366f1', '#10b981']
        });
      } catch (e) {}

      fetchPolicyData(policyDetail.policyNumber);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Payment execution failed';
      setError(msg);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const totalSelectedDue = policyDetail?.installments
    .filter((i) => selectedIds.includes(i.installmentId))
    .reduce((sum, i) => sum + Number(i.outstandingAmount), 0) || 0;

  // Pagination and selection derivations for Installments
  const totalInstallments = policyDetail?.installments.length || 0;
  const totalSchedulePages = Math.max(1, Math.ceil(totalInstallments / schedulePageSize));
  const currentSchedulePage = Math.min(schedulePage, totalSchedulePages - 1);
  const paginatedInstallments = policyDetail
    ? policyDetail.installments.slice(
        currentSchedulePage * schedulePageSize,
        (currentSchedulePage + 1) * schedulePageSize
      )
    : [];

  const payableInstallmentsOnCurrentPage = paginatedInstallments.filter((i) => i.payable);
  const allPayableOnCurrentPageSelected =
    payableInstallmentsOnCurrentPage.length > 0 &&
    payableInstallmentsOnCurrentPage.every((i) => selectedIds.includes(i.installmentId));

  const allPayableInPolicy = policyDetail?.installments.filter((i) => i.payable) || [];
  const allPayableInPolicySelected =
    allPayableInPolicy.length > 0 &&
    allPayableInPolicy.every((i) => selectedIds.includes(i.installmentId));

  const toggleSelectAllOnPage = () => {
    const pagePayableIds = payableInstallmentsOnCurrentPage.map((i) => i.installmentId);
    if (allPayableOnCurrentPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pagePayableIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pagePayableIds])));
    }
  };

  const toggleSelectAllPayableInPolicy = () => {
    if (allPayableInPolicySelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allPayableInPolicy.map((i) => i.installmentId));
    }
  };

  // Pagination for Settlement History
  const totalHistoryPages = Math.max(1, Math.ceil(history.length / historyPageSize));
  const currentHistoryPage = Math.min(historyPage, totalHistoryPages - 1);
  const paginatedHistory = history.slice(
    currentHistoryPage * historyPageSize,
    (currentHistoryPage + 1) * historyPageSize
  );

  return (
    <div className="space-y-6 pb-28 sm:pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground flex items-center gap-2">
            <CreditCard className="h-5 w-5 sm:h-6 sm:w-6 text-primary shrink-0" />
            <span>Payment Schedules & Settlement Ledger</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            View installments, track grace periods, and make secure premium payments.
          </p>
        </div>
      </div>

      {/* Policy Search Bar */}
      <form onSubmit={handleSearchSubmit} className="p-4 rounded-2xl border border-border bg-card shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={policyNumberInput}
            onChange={(e) => setPolicyNumberInput(e.target.value)}
            placeholder="Enter policy number (e.g. HDP-2026-0001)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
        >
          {loading ? 'Searching...' : 'Load Policy Schedule'}
        </button>
      </form>

      {loading && (
        <div className="space-y-4">
          <div className="p-6 rounded-2xl border border-border bg-card/80 space-y-4">
            <div className="flex justify-between">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-8 w-36" />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} className="h-14 w-full" rounded="xl" />
              ))}
            </div>
          </div>
          <Skeleton className="h-64 w-full" rounded="2xl" />
        </div>
      )}

      {!loading && error && (
        <ErrorState
          title="Policy Lookup Failed"
          message={error}
          onRetry={() => policyNumberInput.trim() && fetchPolicyData(policyNumberInput)}
        />
      )}

      {/* Success Notification Alert */}
      {paymentSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-[#3DBE8B] shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-sm block">Payment Executed Successfully!</span>
              <p className="mt-1">
                Policy: <span className="font-mono font-semibold">{paymentSuccess.policyNumber}</span> · Total Paid:{' '}
                <span className="font-mono font-bold">{formatINR(paymentSuccess.totalPaidInTransaction)}</span> · References:{' '}
                <span className="font-mono text-xs">{paymentSuccess.transactionReferences.join(', ')}</span>
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Policy Details Summary Header (All 9 Spec Fields) */}
      {policyDetail && (
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/70">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                  {policyDetail.policyNumber}
                </span>
                <StatusBadge status={policyDetail.policyType} />
                <StatusBadge status={policyDetail.status} />
              </div>
              <h2 className="text-lg font-display font-bold text-foreground mt-2">{policyDetail.policyName}</h2>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">Total Paid</span>
                <div className="text-lg font-bold font-mono font-tabular text-emerald-600 dark:text-[#3DBE8B] mt-0.5">
                  <CountUp value={Number(policyDetail.totalPaid) || 0} format="currency" />
                </div>
              </div>
              <div className="text-right border-l border-border pl-6">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">Remaining Due</span>
                <div className="text-lg font-bold font-mono font-tabular text-primary mt-0.5">
                  <CountUp value={Number(policyDetail.totalRemaining) || 0} format="currency" />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 text-xs">
            {/* 1. Policy Identifier */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/70 min-w-0">
              <span className="text-muted-foreground block text-[10px] uppercase font-medium">Policy Identifier</span>
              <span className="font-mono font-semibold text-foreground mt-0.5 block truncate">{policyDetail.policyNumber}</span>
            </div>
            {/* 2. Customer Name */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/70 min-w-0">
              <span className="text-muted-foreground block text-[10px] uppercase font-medium">Customer Name</span>
              <span className="font-semibold text-foreground mt-0.5 block truncate" title={policyDetail.customerName}>{policyDetail.customerName}</span>
            </div>
            {/* 3. Policy Type */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/70 min-w-0">
              <span className="text-muted-foreground block text-[10px] uppercase font-medium">Policy Type</span>
              <span className="font-medium text-foreground mt-0.5 block truncate">{policyDetail.policyType}</span>
            </div>
            {/* 4. Policy Start Date */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/70 min-w-0">
              <span className="text-muted-foreground block text-[10px] uppercase font-medium">Policy Start Date</span>
              <span className="font-medium text-foreground mt-0.5 block">{formatDate(policyDetail.startDate)}</span>
            </div>
            {/* 5. Policy Maturity Date */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/70 min-w-0">
              <span className="text-muted-foreground block text-[10px] uppercase font-medium">Policy Maturity Date</span>
              <span className="font-medium text-foreground mt-0.5 block">{formatDate(policyDetail.maturityDate)}</span>
            </div>
            {/* 6. Total Premium Payable */}
            <div className="p-2.5 rounded-xl bg-secondary/30 border border-border/70 min-w-0">
              <span className="text-muted-foreground block text-[10px] uppercase font-medium">Total Premium Payable</span>
              <span className="font-mono font-bold text-foreground mt-0.5 block">{formatINR(policyDetail.totalPremiumPayable)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs & Controls */}
      {policyDetail && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
            <Tabs<'schedule' | 'timeline' | 'history'>
              layoutId="paymentsMainTabs"
              value={activeTab}
              onChange={setActiveTab}
              options={[
                {
                  value: 'schedule',
                  label: `Schedule (${policyDetail.installments.length})`,
                  icon: <TableIcon className="h-3.5 w-3.5" />,
                },
                {
                  value: 'timeline',
                  label: 'Timeline',
                  icon: <ListOrdered className="h-3.5 w-3.5" />,
                },
                {
                  value: 'history',
                  label: `History (${history.length})`,
                  icon: <History className="h-3.5 w-3.5" />,
                },
              ]}
            />

            {/* Quick Actions & Page Size Selector */}
            {activeTab === 'schedule' && (
              <div className="flex flex-wrap items-center gap-3">
                {allPayableInPolicy.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAllPayableInPolicy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-[11px] font-semibold text-foreground transition shadow-xs cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-primary" />
                    <span>
                      {allPayableInPolicySelected
                        ? 'Deselect All Payable'
                        : `Select All Payable (${allPayableInPolicy.length})`}
                    </span>
                  </button>
                )}

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="text-[11px]">Per page:</span>
                  <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
                    {[10, 20, 40].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setSchedulePageSize(size);
                          setSchedulePage(0);
                        }}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                          schedulePageSize === size
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {activeTab === 'schedule' ? (
            <div className="space-y-4">
              <ResponsiveTable<PolicyInstallmentDetail>
                data={paginatedInstallments}
                keyExtractor={(inst) => String(inst.installmentId)}
                columns={[
                  {
                    header: 'Installment',
                    isSticky: true,
                    className: 'font-mono font-semibold text-foreground',
                    accessor: (inst) => `#${inst.installmentNumber}`,
                  },
                  {
                    header: 'Premium Amount',
                    className: 'font-mono text-foreground font-medium',
                    accessor: (inst) => formatINR(inst.scheduledAmount),
                  },
                  {
                    header: 'Due Date',
                    className: 'font-medium text-foreground',
                    accessor: (inst) => formatDate(inst.dueDate),
                  },
                  {
                    header: 'Grace Period End Date',
                    className: 'text-muted-foreground font-medium',
                    accessor: (inst) => formatDate(inst.gracePeriodEndDate),
                  },
                  {
                    header: 'Late Penalty',
                    className: 'font-mono text-destructive',
                    accessor: (inst) => Number(inst.penaltyAmount) > 0 ? formatINR(inst.penaltyAmount) : '—',
                  },
                  {
                    header: 'Outstanding Amount',
                    className: 'font-mono font-bold text-foreground',
                    accessor: (inst) => formatINR(inst.outstandingAmount),
                  },
                  {
                    header: 'Payment Status',
                    accessor: (inst) => <StatusBadge status={inst.effectiveStatus} />,
                  },
                  {
                    header: (
                      <div className="flex items-center justify-center gap-1">
                        <input
                          type="checkbox"
                          checked={allPayableOnCurrentPageSelected}
                          onChange={toggleSelectAllOnPage}
                          title="Select all payable on this page"
                          className="rounded border-border text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                        />
                        <span className="text-[10px]">Select</span>
                      </div>
                    ),
                    className: 'text-center',
                    accessor: (inst) => {
                      const isPayable = inst.payable;
                      const isSelected = selectedIds.includes(inst.installmentId);
                      return isPayable ? (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectInstallment(inst.installmentId)}
                          className="rounded border-border text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                        />
                      ) : (
                        <span title="Paid in full">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 mx-auto" />
                        </span>
                      );
                    },
                  },
                ]}
                renderCard={(inst) => {
                  const isPayable = inst.payable;
                  const isSelected = selectedIds.includes(inst.installmentId);
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-foreground bg-secondary px-2 py-0.5 rounded">
                          Installment #{inst.installmentNumber}
                        </span>
                        <StatusBadge status={inst.effectiveStatus} />
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-secondary/30 border border-border/70">
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Due Date</span>
                          <span className="font-medium text-foreground">{formatDate(inst.dueDate)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Grace End</span>
                          <span className="font-medium text-muted-foreground">{formatDate(inst.gracePeriodEndDate)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Scheduled</span>
                          <span className="font-mono font-medium text-foreground">{formatINR(inst.scheduledAmount)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Late Penalty</span>
                          <span className="font-mono text-destructive">
                            {Number(inst.penaltyAmount) > 0 ? formatINR(inst.penaltyAmount) : '₹0.00'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Outstanding</span>
                          <span className="font-mono text-base font-bold text-primary">{formatINR(inst.outstandingAmount)}</span>
                        </div>
                        {isPayable ? (
                          <button
                            type="button"
                            onClick={() => toggleSelectInstallment(inst.installmentId)}
                            className={`min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                              isSelected
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-secondary hover:bg-secondary/80 text-foreground border border-border'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}} // handled by button
                              className="rounded border-border text-primary focus:ring-primary h-4 w-4 pointer-events-none"
                            />
                            <span>{isSelected ? 'Selected' : 'Select'}</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-[#3DBE8B]">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Paid in Full</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }}
              />

              {/* Installment Schedule Pagination Controls */}
              {totalSchedulePages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border border-border rounded-xl bg-card shadow-xs">
                  <span className="text-xs text-muted-foreground">
                    Showing <strong className="text-foreground">{currentSchedulePage * schedulePageSize + 1}</strong> to{' '}
                    <strong className="text-foreground">
                      {Math.min((currentSchedulePage + 1) * schedulePageSize, totalInstallments)}
                    </strong>{' '}
                    of <strong className="text-foreground">{totalInstallments}</strong> installments
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentSchedulePage === 0}
                      onClick={() => setSchedulePage((p) => Math.max(0, p - 1))}
                      className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Prev</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalSchedulePages }, (_, i) => i).map((pageIdx) => {
                        // Display sliding window of page numbers
                        if (
                          totalSchedulePages > 7 &&
                          Math.abs(pageIdx - currentSchedulePage) > 2 &&
                          pageIdx !== 0 &&
                          pageIdx !== totalSchedulePages - 1
                        ) {
                          if (
                            pageIdx === currentSchedulePage - 3 ||
                            pageIdx === currentSchedulePage + 3
                          ) {
                            return (
                              <span key={pageIdx} className="px-1 text-xs text-muted-foreground">
                                ...
                              </span>
                            );
                          }
                          return null;
                        }

                        return (
                          <button
                            key={pageIdx}
                            type="button"
                            onClick={() => setSchedulePage(pageIdx)}
                            className={`min-w-7 h-7 px-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                              currentSchedulePage === pageIdx
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                            }`}
                          >
                            {pageIdx + 1}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={currentSchedulePage >= totalSchedulePages - 1}
                      onClick={() => setSchedulePage((p) => Math.min(totalSchedulePages - 1, p + 1))}
                      className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'timeline' ? (
            <div ref={timelineRef} className="relative pl-8 sm:pl-10 py-2 space-y-4">
              {/* Background static track */}
              <div className="absolute left-3.5 sm:left-4 top-4 bottom-4 w-0.5 bg-border rounded-full" />
              {/* Scroll-driven animated progress line */}
              <motion.div
                style={{
                  scaleY: motionEnabled ? smoothProgress : 1,
                  transformOrigin: '50% 0%',
                }}
                className="absolute left-3.5 sm:left-4 top-4 bottom-4 w-0.5 bg-gradient-to-b from-emerald-500 via-teal-400 to-indigo-500 rounded-full"
              />

              {policyDetail.installments.slice(0, 24).map((inst) => {
                const isPaid = inst.effectiveStatus === 'PAID';
                const isOverdue = inst.effectiveStatus === 'OVERDUE';
                const isSelected = selectedIds.includes(inst.installmentId);

                return (
                  <motion.div
                    key={inst.installmentId}
                    variants={motionEnabled ? fadeUp : undefined}
                    initial={motionEnabled ? 'hidden' : false}
                    whileInView={motionEnabled ? 'visible' : undefined}
                    viewport={{ once: true, amount: 0.25 }}
                    className={`relative p-4 rounded-2xl border backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      isOverdue
                        ? 'border-rose-500/45 bg-rose-500/5 shadow-[0_0_20px_-6px_rgba(244,63,94,0.35)]'
                        : isPaid
                          ? 'border-emerald-500/30 bg-card/85'
                          : 'border-border bg-card/90 hover:border-teal-500/40'
                    }`}
                  >
                    {/* Node Marker on Vertical Track */}
                    <motion.div
                      initial={motionEnabled && isPaid ? { scale: 0 } : false}
                      whileInView={motionEnabled && isPaid ? { scale: 1 } : undefined}
                      viewport={{ once: true }}
                      transition={SPRINGS.snappy}
                      className={`absolute -left-[25px] sm:-left-[31px] top-5 h-5 w-5 rounded-full flex items-center justify-center border-2 ${
                        isPaid
                          ? 'bg-emerald-500 border-emerald-400 text-white'
                          : isOverdue
                            ? 'bg-rose-500 border-rose-300 text-white'
                            : 'bg-card border-teal-500 text-teal-400'
                      }`}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : isOverdue ? (
                        <AlertTriangle className="h-2.5 w-2.5" />
                      ) : (
                        <span className={`h-2 w-2 rounded-full bg-teal-400 ${motionEnabled ? 'animate-pulse' : ''}`} />
                      )}
                    </motion.div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-foreground">
                          Installment #{inst.installmentNumber}
                        </span>
                        <StatusBadge status={inst.effectiveStatus} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Due {formatDate(inst.dueDate)} · Grace ends {formatDate(inst.gracePeriodEndDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block uppercase">
                          {isPaid ? 'Scheduled' : 'Outstanding'}
                        </span>
                        <span className="font-mono font-tabular font-bold text-sm text-foreground">
                          {formatINR(isPaid ? inst.scheduledAmount : inst.outstandingAmount)}
                        </span>
                      </div>
                      {inst.payable && (
                        <button
                          type="button"
                          onClick={() => toggleSelectInstallment(inst.installmentId)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            isSelected
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-secondary/70 hover:bg-secondary text-foreground border-border'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="border border-border rounded-2xl bg-card/85 shadow-card">
                  <EmptyState
                    illustration={<EmptyPaymentsIllustration />}
                    title="No Payment History Yet"
                    description="No payment disbursements have been recorded for this policy yet."
                  />
                </div>
              ) : (
                <ResponsiveTable<PaymentHistoryItem>
                  data={paginatedHistory}
                  keyExtractor={(h) => String(h.paymentId)}
                  columns={[
                    {
                      header: 'Reference',
                      isSticky: true,
                      className: 'font-mono text-foreground font-semibold',
                      accessor: (h) => h.transactionReference,
                    },
                    {
                      header: 'Date',
                      className: 'text-muted-foreground',
                      accessor: (h) => formatDate(h.paymentDate),
                    },
                    {
                      header: 'Method',
                      className: 'font-semibold text-foreground',
                      accessor: (h) => h.paymentMethod,
                    },
                    {
                      header: 'Amount Paid',
                      className: 'font-mono font-bold text-emerald-600 dark:text-[#3DBE8B]',
                      accessor: (h) => formatINR(h.amountPaid),
                    },
                    {
                      header: 'Penalty Paid',
                      className: 'font-mono text-muted-foreground',
                      accessor: (h) => formatINR(h.penaltyAmount),
                    },
                  ]}
                  renderCard={(h) => (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-foreground">
                          {h.transactionReference}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-secondary text-secondary-foreground">
                          {h.paymentMethod}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-secondary/30 border border-border/70">
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Date</span>
                          <span className="font-medium text-foreground">{formatDate(h.paymentDate)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase font-medium">Penalty Paid</span>
                          <span className="font-mono text-muted-foreground">{formatINR(h.penaltyAmount)}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-muted-foreground uppercase font-medium">Settled Amount</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-[#3DBE8B] text-sm">
                          {formatINR(h.amountPaid)}
                        </span>
                      </div>
                    </div>
                  )}
                />
              )}

              {/* Settlement History Pagination Controls */}
              {totalHistoryPages > 1 && (
                <div className="flex items-center justify-between p-4 border border-border rounded-xl bg-card shadow-xs">
                  <span className="text-xs text-muted-foreground">
                    Showing <strong className="text-foreground">{currentHistoryPage * historyPageSize + 1}</strong> to{' '}
                    <strong className="text-foreground">
                      {Math.min((currentHistoryPage + 1) * historyPageSize, history.length)}
                    </strong>{' '}
                    of <strong className="text-foreground">{history.length}</strong> transactions
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentHistoryPage === 0}
                      onClick={() => setHistoryPage((p) => Math.max(0, p - 1))}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Prev</span>
                    </button>
                    <span className="text-xs font-medium text-muted-foreground px-2">
                      Page {currentHistoryPage + 1} of {totalHistoryPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentHistoryPage >= totalHistoryPages - 1}
                      onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages - 1, p + 1))}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Sticky Bottom Selection Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-4 sm:bottom-6 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 sm:w-full sm:max-w-xl pb-[env(safe-area-inset-bottom,0px)]"
          >
            <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 backdrop-blur-md">
              <div className="flex items-center justify-between sm:block">
                <span className="text-[11px] text-slate-400 block font-medium">
                  {selectedIds.length} Installment{selectedIds.length > 1 ? 's' : ''} Selected
                </span>
                <div className="text-lg sm:text-xl font-bold font-mono text-white">
                  {formatINR(totalSelectedDue)}
                </div>
              </div>

              <div className="flex items-center gap-2 justify-end">
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition cursor-pointer"
                >
                  Clear
                </button>
                <button
                  onClick={openPaymentModal}
                  className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-white text-xs font-bold shadow-md shadow-teal-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Pay Now</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Payment Confirmation Modal */}
      <AnimatePresence>
        {paymentModalOpen && (
          <div
            onClick={() => setPaymentModalOpen(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs cursor-pointer"
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              variants={motionEnabled ? scaleIn : undefined}
              initial={motionEnabled ? 'hidden' : false}
              animate={motionEnabled ? 'visible' : undefined}
              exit={motionEnabled ? 'exit' : undefined}
              transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
              className="bg-card/95 backdrop-blur-xl border border-border rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 max-w-md w-full shadow-2xl space-y-4 cursor-default max-h-[90dvh] flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
                <h3 className="font-display font-bold text-foreground text-base">Confirm Payment Method</h3>
                <button
                  onClick={() => setPaymentModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-4 pr-1">
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-foreground">Select Payment Channel</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['UPI', 'CARD', 'NET_BANKING'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                          paymentMethod === method
                            ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                            : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>{method}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-secondary/40 border border-border text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Installments Count:</span>
                    <span className="font-semibold text-foreground">{selectedIds.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Settlement Due:</span>
                    <span className="font-mono font-bold text-foreground">{formatINR(totalSelectedDue)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border shrink-0">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border hover:bg-accent text-xs font-semibold text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingPayment}
                  onClick={handleExecutePayment}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submittingPayment ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Locking & Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>Authorize Payment</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
