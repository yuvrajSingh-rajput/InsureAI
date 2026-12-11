import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api from '../lib/api';
import { ClaimSummaryItem, ClaimDecisionRequest, ClaimDecisionResponse } from '../types';
import { formatINR, formatDate } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { ResponsiveTable, Column } from '../components/ResponsiveTable';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/ui/Toast';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  X,
  Check,
  User,
  Filter
} from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { EmptyPoliciesIllustration } from '../components/illustrations/EmptyStates';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Skeleton } from '../lib/motion';

export const ClaimsReviewPage: React.FC = () => {
  const { isAgent } = useAuth();

  // If not agent, redirect to customer claims
  if (!isAgent) {
    return <Navigate to="/claims" replace />;
  }

  const [claims, setClaims] = useState<ClaimSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Adjudication Dialog State
  const [activeClaim, setActiveClaim] = useState<ClaimSummaryItem | null>(null);
  const [decisionAction, setDecisionAction] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [decisionReason, setDecisionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const fetchPendingClaims = async () => {
    setLoading(true);
    setError(null);
    try {
      // First try /claims/pending-review, fallback to /claims?status=PENDING_REVIEW
      let data: ClaimSummaryItem[] = [];
      try {
        const res = await api.get<ClaimSummaryItem[]>('/claims/pending-review');
        data = res.data;
      } catch (err: any) {
        if (err.response?.status === 404) {
          const res2 = await api.get<ClaimSummaryItem[]>('/claims?status=PENDING_REVIEW');
          data = res2.data;
        } else {
          throw err;
        }
      }
      setClaims(data);
    } catch (err: any) {
      console.error('Failed to fetch pending review claims:', err);
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Failed to load claims pending review.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingClaims();
  }, []);

  const totalPages = Math.ceil(claims.length / pageSize) || 1;
  const paginatedClaims = claims.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const openDecisionDialog = (claim: ClaimSummaryItem, action: 'APPROVED' | 'REJECTED') => {
    setActiveClaim(claim);
    setDecisionAction(action);
    setDecisionReason('');
    setDecisionError(null);
  };

  const handleExecuteDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClaim) return;
    if (!decisionReason.trim()) {
      setDecisionError('A decision reason is mandatory.');
      return;
    }

    setSubmittingDecision(true);
    setDecisionError(null);

    try {
      const payload: ClaimDecisionRequest = {
        finalStatus: decisionAction,
        decisionReasons: decisionReason.trim(),
      };

      const res = await api.post<ClaimDecisionResponse>(`/claims/${activeClaim.claimNumber}/decision`, payload);

      toast.success(
        `Claim ${activeClaim.claimNumber} marked as ${decisionAction}.`,
        { title: 'Decision Recorded' }
      );
      setActiveClaim(null);
      fetchPendingClaims();
    } catch (err: any) {
      console.error('Adjudication execution error:', err);
      // Friendly handling of 422 business rejection reasons from server re-check
      const detailMsg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Approval blocked: deterministic criteria failed upon live re-evaluation.';
      setDecisionError(detailMsg);
    } finally {
      setSubmittingDecision(false);
    }
  };

  const columns: Column<ClaimSummaryItem>[] = [
    {
      id: 'claimNumber',
      header: 'Claim Identifier',
      isSticky: true,
      className: 'font-mono font-bold text-primary',
      mobilePriority: 'title',
      accessor: (c) => (
        <Link to={`/claims/${c.claimNumber}`} className="hover:underline flex items-center gap-1.5">
          <span>{c.claimNumber}</span>
        </Link>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      className: 'font-medium text-foreground',
      mobilePriority: 'metric',
      mobileLabel: 'Customer',
      accessor: (c) => (
        <div>
          <span className="font-semibold block">{c.customerName || `CUST-${c.customerId || '—'}`}</span>
          {c.customerId && <span className="text-[10px] text-muted-foreground font-mono">CUST-{c.customerId}</span>}
        </div>
      ),
    },
    {
      id: 'policyNumber',
      header: 'Policy Reference',
      className: 'font-mono text-muted-foreground',
      mobilePriority: 'metric',
      accessor: (c) => (
        <div>
          <Link to={`/payments?policy=${c.policyNumber}`} className="hover:underline font-semibold text-foreground">
            {c.policyNumber}
          </Link>
          <span className="block text-[10px] text-muted-foreground truncate">{c.policyName}</span>
        </div>
      ),
    },
    {
      id: 'claimDate',
      header: 'Claim Date',
      className: 'text-muted-foreground',
      mobilePriority: 'metric',
      accessor: (c) => formatDate(c.claimDate),
    },
    {
      id: 'claimAmount',
      header: 'Claim Amount',
      className: 'font-mono font-bold text-foreground',
      mobilePriority: 'metric',
      accessor: (c) => formatINR(c.claimAmount),
    },
    {
      id: 'documentStatus',
      header: 'Documents',
      mobilePriority: 'badge',
      accessor: (c) => <StatusBadge status={c.documentStatus} />,
    },
    {
      id: 'action',
      header: 'Adjudication',
      headerClassName: 'text-right',
      className: 'text-right',
      mobilePriority: 'action',
      accessor: (c) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openDecisionDialog(c, 'REJECTED')}
            className="px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-[11px] font-bold shadow-xs transition cursor-pointer"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => openDecisionDialog(c, 'APPROVED')}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition cursor-pointer"
          >
            Approve
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-semibold uppercase tracking-wider">
            <ClipboardCheck className="h-4 w-4" />
            <span>Processing User Adjudication Desk</span>
          </div>
          <h1 className="text-2xl font-extrabold font-display text-foreground tracking-tight mt-1">
            Claims Review Queue
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Evaluate claims currently in PENDING_REVIEW status. Approving validates coverage and policy status in real time.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="px-3 py-1 rounded-xl bg-indigo-50 dark:bg-[#8E96F0]/14 border border-indigo-200 dark:border-[#8E96F0]/25 text-indigo-700 dark:text-[#8E96F0] text-xs font-semibold">
            {claims.length} {claims.length === 1 ? 'Claim' : 'Claims'} Pending
          </span>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <ErrorState title="Review Queue Error" message={error} onRetry={fetchPendingClaims} />
      )}

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-14 w-full" rounded="2xl" />
          <Skeleton className="h-64 w-full" rounded="2xl" />
        </div>
      ) : claims.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/85 shadow-card max-w-lg mx-auto">
          <EmptyState
            illustration={<EmptyPoliciesIllustration />}
            title="Review Queue Empty"
            description="All submitted claims have been processed and settled. New submissions in PENDING_REVIEW will appear here automatically."
          />
        </div>
      ) : (
        <div className="space-y-4">
          <ResponsiveTable<ClaimSummaryItem>
            data={paginatedClaims}
            columns={columns}
            keyExtractor={(item) => item.claimNumber}
          />

          {/* Pagination */}
          {claims.length > pageSize && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-2 text-xs text-muted-foreground">
              <span className="text-[11px]">
                Showing {currentPage * pageSize + 1} to{' '}
                {Math.min((currentPage + 1) * pageSize, claims.length)} of {claims.length} claims
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition shadow-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold text-foreground px-2">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage >= totalPages - 1}
                  className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition shadow-xs"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Adjudication Dialog / Modal */}
      <Modal
        open={Boolean(activeClaim)}
        onClose={() => !submittingDecision && setActiveClaim(null)}
        preventClose={submittingDecision}
        title={decisionAction === 'APPROVED' ? 'Approve Insurance Claim' : 'Reject Insurance Claim'}
        subtitle={activeClaim ? `Processing ${activeClaim.claimNumber} • ${activeClaim.customerName || 'Customer'}` : undefined}
      >
        {activeClaim && (
          <div className="p-6 space-y-4">
              {/* Inline 422 ProblemDetail Rejection Reasons */}
              {decisionError && (
                <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>Approval Blocked by Real-Time Re-Check (HTTP 422)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed pl-5">{decisionError}</p>
                </div>
              )}

              {/* Claim Overview in Modal */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/80 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Policy</span>
                  <span className="font-semibold text-foreground">{activeClaim.policyNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Claim Amount</span>
                  <span className="font-mono font-bold text-foreground">{formatINR(activeClaim.claimAmount)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Event Date</span>
                  <span className="font-medium text-foreground">{formatDate(activeClaim.claimDate)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Documentation</span>
                  <span className="font-medium text-foreground">{activeClaim.documentStatus}</span>
                </div>
              </div>

              <form onSubmit={handleExecuteDecision} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground block">
                    Mandatory Decision Reason / Auditor Justification *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={decisionReason}
                    onChange={(e) => setDecisionReason(e.target.value)}
                    placeholder="Enter formal justification (e.g. 'All mandatory deterministic conditions satisfied upon verification.')..."
                    className="w-full p-3 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    This note is immutable and recorded in the audit ledger against your processing officer identity.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setActiveClaim(null)}
                    disabled={submittingDecision}
                    className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingDecision}
                    className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5 ${decisionAction === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                      } ${submittingDecision ? 'opacity-80 cursor-wait' : ''}`}
                  >
                    {submittingDecision && <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                    <span>Confirm {decisionAction}</span>
                  </button>
                </div>
              </form>
          </div>
        )}
      </Modal>
    </div>
  );
};
