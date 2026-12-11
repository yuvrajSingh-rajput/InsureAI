import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import api from '../lib/api';
import { DashboardSummary, MyPolicy, PolicyDetail, PolicyInstallmentDetail } from '../types';
import { formatINR, formatDate, formatTerm } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  Shield,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Loader2,
  Check,
  X,
} from 'lucide-react';
import { EmptyPoliciesIllustration } from '../components/illustrations/EmptyStates';
import { ResponsiveTable, Column } from '../components/ResponsiveTable';
import { PaymentHealthDonut } from '../components/ui/PaymentHealthDonut';
import { ErrorState } from '../components/ui/ErrorState';
import { toast } from '../components/ui/Toast';
import {
  AnimatedCard,
  CountUp,
  SPRINGS,
  Skeleton,
  StaggerList,
  createStaggerContainer,
  fadeIn,
  fadeUp,
  scaleIn,
  slideInRight,
  useMotionEnabled,
} from '../lib/motion';

function getDueUrgency(dueDateStr: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDateStr}T00:00:00`);
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      countdown: overdueDays === 1 ? '1 day overdue' : `${overdueDays} days overdue`,
      badgeClass:
        'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30 shadow-[0_0_16px_-4px_rgba(244,63,94,0.35)]',
      dotClass: 'bg-rose-500',
    };
  }
  if (diffDays === 0) {
    return {
      countdown: 'due today',
      badgeClass:
        'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30 shadow-[0_0_16px_-4px_rgba(244,63,94,0.3)]',
      dotClass: 'bg-rose-500',
    };
  }
  if (diffDays <= 7) {
    return {
      countdown: diffDays === 1 ? 'in 1 day' : `in ${diffDays} days`,
      badgeClass:
        'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/30 shadow-[0_0_16px_-4px_rgba(245,158,11,0.3)]',
      dotClass: 'bg-amber-500',
    };
  }
  return {
    countdown: `in ${diffDays} days`,
    badgeClass:
      'bg-teal-500/10 text-teal-600 dark:bg-[#2FB5A3]/14 dark:text-[#2FB5A3] border-teal-500/25 dark:border-[#2FB5A3]/30',
    dotClass: 'bg-teal-500',
  };
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const motionEnabled = useMotionEnabled();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [policies, setPolicies] = useState<MyPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [policyPage, setPolicyPage] = useState(0);
  const policyPageSize = 5;

  // Quick-Pay state for Scheduled Installment CTA
  const [quickPayOpen, setQuickPayOpen] = useState(false);
  const [loadingInstallment, setLoadingInstallment] = useState(false);
  const [targetInstallment, setTargetInstallment] = useState<PolicyInstallmentDetail | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NET_BANKING'>('UPI');
  const [payState, setPayState] = useState<'idle' | 'loading' | 'success'>('idle');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, polRes] = await Promise.all([
        api.get<DashboardSummary>('/dashboard/summary'),
        api.get<MyPolicy[]>('/policies/mine'),
      ]);
      setSummary(sumRes.data);
      setPolicies(polRes.data);
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Could not reach the InsureAI backend to synchronize your portfolio summary.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!quickPayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && payState !== 'loading') {
        setQuickPayOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickPayOpen, payState]);

  const handleOpenQuickPay = async () => {
    if (!summary?.nextDue) return;
    setPayState('idle');
    setQuickPayOpen(true);
    setLoadingInstallment(true);
    setTargetInstallment(null);
    try {
      const res = await api.get<PolicyDetail>(`/policies/${summary.nextDue.policyNumber}`);
      const payable =
        res.data.installments.find((i) => i.payable && i.outstandingAmount > 0) ||
        res.data.installments.find((i) => i.outstandingAmount > 0) ||
        null;
      setTargetInstallment(payable);
    } catch {
      toast.error('Could not load installment details. Opening schedule view instead.');
      setQuickPayOpen(false);
    } finally {
      setLoadingInstallment(false);
    }
  };

  const handleConfirmQuickPay = async () => {
    if (!summary?.nextDue || !targetInstallment) return;
    setPayState('loading');
    try {
      await api.post(`/policies/${summary.nextDue.policyNumber}/payments`, {
        paymentMethod,
        payments: [
          {
            installmentId: targetInstallment.installmentId,
            amount: targetInstallment.outstandingAmount,
          },
        ],
      });
      setPayState('success');
      if (motionEnabled) {
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.65 },
          colors: ['#2FB5A3', '#3DBE8B', '#8E96F0'],
        });
      }
      toast.success(
        `Installment #${targetInstallment.installmentNumber} paid (${formatINR(targetInstallment.outstandingAmount)})`
      );
      setTimeout(async () => {
        setQuickPayOpen(false);
        setPayState('idle');
        await fetchData();
      }, 1100);
    } catch (err: any) {
      setPayState('idle');
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'Payment could not be completed');
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
        {/* Hero Skeleton */}
        <div className="rounded-2xl border border-border bg-card/80 p-6 lg:p-8 flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-3 max-w-xl flex-1">
            <Skeleton className="h-6 w-48" rounded="full" />
            <Skeleton className="h-9 w-72 sm:w-96" />
            <Skeleton className="h-4 w-80" />
          </div>
          <div className="flex items-center gap-3 self-start md:self-center">
            <Skeleton className="h-10 w-32" rounded="xl" />
            <Skeleton className="h-10 w-28" rounded="xl" />
          </div>
        </div>

        {/* 4 Equal KPI Card Skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="p-5 rounded-2xl border border-border bg-card/80 flex flex-col justify-between min-h-[144px]">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-8 w-8" rounded="lg" />
              </div>
              <div className="space-y-2 mt-4">
                <Skeleton className="h-8 w-36" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          ))}
        </div>

        {/* Donut & Next Installment Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl border border-border bg-card/80 lg:col-span-1 flex flex-col justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-52" />
            </div>
            <div className="h-44 my-4 flex items-center justify-center">
              <Skeleton className="h-36 w-36" rounded="full" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/60">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-card/80 lg:col-span-2 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-6 w-56" />
              </div>
              <Skeleton className="h-7 w-36" rounded="full" />
            </div>
            <Skeleton className="h-24 w-full my-6" rounded="xl" />
            <div className="flex justify-between pt-3 border-t border-border/60">
              <Skeleton className="h-3.5 w-64" />
              <Skeleton className="h-3.5 w-36" />
            </div>
          </div>
        </div>

        {/* Policies Table Skeleton */}
        <div className="rounded-2xl border border-border bg-card/80 overflow-hidden">
          <div className="p-6 border-b border-border flex justify-between items-center">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3.5 w-64" />
            </div>
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-12 w-full" rounded="xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Dashboard Unavailable"
        message={error}
        onRetry={fetchData}
        retryLabel="Reload Dashboard"
      />
    );
  }

  const overdueCount = summary?.overdueInstallments || 0;
  const dueUrgency = summary?.nextDue ? getDueUrgency(summary.nextDue.dueDate) : null;

  const policyColumns: Column<MyPolicy>[] = [
    {
      id: 'policyNumber',
      header: 'Policy ID',
      isSticky: true,
      sortable: true,
      sortValue: (p) => p.policyNumber,
      headerClassName: 'min-w-[144px]',
      className: 'font-mono font-tabular font-semibold text-primary whitespace-nowrap min-w-[144px]',
      cell: (p) => (
        <Link to={`/payments?policy=${p.policyNumber}`} className="hover:underline whitespace-nowrap">
          {p.policyNumber}
        </Link>
      ),
    },
    {
      id: 'policyName',
      header: 'Policy Name',
      sortable: true,
      sortValue: (p) => p.policyName,
      className: 'font-semibold text-foreground whitespace-nowrap',
      cell: (p) => p.policyName,
    },
    {
      id: 'policyType',
      header: 'Type',
      sortable: true,
      sortValue: (p) => p.policyType,
      cell: (p) => <StatusBadge status={p.policyType} />,
    },
    {
      id: 'termMonths',
      header: 'Term',
      sortable: true,
      sortValue: (p) => p.termMonths,
      className: 'text-muted-foreground font-medium whitespace-nowrap',
      cell: (p) => p.termLabel || formatTerm(p.termMonths),
    },
    {
      id: 'startDate',
      header: 'Start Date',
      sortable: true,
      sortValue: (p) => p.startDate,
      className: 'text-muted-foreground whitespace-nowrap font-tabular',
      cell: (p) => formatDate(p.startDate),
    },
    {
      id: 'maturityDate',
      header: 'Maturity Date',
      sortable: true,
      sortValue: (p) => p.maturityDate,
      className: 'text-muted-foreground whitespace-nowrap font-tabular',
      cell: (p) => formatDate(p.maturityDate),
    },
    {
      id: 'premiumFrequency',
      header: 'Frequency',
      className: 'text-muted-foreground font-medium whitespace-nowrap',
      cell: (p) => p.premiumFrequency,
    },
    {
      id: 'premiumAmount',
      header: 'Premium Amount',
      sortable: true,
      sortValue: (p) => Number(p.premiumAmount) || 0,
      className: 'font-mono font-tabular text-foreground font-medium whitespace-nowrap',
      cell: (p) => formatINR(p.premiumAmount),
    },
    {
      id: 'sumInsured',
      header: 'Sum Insured',
      sortable: true,
      sortValue: (p) => Number(p.sumInsured) || 0,
      className: 'font-mono font-tabular font-semibold text-foreground whitespace-nowrap',
      cell: (p) => formatINR(p.sumInsured),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (p) => <StatusBadge status={p.status} />,
    },
    {
      id: 'action',
      header: 'Action',
      headerClassName: 'text-right',
      className: 'text-right whitespace-nowrap',
      cell: (p) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link
            to={`/claims/new?policy=${p.policyNumber}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-amber-500/10 hover:border-amber-500/40 hover:-translate-y-0.5 text-[11px] font-semibold text-foreground transition-all duration-150 shadow-xs"
            title="File a claim on this policy"
          >
            <ShieldAlert className="h-3 w-3 text-amber-600 dark:text-amber-400" />
            <span className="hidden xl:inline">Claim</span>
          </Link>
          <Link
            to={`/payments?policy=${p.policyNumber}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border hover:bg-primary/10 hover:border-primary/50 hover:text-primary hover:-translate-y-0.5 text-[11px] font-semibold text-foreground transition-all duration-150 shadow-xs"
          >
            <CreditCard className="h-3.5 w-3.5 text-primary" />
            <span>Schedule</span>
          </Link>
        </div>
      ),
    },
  ];

  const renderPolicyCard = (p: MyPolicy) => (
    <div key={p.policyNumber} className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3 hover:border-primary/30 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono font-tabular text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded whitespace-nowrap">
              {p.policyNumber}
            </span>
            <StatusBadge status={p.policyType} />
          </div>
          <h4 className="font-semibold text-foreground text-sm mt-1 truncate">{p.policyName}</h4>
        </div>
        <StatusBadge status={p.status} />
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/70">
        <div className="p-2 rounded-lg bg-secondary/30 min-w-0">
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Sum Insured</span>
          <span className="font-mono font-tabular font-bold text-foreground block mt-0.5 truncate">{formatINR(p.sumInsured)}</span>
        </div>
        <div className="p-2 rounded-lg bg-secondary/30 min-w-0">
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Installment</span>
          <span className="font-mono font-tabular font-bold text-foreground block mt-0.5 truncate">
            {formatINR(p.premiumAmount)} ({p.premiumFrequency})
          </span>
        </div>
        <div className="p-2 rounded-lg bg-secondary/30 min-w-0">
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Term</span>
          <span className="font-medium text-foreground block mt-0.5 truncate">{p.termLabel || formatTerm(p.termMonths)}</span>
        </div>
        <div className="p-2 rounded-lg bg-secondary/30 min-w-0">
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Maturity</span>
          <span className="font-medium text-foreground block mt-0.5 truncate">{formatDate(p.maturityDate)}</span>
        </div>
      </div>

      <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs">
        <span className="text-muted-foreground text-[11px]">Start: {formatDate(p.startDate)}</span>
        <div className="flex items-center gap-1.5">
          <Link
            to={`/claims/new?policy=${p.policyNumber}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-[11px] font-semibold text-foreground shadow-xs transition"
          >
            <ShieldAlert className="h-3 w-3 text-amber-600 dark:text-amber-400" />
            <span>Claim</span>
          </Link>
          <Link
            to={`/payments?policy=${p.policyNumber}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition"
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Schedule</span>
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Welcome Hero Banner with Ambient Aurora & Dot Grid */}
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/90 backdrop-blur-md p-6 lg:p-8 shadow-card gradient-border">
        {/* Faint Dot Pattern */}
        <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-45 dark:opacity-35 pointer-events-none" />
        {/* GPU-only Animated Aurora Mesh Blobs (desktop renders 2, mobile keeps 1) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-teal-500/15 dark:bg-teal-400/15 blur-3xl ${
            motionEnabled ? 'animate-aurora-1' : ''
          }`}
        />
        <div
          aria-hidden="true"
          className={`hidden sm:block pointer-events-none absolute -bottom-24 right-48 h-64 w-64 rounded-full bg-indigo-500/15 dark:bg-indigo-400/12 blur-3xl ${
            motionEnabled ? 'animate-aurora-2' : ''
          }`}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <motion.div
            variants={motionEnabled ? createStaggerContainer(0.06, 0.02) : undefined}
            initial={motionEnabled ? 'hidden' : false}
            animate={motionEnabled ? 'visible' : undefined}
            className="space-y-1.5 max-w-xl"
          >
            <motion.div
              variants={motionEnabled ? fadeUp : undefined}
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-semibold text-primary"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Healthcare Portfolio Overview</span>
            </motion.div>
            <motion.h1
              variants={motionEnabled ? fadeUp : undefined}
              className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-foreground"
            >
              {getGreeting()},{' '}
              <span className="bg-gradient-to-r from-foreground via-foreground to-teal-500 dark:to-teal-300 bg-clip-text text-transparent">
                {user?.fullName || 'Policyholder'}!
              </span>
            </motion.h1>
            <motion.p
              variants={motionEnabled ? fadeUp : undefined}
              className="text-sm text-muted-foreground leading-relaxed"
            >
              You have <span className="font-semibold text-foreground">{summary?.activePolicies || 0} active policies</span> with all schedules and penalty grace periods synchronized.
            </motion.p>
          </motion.div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/products"
              className="px-4 py-2.5 rounded-xl bg-card/90 backdrop-blur-sm border border-border hover:bg-accent hover:border-primary/40 hover:-translate-y-0.5 text-xs font-semibold text-foreground transition-all duration-150 shadow-xs flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <span>Explore Catalog</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-transform duration-150" />
            </Link>
            <Link
              to="/recommendations"
              className={`px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 via-teal-500 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 hover:-translate-y-0.5 active:scale-[0.97] text-white text-xs font-semibold flex items-center gap-2 shadow-glow-teal transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                motionEnabled ? 'btn-shine' : ''
              }`}
            >
              <Sparkles className={`h-3.5 w-3.5 ${motionEnabled ? 'animate-pulse' : ''}`} />
              <span>AI Advisor</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Equal-Height KPI Cards with Spotlight & CountUp */}
      <StaggerList staggerDelay={0.08} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {/* KPI 1: Active Policies */}
        <AnimatedCard
          spotlight
          liftY={-4}
          className="p-5 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-card hover:shadow-glow-teal hover:border-teal-500/45 transition-all duration-200 flex flex-col justify-between min-h-[144px]"
        >
          <div className="flex items-center justify-between gap-2 relative z-10">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Active Policies</span>
            <div className="h-9 w-9 rounded-xl bg-teal-500/10 text-teal-600 dark:bg-[#2FB5A3]/14 dark:text-[#2FB5A3] flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6 shrink-0">
              <Shield className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 relative z-10">
            <div className="text-2xl sm:text-[1.7rem] font-display font-bold font-tabular text-foreground leading-none tracking-tight">
              <CountUp value={summary?.activePolicies || 0} duration={1200} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">In active coverage</p>
          </div>
        </AnimatedCard>

        {/* KPI 2: Total Sum Insured */}
        <AnimatedCard
          spotlight
          liftY={-4}
          className="p-5 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-card hover:shadow-glow-teal hover:border-teal-500/45 transition-all duration-200 flex flex-col justify-between min-h-[144px]"
        >
          <div className="flex items-center justify-between gap-2 relative z-10">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Sum Insured</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-[#3DBE8B]/14 dark:text-[#3DBE8B] flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6 shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 relative z-10">
            <div className="text-2xl sm:text-[1.7rem] font-display font-bold font-tabular text-foreground leading-none tracking-tight truncate">
              <CountUp value={Number(summary?.totalSumInsured) || 0} format="currency" duration={1200} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">Cumulative protection</p>
          </div>
        </AnimatedCard>

        {/* KPI 3: Premium Disbursed */}
        <AnimatedCard
          spotlight
          liftY={-4}
          className="p-5 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-card hover:shadow-glow-teal hover:border-teal-500/45 transition-all duration-200 flex flex-col justify-between min-h-[144px]"
        >
          <div className="flex items-center justify-between gap-2 relative z-10">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Premium Disbursed</span>
            <div className="h-9 w-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-[#8E96F0]/14 dark:text-[#8E96F0] flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:rotate-6 shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 relative z-10">
            <div className="text-2xl sm:text-[1.7rem] font-display font-bold font-tabular text-foreground leading-none tracking-tight truncate">
              <CountUp value={Number(summary?.totalPremiumPaid) || 0} format="currency" duration={1200} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">Total installments settled</p>
          </div>
        </AnimatedCard>

        {/* KPI 4: Overdue Dues */}
        <AnimatedCard
          spotlight
          liftY={-4}
          className={`p-5 rounded-2xl border backdrop-blur-md shadow-card transition-all duration-200 flex flex-col justify-between min-h-[144px] ${
            overdueCount > 0
              ? 'bg-rose-50/70 border-rose-300/80 dark:bg-rose-950/25 dark:border-rose-800/60 hover:border-rose-500/60'
              : 'bg-card/90 border-border hover:border-teal-500/45 hover:shadow-glow-teal'
          }`}
        >
          <div className="flex items-center justify-between gap-2 relative z-10">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Overdue Dues</span>
            {overdueCount > 0 ? (
              <motion.div
                animate={motionEnabled ? { scale: [1, 1.1, 1] } : undefined}
                transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
                className="h-9 w-9 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0"
              >
                <AlertTriangle className="h-4 w-4" />
              </motion.div>
            ) : (
              <motion.div
                initial={motionEnabled ? { scale: 0.85, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRINGS.snappy}
                className="h-9 w-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center transition-transform duration-200 group-hover:scale-110 shrink-0"
              >
                <CheckCircle2 className="h-4 w-4" />
              </motion.div>
            )}
          </div>
          <div className="mt-4 relative z-10">
            <div
              className={`text-2xl sm:text-[1.7rem] font-display font-bold font-tabular leading-none tracking-tight ${
                overdueCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
              }`}
            >
              <CountUp value={overdueCount} duration={1000} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {overdueCount > 0 ? 'Action required immediately' : 'All installments on track'}
            </p>
          </div>
        </AnimatedCard>
      </StaggerList>

      {/* Middle Row: Payment Health Donut & Scheduled Installment Action Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Health Donut */}
        <motion.div
          variants={motionEnabled ? fadeUp : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          className="p-6 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-card hover:border-primary/30 transition-colors lg:col-span-1 flex flex-col justify-between"
        >
          <div>
            <h3 className="font-display font-semibold text-foreground text-sm">Premium Payment Health</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Disbursed vs pending schedule commitment</p>
          </div>

          <PaymentHealthDonut
            paid={Number(summary?.totalPremiumPaid) || 0}
            remaining={Number(summary?.totalPremiumRemaining) || 0}
          />

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/70 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-3 w-3 rounded-full bg-emerald-500 dark:bg-[#3DBE8B] shrink-0" />
              <div className="truncate">
                <span className="text-muted-foreground block text-[10px]">Paid</span>
                <span className="font-semibold text-foreground font-mono font-tabular">
                  <CountUp value={Number(summary?.totalPremiumPaid) || 0} format="currency" duration={1200} />
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-3 w-3 rounded-full bg-indigo-500 dark:bg-[#8E96F0] shrink-0" />
              <div className="truncate">
                <span className="text-muted-foreground block text-[10px]">Remaining</span>
                <span className="font-semibold text-foreground font-mono font-tabular">
                  <CountUp value={Number(summary?.totalPremiumRemaining) || 0} format="currency" duration={1200} />
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Next Due & Quick-Pay Action Panel */}
        <motion.div
          variants={motionEnabled ? slideInRight : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          className="p-6 rounded-2xl border border-border bg-card/90 dark:bg-gradient-to-br dark:from-[#161B22]/95 dark:to-[#152126]/95 backdrop-blur-md shadow-card hover:border-primary/30 transition-colors lg:col-span-2 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-primary uppercase tracking-wider">Scheduled Installment</span>
              <h3 className="text-lg font-display font-bold text-foreground mt-1">Upcoming Due Date Action</h3>
            </div>
            {summary?.nextDue && dueUrgency && (
              <span
                className={`px-3 py-1 rounded-full border text-xs font-semibold flex items-center gap-2 ${dueUrgency.badgeClass}`}
              >
                <span className="relative flex h-2 w-2">
                  {motionEnabled && (
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dueUrgency.dotClass}`} />
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${dueUrgency.dotClass}`} />
                </span>
                <Calendar className="h-3.5 w-3.5" />
                <span>
                  Due {formatDate(summary.nextDue.dueDate)} · <span className="font-bold">{dueUrgency.countdown}</span>
                </span>
              </span>
            )}
          </div>

          {summary?.nextDue ? (
            <div className="my-6 p-5 rounded-xl bg-secondary/40 border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-muted-foreground block">Next Installment Amount</span>
                <div className="text-2xl font-bold font-mono font-tabular text-foreground mt-0.5">
                  <CountUp value={Number(summary.nextDue.amountDue) || 0} format="currency" duration={1200} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Policy: <span className="font-mono font-semibold text-foreground">{summary.nextDue.policyNumber}</span> · Pay before{' '}
                  {(() => {
                    try {
                      const d = new Date(summary.nextDue.dueDate);
                      d.setDate(d.getDate() + 30);
                      return `the grace period ends on ${formatDate(d.toISOString().split('T')[0])}`;
                    } catch {
                      return 'the grace period ends';
                    }
                  })()}{' '}
                  to avoid a 10% late fee.
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={motionEnabled ? { y: -2 } : undefined}
                whileTap={motionEnabled ? { scale: 0.97 } : undefined}
                onClick={handleOpenQuickPay}
                className={`px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-glow-teal transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                  motionEnabled ? 'btn-shine' : ''
                }`}
              >
                <CreditCard className="h-4 w-4" />
                <span>Pay Installment Now</span>
              </motion.button>
            </div>
          ) : (
            <div className="my-6 p-5 rounded-xl bg-secondary/30 border border-border text-center text-xs text-muted-foreground">
              No pending installments due at this moment. You are completely up to date!
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-3 border-t border-border/70">
            <span>Deterministic Penalty Calculation: 0.05% / day after grace period</span>
            <Link
              to={summary?.nextDue ? `/payments?policy=${summary.nextDue.policyNumber}` : '/payments'}
              className="text-primary hover:underline font-semibold flex items-center gap-1 group"
            >
              <span>View full payment schedule</span>
              <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>
      </div>

      {/* My Registered Policies Table */}
      <div className="rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-card overflow-hidden">
        <div className="p-6 border-b border-border flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-semibold text-foreground text-base">My Registered Policies</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Active coverage contracts and maturity milestones</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/claims/new"
              className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>File a Claim</span>
            </Link>
            <Link
              to="/products"
              className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 group"
            >
              <span>Register New</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {policies.length === 0 ? (
          <div className="p-10 text-center">
            <div className={motionEnabled ? 'animate-float-gentle inline-block' : 'inline-block'}>
              <EmptyPoliciesIllustration />
            </div>
            <h4 className="font-display font-bold text-foreground text-base mt-2">No Active Policies Found</h4>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              You do not have any registered insurance policies yet. Browse our verified catalog or consult our AI Policy Advisor to get protected today.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm transition"
              >
                <span>Browse Available Products</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/recommendations"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold border border-border transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>Get AI Recommendations</span>
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <ResponsiveTable<MyPolicy>
              data={policies.slice(policyPage * policyPageSize, (policyPage + 1) * policyPageSize)}
              columns={policyColumns}
              keyExtractor={(p) => p.policyNumber}
              renderCard={renderPolicyCard}
            />

            {policies.length > policyPageSize && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-border bg-card">
                <span className="text-xs text-muted-foreground">
                  Showing <strong className="text-foreground">{policyPage * policyPageSize + 1}</strong> to{' '}
                  <strong className="text-foreground">
                    {Math.min((policyPage + 1) * policyPageSize, policies.length)}
                  </strong>{' '}
                  of <strong className="text-foreground">{policies.length}</strong> policies
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={policyPage === 0}
                    onClick={() => setPolicyPage((p) => Math.max(0, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="text-xs font-medium text-muted-foreground px-2">
                    Page {policyPage + 1} of {Math.ceil(policies.length / policyPageSize)}
                  </span>
                  <button
                    type="button"
                    disabled={policyPage >= Math.ceil(policies.length / policyPageSize) - 1}
                    onClick={() => setPolicyPage((p) => p + 1)}
                    className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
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

      {/* Quick-Pay Spring Modal for Scheduled Installment */}
      <AnimatePresence>
        {quickPayOpen && summary?.nextDue && (
          <motion.div
            variants={motionEnabled ? fadeIn : undefined}
            initial={motionEnabled ? 'hidden' : false}
            animate={motionEnabled ? 'visible' : undefined}
            exit={motionEnabled ? 'exit' : undefined}
            onClick={() => payState !== 'loading' && setQuickPayOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              variants={motionEnabled ? scaleIn : undefined}
              initial={motionEnabled ? 'hidden' : false}
              animate={motionEnabled ? 'visible' : undefined}
              exit={motionEnabled ? 'exit' : undefined}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
            >
              <div className="p-5 border-b border-border flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">Quick Installment Payment</span>
                  <h4 className="text-base font-display font-bold text-foreground mt-0.5 font-mono">
                    {summary.nextDue.policyNumber}
                  </h4>
                </div>
                <button
                  type="button"
                  disabled={payState === 'loading'}
                  onClick={() => setQuickPayOpen(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                  aria-label="Close payment modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {loadingInstallment ? (
                  <div className="space-y-3 py-4">
                    <Skeleton className="h-14 w-full" rounded="xl" />
                    <Skeleton className="h-10 w-full" rounded="xl" />
                  </div>
                ) : targetInstallment ? (
                  <>
                    <div className="p-4 rounded-xl bg-secondary/40 border border-border flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-muted-foreground block">
                          Installment #{targetInstallment.installmentNumber} · Due {formatDate(targetInstallment.dueDate)}
                        </span>
                        <span className="text-xl font-bold font-mono font-tabular text-foreground mt-0.5 block">
                          {formatINR(targetInstallment.outstandingAmount)}
                        </span>
                      </div>
                      <StatusBadge status={targetInstallment.effectiveStatus} />
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-foreground block mb-2">Payment Method</span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['UPI', 'CARD', 'NET_BANKING'] as const).map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className={`relative py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                              paymentMethod === method
                                ? 'border-primary text-primary bg-primary/10'
                                : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                            }`}
                          >
                            {method.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-3">
                      <Link
                        to={`/payments?policy=${summary.nextDue.policyNumber}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Open full schedule
                      </Link>
                      <motion.button
                        type="button"
                        disabled={payState !== 'idle'}
                        whileHover={payState === 'idle' && motionEnabled ? { y: -1 } : undefined}
                        whileTap={payState === 'idle' && motionEnabled ? { scale: 0.97 } : undefined}
                        onClick={handleConfirmQuickPay}
                        className={`px-5 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 transition-all cursor-pointer min-w-[160px] justify-center ${
                          payState === 'success'
                            ? 'bg-emerald-500 shadow-glow-teal'
                            : 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 shadow-glow-teal btn-shine'
                        } disabled:opacity-80`}
                      >
                        {payState === 'loading' ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Processing...</span>
                          </>
                        ) : payState === 'success' ? (
                          <>
                            <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={SPRINGS.snappy}>
                              <Check className="h-4 w-4" />
                            </motion.span>
                            <span>Payment Settled!</span>
                          </>
                        ) : (
                          <>
                            <CreditCard className="h-4 w-4" />
                            <span>Confirm & Pay</span>
                          </>
                        )}
                      </motion.button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    No payable installment remaining for this policy.
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
