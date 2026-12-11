import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { ClaimSummaryItem } from '../types';
import { formatINR, formatDate } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { ResponsiveTable, Column } from '../components/ResponsiveTable';
import { useAuth } from '../context/AuthContext';
import {
  ShieldAlert,
  Plus,
  FileCheck2,
  Calendar,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ShieldCheck,
  Info
} from 'lucide-react';
import { EmptyPoliciesIllustration } from '../components/illustrations/EmptyStates';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../lib/motion';

export const ClaimsListPage: React.FC = () => {
  const { isAgent } = useAuth();
  const navigate = useNavigate();

  const [claims, setClaims] = useState<ClaimSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const fetchClaims = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch claims for authenticated customer
      const res = await api.get<ClaimSummaryItem[]>('/claims/mine');
      setClaims(res.data);
    } catch (err: any) {
      console.error('Failed to fetch claims:', err);
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Failed to retrieve your claim records.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  const totalPages = Math.ceil(claims.length / pageSize) || 1;
  const paginatedClaims = claims.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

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
      id: 'policyNumber',
      header: 'Policy Reference',
      className: 'font-mono text-muted-foreground',
      mobilePriority: 'metric',
      mobileLabel: 'Policy',
      accessor: (c) => (
        <Link to={`/payments?policy=${c.policyNumber}`} className="hover:underline">
          {c.policyNumber}
        </Link>
      ),
    },
    {
      id: 'policyName',
      header: 'Policy Name',
      className: 'font-semibold text-foreground',
      mobilePriority: 'hidden',
      accessor: (c) => c.policyName,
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
      className: 'font-mono font-semibold text-foreground',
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
      id: 'claimStatus',
      header: 'Adjudication Status',
      mobilePriority: 'badge',
      accessor: (c) => <StatusBadge status={c.claimStatus} />,
    },
    {
      id: 'action',
      header: 'Action',
      headerClassName: 'text-right',
      className: 'text-right',
      mobilePriority: 'action',
      accessor: (c) => (
        <Link
          to={`/claims/${c.claimNumber}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-[11px] font-semibold text-foreground transition shadow-xs"
        >
          <span>View File</span>
          <ExternalLink className="h-3.5 w-3.5 text-primary" />
        </Link>
      ),
    },
  ];

  // Custom mobile card renderer
  const renderClaimCard = (c: ClaimSummaryItem) => (
    <div key={c.claimNumber} className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
              {c.claimNumber}
            </span>
            <StatusBadge status={c.claimStatus} />
          </div>
          <p className="text-xs font-semibold text-foreground mt-1 truncate">{c.policyName}</p>
          <span className="text-[10px] font-mono text-muted-foreground">{c.policyNumber}</span>
        </div>
        <StatusBadge status={c.documentStatus} />
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/70">
        <div className="p-2 rounded-lg bg-secondary/30 min-w-0">
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Claim Amount</span>
          <span className="font-mono font-bold text-foreground block mt-0.5 truncate">{formatINR(c.claimAmount)}</span>
        </div>
        <div className="p-2 rounded-lg bg-secondary/30 min-w-0">
          <span className="text-[10px] text-muted-foreground uppercase font-medium block">Claim Date</span>
          <span className="font-medium text-foreground block mt-0.5 truncate">{formatDate(c.claimDate)}</span>
        </div>
      </div>

      <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs">
        <span className="text-muted-foreground text-[11px]">Filed: {formatDate(c.submittedAt)}</span>
        <Link
          to={`/claims/${c.claimNumber}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition"
        >
          <span>View Details</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Header & CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-primary font-semibold uppercase tracking-wider">
            <FileCheck2 className="h-4 w-4" />
            <span>Post-Assessment Claims Ledger</span>
          </div>
          <h1 className="text-2xl font-extrabold font-display text-foreground tracking-tight mt-1">
            My Registered Claims
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track real-time adjudication status, deterministic rule checks, and AI actuarial notes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isAgent && (
            <Link
              to="/claims/review"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-xs transition hover:bg-indigo-100"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Claims Review Queue</span>
            </Link>
          )}

          <Link
            to="/claims/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>File a Claim</span>
          </Link>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-14 w-full" rounded="2xl" />
          <Skeleton className="h-64 w-full" rounded="2xl" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to Load Claims Ledger" message={error} onRetry={fetchClaims} className="max-w-lg mx-auto" />
      ) : claims.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/85 shadow-card max-w-lg mx-auto">
          <EmptyState
            illustration={<EmptyPoliciesIllustration />}
            title="No Claims Registered Yet"
            description="You haven't filed any insurance claims. If you have incurred eligible medical or policy-related expenses, file a claim anytime."
            action={
              <Link
                to="/claims/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>File Your First Claim</span>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Table */}
          <ResponsiveTable<ClaimSummaryItem>
            data={paginatedClaims}
            columns={columns}
            keyExtractor={(item) => item.claimNumber}
            renderCard={renderClaimCard}
          />

          {/* Pagination Controls */}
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
                  title="Previous Page"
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
                  title="Next Page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
