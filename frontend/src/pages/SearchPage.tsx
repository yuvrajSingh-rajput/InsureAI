import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { PolicySearchResponse, PolicySearchResultItem } from '../types';
import { formatINR, formatDate } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { ResponsiveTable, Column } from '../components/ResponsiveTable';
import { useAuth } from '../context/AuthContext';
import { Search, AlertCircle, Shield, ArrowRight, UserCheck, Calendar, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptySearchIllustration } from '../components/illustrations/EmptyStates';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Skeleton } from '../lib/motion';

export const SearchPage: React.FC = () => {
  const { isAgent } = useAuth();

  const [policyNumber, setPolicyNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [page, setPage] = useState(0);

  const [result, setResult] = useState<PolicySearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const executeSearch = async (targetPage = 0) => {
    setError(null);
    if (!policyNumber.trim() && !customerName.trim() && !dateOfBirth) {
      setError('Please provide at least one search criterion (policy number or customer name)');
      return;
    }
    if (dateOfBirth && !policyNumber.trim() && !customerName.trim()) {
      setError('Date of birth cannot be searched alone. Please provide a policy number or customer name.');
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (policyNumber.trim()) params.append('policyNumber', policyNumber.trim());
      if (customerName.trim()) params.append('customerName', customerName.trim());
      if (dateOfBirth) params.append('dateOfBirth', dateOfBirth);
      params.append('page', String(targetPage));
      params.append('size', '10');

      const res = await api.get<PolicySearchResponse>(`/policies/search?${params.toString()}`);
      setResult(res.data);
      setPage(targetPage);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Search failed';
      setError(msg);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-foreground flex items-center gap-2">
            <Search className="h-6 w-6 text-primary" />
            Policy Search Portal
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Multi-criteria lookup across policy numbers, holder names, and birth dates.
          </p>
        </div>

        <div>
          {isAgent ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold dark:bg-indigo-500/15 dark:text-indigo-400 dark:border-indigo-500/30">
              <UserCheck className="h-3.5 w-3.5" /> AGENT: Global Cross-Customer Mode
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-muted-foreground border border-border text-xs font-medium">
              <Shield className="h-3.5 w-3.5 text-teal-600" /> Scoped to Your Registered Policies
            </span>
          )}
        </div>
      </div>

      {/* Search Criteria Form */}
      <form onSubmit={handleFormSubmit} className="p-4 sm:p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">Policy Number</label>
            <input
              type="text"
              value={policyNumber}
              onChange={(e) => setPolicyNumber(e.target.value)}
              placeholder="e.g. HDP-2026-0001"
              className="w-full p-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">Customer Name (Partial match)</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Aarav"
              className="w-full p-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">Date of Birth (Optional)</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <span className="text-[11px] text-muted-foreground">
            {isAgent ? 'Agents can search across all customers.' : 'Customer queries are scoped strictly to owned policies.'}
          </span>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{loading ? 'Searching...' : 'Run Query'}</span>
          </button>
        </div>
      </form>

      {error && <ErrorState title="Search Error" message={error} onRetry={() => executeSearch(0)} />}

      {loading && (
        <div className="rounded-2xl border border-border bg-card/85 p-6 space-y-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-12 w-full" rounded="xl" />
          <Skeleton className="h-12 w-full" rounded="xl" />
          <Skeleton className="h-12 w-full" rounded="xl" />
        </div>
      )}

      {/* Results Table */}
      {!loading && result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Found {result.totalElements} matching policies
            </span>
          </div>

          {result.content.length === 0 ? (
            <div className="border border-border rounded-2xl bg-card/85 shadow-card">
              <EmptyState
                illustration={<EmptySearchIllustration />}
                title="No Matching Policies Found"
                description="No matching policies found for the given search criteria."
              />
            </div>
          ) : (
            <div className="space-y-4">
              <ResponsiveTable<PolicySearchResultItem>
                data={result.content}
                keyExtractor={(item) => item.policyNumber}
                columns={[
                  {
                    header: 'Policy Identifier',
                    isSticky: true,
                    className: 'font-mono font-semibold text-primary',
                    accessor: (item) => (
                      <Link to={`/payments?policy=${item.policyNumber}`} className="hover:underline">
                        {item.policyNumber}
                      </Link>
                    ),
                  },
                  {
                    header: 'Customer Name',
                    className: 'font-medium text-foreground',
                    accessor: (item) => item.customerName,
                  },
                  {
                    header: 'Date of Birth',
                    className: 'text-muted-foreground',
                    accessor: (item) => formatDate(item.dateOfBirth),
                  },
                  {
                    header: 'Policy Name',
                    className: 'font-semibold text-foreground',
                    accessor: (item) => item.policyName,
                  },
                  {
                    header: 'Policy Type',
                    accessor: (item) => <StatusBadge status={item.policyType} />,
                  },
                  {
                    header: 'Start Date',
                    className: 'text-muted-foreground',
                    accessor: (item) => formatDate(item.startDate),
                  },
                  {
                    header: 'Maturity Date',
                    className: 'text-muted-foreground',
                    accessor: (item) => formatDate(item.maturityDate),
                  },
                  {
                    header: 'Total Premium',
                    className: 'font-mono font-bold text-foreground',
                    accessor: (item) => formatINR(item.totalPremiumPayable),
                  },
                  {
                    header: 'Status',
                    accessor: (item) => <StatusBadge status={item.status} />,
                  },
                  {
                    header: 'Total Paid',
                    className: 'font-mono text-emerald-600 dark:text-[#3DBE8B] font-medium',
                    accessor: (item) => formatINR(item.totalPremiumPaid),
                  },
                  {
                    header: 'Remaining Due',
                    className: 'font-mono text-primary font-medium',
                    accessor: (item) => formatINR(item.remainingPremium),
                  },
                  {
                    header: 'Action',
                    className: 'text-right',
                    accessor: (item) => (
                      <Link
                        to={`/payments?policy=${item.policyNumber}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border hover:bg-accent text-[11px] font-semibold text-foreground shadow-xs transition"
                      >
                        <span>Schedule</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ),
                  },
                ]}
                renderCard={(item) => (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/payments?policy=${item.policyNumber}`}
                        className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded hover:underline"
                      >
                        {item.policyNumber}
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={item.policyType} />
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                    <div>
                      <h4 className="font-display font-semibold text-sm text-foreground">{item.policyName}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Holder: <strong className="text-foreground">{item.customerName}</strong> · DOB: {formatDate(item.dateOfBirth)}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-secondary/30 border border-border/70">
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-medium">Term Coverage</span>
                        <span className="font-medium text-foreground">{formatDate(item.startDate)} → {formatDate(item.maturityDate)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-medium">Total Premium</span>
                        <span className="font-mono font-bold text-foreground">{formatINR(item.totalPremiumPayable)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-medium">Total Paid</span>
                        <span className="font-mono font-medium text-emerald-600 dark:text-[#3DBE8B]">{formatINR(item.totalPremiumPaid)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-medium">Remaining Due</span>
                        <span className="font-mono font-bold text-primary">{formatINR(item.remainingPremium)}</span>
                      </div>
                    </div>
                    <Link
                      to={`/payments?policy=${item.policyNumber}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition"
                    >
                      <span>View Payment Schedule</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              />

              {/* Pagination Controls */}
              {result.totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border border-border rounded-xl bg-card shadow-xs">
                  <span className="text-xs text-muted-foreground text-center sm:text-left">
                    Page <strong className="text-foreground">{result.page + 1}</strong> of <strong className="text-foreground">{result.totalPages}</strong> ({result.totalElements} policies)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={result.page === 0 || loading}
                      onClick={() => executeSearch(result.page - 1)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={result.page >= result.totalPages - 1 || loading}
                      onClick={() => executeSearch(result.page + 1)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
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
    </div>
  );
};
