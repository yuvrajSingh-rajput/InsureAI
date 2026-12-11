import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { ClaimDetailResponse, ClaimDecisionRequest, ClaimDecisionResponse } from '../types';
import { formatINR, formatDate } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/ui/Toast';
import {
  FileCheck2,
  Calendar,
  IndianRupee,
  Clock,
  ShieldCheck,
  Bot,
  Sparkles,
  ChevronLeft,
  Copy,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Shield,
  Check,
  X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Modal } from '../components/ui/Modal';
import { ErrorState } from '../components/ui/ErrorState';
import { Skeleton, SPRINGS, useMotionEnabled } from '../lib/motion';

export const ClaimDetailPage: React.FC = () => {
  const { claimNumber } = useParams<{ claimNumber: string }>();
  const { isAgent } = useAuth();
  const navigate = useNavigate();
  const motionEnabled = useMotionEnabled();

  const [claim, setClaim] = useState<ClaimDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  // Adjudication Dialog for Agents
  const [adjudicateOpen, setAdjudicateOpen] = useState(false);
  const [adjudicateAction, setAdjudicateAction] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [decisionReason, setDecisionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const fetchClaimDetail = async () => {
    if (!claimNumber) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<ClaimDetailResponse>(`/claims/${claimNumber}`);
      setClaim(res.data);
    } catch (err: any) {
      console.error('Failed to load claim detail:', err);
      if (err.response?.status === 404) {
        setNotFound(true);
      } else {
        const msg =
          err.response?.data?.detail ||
          err.response?.data?.message ||
          'Failed to retrieve claim record.';
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaimDetail();
  }, [claimNumber]);

  const handleCopy = () => {
    if (!claim) return;
    navigator.clipboard.writeText(claim.claimNumber);
    setCopied(true);
    toast.info(`Claim number ${claim.claimNumber} copied to clipboard`);
    setTimeout(() => setCopied(false), 2000);
  };

  const openAdjudicateDialog = (action: 'APPROVED' | 'REJECTED') => {
    setAdjudicateAction(action);
    setDecisionReason('');
    setDecisionError(null);
    setAdjudicateOpen(true);
  };

  const handleExecuteDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claim) return;
    if (!decisionReason.trim()) {
      setDecisionError('A decision reason is mandatory.');
      return;
    }

    setSubmittingDecision(true);
    setDecisionError(null);

    try {
      const payload: ClaimDecisionRequest = {
        finalStatus: adjudicateAction,
        decisionReasons: decisionReason.trim(),
      };

      const res = await api.post<ClaimDecisionResponse>(`/claims/${claim.claimNumber}/decision`, payload);

      toast.success(
        `Claim ${claim.claimNumber} marked as ${adjudicateAction}.`,
        { title: 'Decision Recorded' }
      );
      setAdjudicateOpen(false);
      fetchClaimDetail();
    } catch (err: any) {
      console.error('Adjudication error:', err);
      // Friendly handling of 422 business rejection reasons from re-check
      const detailMsg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Approval blocked: deterministic criteria failed upon live re-evaluation.';
      setDecisionError(detailMsg);
    } finally {
      setSubmittingDecision(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-28 w-full" rounded="2xl" />
        <Skeleton className="h-20 w-full" rounded="2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-56 w-full" rounded="2xl" />
          <Skeleton className="h-56 w-full" rounded="2xl" />
        </div>
      </div>
    );
  }

  // 404 or General Error Handling
  if (notFound || !claim) {
    if (error) {
      return <ErrorState title="Unable to Load Claim" message={error} onRetry={fetchClaimDetail} className="max-w-lg mx-auto" />;
    }
    return (
      <div className="p-8 sm:p-12 text-center rounded-2xl border border-border bg-card shadow-xs max-w-lg mx-auto space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Claim Record Not Found</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          The requested claim reference <span className="font-mono font-bold text-foreground">{claimNumber}</span> does not exist or you do not have permission to view it.
        </p>
        <div className="pt-2">
          <Link
            to="/claims"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Return to Claims List</span>
          </Link>
        </div>
      </div>
    );
  }

  const assessment = claim.assessment;
  const decision = claim.decision;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back Link */}
      <div className="flex items-center justify-between">
        <Link
          to="/claims"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back to Claims</span>
        </Link>

        {/* Agent Review Action Bar (If PENDING_REVIEW) */}
        {isAgent && claim.claimStatus === 'PENDING_REVIEW' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAdjudicateDialog('REJECTED')}
              className="px-3.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold shadow-xs hover:bg-rose-100 transition cursor-pointer flex items-center gap-1.5"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reject</span>
            </button>
            <button
              type="button"
              onClick={() => openAdjudicateDialog('APPROVED')}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Approve Claim</span>
            </button>
          </div>
        )}
      </div>

      {/* Error callout if general error */}
      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs shadow-xs">
          {error}
        </div>
      )}

      {/* Main Claim Header Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                Claim File
              </span>
              <span className="font-mono text-sm font-bold text-foreground bg-secondary/80 px-2.5 py-0.5 rounded-md border border-border flex items-center gap-1.5">
                {claim.claimNumber}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Copy Reference"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </span>
              {copied && <span className="text-[10px] text-emerald-600 font-semibold">Copied!</span>}
            </div>
            <h1 className="text-2xl font-bold font-display text-foreground tracking-tight mt-1">
              {claim.policyName}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Submitted {formatDate(claim.submittedAt)} • Policy{' '}
              <Link to={`/payments?policy=${claim.policyNumber}`} className="font-mono font-semibold text-primary hover:underline">
                {claim.policyNumber}
              </Link>
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground">Current Status</span>
            <StatusBadge status={claim.claimStatus} />
          </div>
        </div>

        {/* Financial and Date Metric Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border/80 text-xs">
          <div className="p-3 rounded-xl bg-secondary/30">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Claim Amount</span>
            <span className="font-mono text-sm font-bold text-foreground block mt-0.5">{formatINR(claim.claimAmount)}</span>
          </div>
          <div className="p-3 rounded-xl bg-secondary/30">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Claim Event Date</span>
            <span className="font-semibold text-foreground block mt-0.5">{formatDate(claim.claimDate)}</span>
          </div>
          <div className="p-3 rounded-xl bg-secondary/30">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Documentation</span>
            <span className="block mt-0.5"><StatusBadge status={claim.documentStatus} /></span>
          </div>
          <div className="p-3 rounded-xl bg-secondary/30">
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Claimant</span>
            <span className="font-medium text-foreground block mt-0.5 truncate">{claim.customerName || 'Policyholder'}</span>
          </div>
        </div>
      </div>

      {/* Animated Claim Status Tracker Stepper */}
      <div className="p-5 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-3">
          Adjudication Pipeline Tracker
        </span>
        <div className="relative grid grid-cols-4 gap-2 text-center text-[11px]">
          {[
            { label: 'Submitted', active: true },
            { label: 'Rule Checks', active: Boolean(assessment) },
            { label: 'AI Summary', active: Boolean(assessment?.aiSummary) },
            { label: claim.claimStatus === 'APPROVED' || claim.claimStatus === 'REJECTED' ? claim.claimStatus : 'Final Review', active: Boolean(decision) },
          ].map((step, idx) => (
            <div key={idx} className="relative flex flex-col items-center gap-1.5">
              <motion.div
                initial={motionEnabled ? { scale: 0.7 } : false}
                animate={{ scale: 1 }}
                transition={{ ...SPRINGS.snappy, delay: motionEnabled ? idx * 0.08 : 0 }}
                className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                  step.active
                    ? 'bg-teal-500 border-teal-400 text-white shadow-glow-teal'
                    : 'bg-secondary border-border text-muted-foreground'
                }`}
              >
                {step.active ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </motion.div>
              <span className={`font-semibold truncate max-w-full ${step.active ? 'text-foreground' : 'text-muted-foreground'}`}>
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Claim Description & Narrative */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-primary" />
          <span>Claim Description & Stated Loss</span>
        </h3>
        <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap">
          {claim.description}
        </p>
      </div>

      {/* Deterministic Business Rule Checklist Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Deterministic Compliance Checklist</span>
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Automated rules calculated at submission and re-checked at decision time against the transactional ledger.
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary font-semibold text-muted-foreground">
            Strict Rule Engine
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Policy Validity */}
          <div className="p-3 rounded-xl border border-border bg-secondary/20 flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Policy Term Validity</span>
              <p className="font-semibold text-foreground mt-0.5">Active & In-Coverage Window</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Claim date must fall between policy start and maturity dates.
              </p>
            </div>
            <StatusBadge status={assessment?.policyValidity === 'VALID' ? 'VALID' : 'INVALID'} />
          </div>

          {/* Financial Limits */}
          <div className="p-3 rounded-xl border border-border bg-secondary/20 flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Financial Limit Check</span>
              <p className="font-semibold text-foreground mt-0.5">Positive & Below Sum Insured</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Amount ({formatINR(claim.claimAmount)}) within policy sum insured.
              </p>
            </div>
            <StatusBadge status={assessment?.amountValid !== false ? 'VALID' : 'INVALID'} />
          </div>

          {/* Premium Compliance */}
          <div className="p-3 rounded-xl border border-border bg-secondary/20 flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Premium Compliance</span>
              <p className="font-semibold text-foreground mt-0.5">All Due Installments Settled</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                No unpaid premiums due on or before claim date.
              </p>
            </div>
            <StatusBadge status={assessment?.premiumCompliance === 'COMPLIANT' ? 'COMPLIANT' : 'NON_COMPLIANT'} />
          </div>

          {/* Document Verification */}
          <div className="p-3 rounded-xl border border-border bg-secondary/20 flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Document Availability</span>
              <p className="font-semibold text-foreground mt-0.5">Mandatory Proof on File</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Required receipts/medical summaries confirmed available.
              </p>
            </div>
            <StatusBadge status={assessment?.documentVerified ? 'AVAILABLE' : 'NOT_AVAILABLE'} />
          </div>
        </div>

        {/* Rejection / Observations list */}
        {claim.reasons && claim.reasons.length > 0 && (
          <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-[#EF7B7B]/14 border border-rose-200/80 dark:border-[#EF7B7B]/25 text-xs text-rose-900 dark:text-[#EF7B7B] space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider block text-rose-700 dark:text-[#EF7B7B]">
              Evaluation Remarks
            </span>
            <ul className="list-disc list-inside space-y-1">
              {claim.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* AI Assessment Summary Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-cyan-500/10 text-cyan-600 dark:bg-primary/14 dark:text-primary flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">AI Assessment Summary</h3>
              <p className="text-[10px] text-muted-foreground">
                AI-generated summary: does not decide the outcome
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${assessment?.aiSource === 'AI'
                ? 'bg-cyan-500/10 text-cyan-700 dark:bg-primary/14 dark:text-primary dark:border-primary/25 border-cyan-500/30'
                : 'bg-amber-500/10 text-amber-700 dark:bg-[#E8B04B]/14 dark:text-[#E8B04B] dark:border-[#E8B04B]/25 border-amber-500/30'
                }`}
            >
              <Sparkles className="h-3 w-3" />
              <span>{assessment?.aiSource === 'AI' ? 'Automated AI Assessment' : 'Standard Assessment'}</span>
            </span>
            {assessment?.modelName && (
              <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">
                {assessment.modelName}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 text-xs leading-relaxed text-foreground italic">
          "{assessment?.aiSummary || 'No AI assessment narrative generated.'}"
        </div>
      </div>

      {/* Decision Audit History Card (If Adjudicated) */}
      {decision && (
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Adjudication & Final Decision Record</h3>
              <p className="text-[10px] text-muted-foreground">
                Official operational audit trail recorded by authorized claim officer.
              </p>
            </div>
            <StatusBadge status={decision.finalStatus} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-secondary/30">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Processing Officer</span>
              <span className="font-mono font-semibold text-foreground block mt-0.5">{decision.processingUserId}</span>
            </div>
            <div className="p-3 rounded-xl bg-secondary/30">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">Decision Timestamp</span>
              <span className="font-semibold text-foreground block mt-0.5">{formatDate(decision.decisionTimestamp)}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/70 text-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">Recorded Decision Rationale</span>
            <p className="text-foreground leading-relaxed">{decision.decisionReasons}</p>
          </div>
        </div>
      )}

      {/* Adjudication Dialog / Modal for Agents */}
      <Modal
        open={adjudicateOpen}
        onClose={() => !submittingDecision && setAdjudicateOpen(false)}
        preventClose={submittingDecision}
        title={adjudicateAction === 'APPROVED' ? 'Approve Insurance Claim' : 'Reject Insurance Claim'}
        subtitle={`Recording decision for ${claim.claimNumber} (${claim.policyNumber})`}
      >
        <div className="p-6 space-y-4">
              {/* Inline 422 ProblemDetail Rejection Reasons */}
              {decisionError && (
                <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-[#EF7B7B]/14 border border-rose-300 dark:border-[#EF7B7B]/25 text-xs text-rose-900 dark:text-[#EF7B7B] space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-[#EF7B7B]" />
                    <span>Decision Blocked by Re-check Engine</span>
                  </div>
                  <p className="text-[11px] leading-relaxed pl-5">{decisionError}</p>
                </div>
              )}

              <form onSubmit={handleExecuteDecision} className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-secondary/30 border border-border/80 flex items-center justify-between">
                  <span className="text-muted-foreground">Action Target</span>
                  <span className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${adjudicateAction === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-700 dark:bg-[#3DBE8B]/14 dark:text-[#3DBE8B] dark:border dark:border-[#3DBE8B]/25' : 'bg-rose-500/20 text-rose-700 dark:bg-[#EF7B7B]/14 dark:text-[#EF7B7B] dark:border dark:border-[#EF7B7B]/25'
                    }`}>
                    {adjudicateAction}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground block">
                    Mandatory Decision Reason / Auditor Notes *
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
                    This justification is persisted in the immutable audit ledger.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setAdjudicateOpen(false)}
                    disabled={submittingDecision}
                    className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingDecision}
                    className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5 ${adjudicateAction === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                      } ${submittingDecision ? 'opacity-80 cursor-wait' : ''}`}
                  >
                    {submittingDecision && <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                    <span>Confirm {adjudicateAction}</span>
                  </button>
                </div>
              </form>
        </div>
      </Modal>
    </div>
  );
};
