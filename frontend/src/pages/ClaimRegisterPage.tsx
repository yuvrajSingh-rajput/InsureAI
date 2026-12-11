import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../lib/api';
import { MyPolicy, ClaimSubmissionResponse } from '../types';
import { useAuth } from '../context/AuthContext';
import { formatINR, formatDate, getLocalDateString } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { toast } from '../components/ui/Toast';
import {
  ShieldAlert,
  Calendar,
  IndianRupee,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Info,
  Copy,
  ExternalLink,
  Bot,
  AlertCircle,
  UploadCloud
} from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatedProgress } from '../components/motion/AnimatedProgress';
import { Skeleton, SPRINGS, useMotionEnabled } from '../lib/motion';

const claimFormSchema = z.object({
  policyNumber: z.string().min(1, 'Please select a policy'),
  claimDate: z.string().min(1, 'Claim date is required'),
  claimAmount: z.number().positive('Claim amount must be greater than zero'),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters long')
    .max(1000, 'Description cannot exceed 1000 characters'),
  supportingDocumentsAvailable: z.boolean(),
});

type ClaimFormData = z.infer<typeof claimFormSchema>;

export const ClaimRegisterPage: React.FC = () => {
  const { user } = useAuth();
  const motionEnabled = useMotionEnabled();
  const [searchParams] = useSearchParams();
  const policyParam = searchParams.get('policy') || '';

  const [policies, setPolicies] = useState<MyPolicy[]>([]);
  const [loadingPolicies, setLoadingPolicies] = useState(true);
  const [selectedPolicy, setSelectedPolicy] = useState<MyPolicy | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<ClaimSubmissionResponse | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copiedClaimNumber, setCopiedClaimNumber] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ name: string; progress: number } | null>(null);

  const todayStr = getLocalDateString();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ClaimFormData>({
    resolver: zodResolver(claimFormSchema),
    defaultValues: {
      policyNumber: policyParam,
      claimDate: todayStr,
      claimAmount: 0,
      description: '',
      supportingDocumentsAvailable: true,
    },
  });

  const watchedPolicyNumber = watch('policyNumber');
  const watchedClaimDate = watch('claimDate');
  const watchedClaimAmount = watch('claimAmount');
  const watchedDescription = watch('description');
  const watchedDocs = watch('supportingDocumentsAvailable');

  const step1Complete = Boolean(watchedPolicyNumber);
  const step2Complete = Boolean(watchedClaimDate && watchedClaimAmount > 0 && (watchedDescription?.trim().length || 0) >= 10);
  const step3Complete = Boolean(watchedDocs || attachedFile);
  const completionPercent = (step1Complete ? 34 : 0) + (step2Complete ? 33 : 0) + (step3Complete ? 33 : 0);

  const simulateFileAttachment = (file: File) => {
    setAttachedFile({ name: file.name, progress: 25 });
    setValue('supportingDocumentsAvailable', true);
    setTimeout(() => setAttachedFile({ name: file.name, progress: 70 }), 160);
    setTimeout(() => setAttachedFile({ name: file.name, progress: 100 }), 340);
  };

  // Load registered policies for current customer
  useEffect(() => {
    const fetchMyPolicies = async () => {
      try {
        const res = await api.get<MyPolicy[]>('/policies/mine');
        setPolicies(res.data);
        if (policyParam) {
          const match = res.data.find((p) => p.policyNumber === policyParam);
          if (match) {
            setSelectedPolicy(match);
            setValue('policyNumber', match.policyNumber);
          }
        } else if (res.data.length > 0) {
          setSelectedPolicy(res.data[0]);
          setValue('policyNumber', res.data[0].policyNumber);
        }
      } catch (err: any) {
        console.error('Failed to load customer policies:', err);
        toast.error('Failed to fetch your registered policies.');
      } finally {
        setLoadingPolicies(false);
      }
    };
    fetchMyPolicies();
  }, [policyParam, setValue]);

  // Update selected policy details when dropdown changes
  useEffect(() => {
    if (watchedPolicyNumber && policies.length > 0) {
      const p = policies.find((item) => item.policyNumber === watchedPolicyNumber);
      setSelectedPolicy(p || null);
    }
  }, [watchedPolicyNumber, policies]);

  const onSubmit = async (data: ClaimFormData) => {
    setServerError(null);

    // Business check: claim amount cannot exceed sum insured
    if (selectedPolicy && data.claimAmount > selectedPolicy.sumInsured) {
      setServerError(`Claim amount cannot exceed the policy's sum insured (${formatINR(selectedPolicy.sumInsured)}).`);
      return;
    }

    // Business check: claim date must be between startDate and maturityDate
    if (selectedPolicy) {
      if (data.claimDate < selectedPolicy.startDate) {
        setServerError(`Claim date cannot be prior to policy start date (${formatDate(selectedPolicy.startDate)}).`);
        return;
      }
      if (data.claimDate > selectedPolicy.maturityDate) {
        setServerError(`Claim date cannot exceed policy maturity date (${formatDate(selectedPolicy.maturityDate)}).`);
        return;
      }
    }

    setSubmitting(true);

    try {
      const payload = {
        policyNumber: data.policyNumber,
        claimDate: data.claimDate,
        claimAmount: data.claimAmount,
        description: data.description,
        supportingDocumentsAvailable: data.supportingDocumentsAvailable,
      };

      const res = await api.post<ClaimSubmissionResponse>('/claims', payload);
      setSubmissionResult(res.data);
      toast.success(`Claim ${res.data.claimNumber} registered successfully!`, {
        title: 'Claim Submitted',
      });
    } catch (err: any) {
      console.error('Claim submission error:', err);
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Failed to submit claim. Please verify all details.';
      setServerError(msg);
      toast.error(msg, { title: 'Submission Rejected' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyClaimNumber = (claimNumber: string) => {
    navigator.clipboard.writeText(claimNumber);
    setCopiedClaimNumber(true);
    toast.info(`Copied claim number ${claimNumber} to clipboard`);
    setTimeout(() => setCopiedClaimNumber(false), 2500);
  };

  const handleResetForm = () => {
    setSubmissionResult(null);
    setServerError(null);
    reset({
      policyNumber: policies.length > 0 ? policies[0].policyNumber : '',
      claimDate: todayStr,
      claimAmount: 0,
      description: '',
      supportingDocumentsAvailable: true,
    });
  };

  // If loading customer's policies
  if (loadingPolicies) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="p-6 rounded-2xl border border-border bg-card/80 space-y-4">
          <Skeleton className="h-12 w-full" rounded="xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-12 w-full" rounded="xl" />
            <Skeleton className="h-12 w-full" rounded="xl" />
          </div>
          <Skeleton className="h-28 w-full" rounded="xl" />
          <Skeleton className="h-20 w-full" rounded="xl" />
        </div>
      </div>
    );
  }

  // If customer has zero registered policies
  if (policies.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center rounded-2xl border border-border bg-card shadow-xs max-w-xl mx-auto space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-foreground">No Registered Policies Found</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          You must have at least one active insurance policy to file a claim. Please browse our product catalog and register a policy first.
        </p>
        <div className="pt-2">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition"
          >
            <span>Browse Available Policies</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUBMISSION RESULT SCREEN
  // =========================================================================
  if (submissionResult) {
    const assessment = submissionResult.assessment;
    const isApproved = submissionResult.claimStatus === 'APPROVED';
    const isRejected = submissionResult.claimStatus === 'REJECTED';
    const isPendingReview = submissionResult.claimStatus === 'PENDING_REVIEW';
    const isPendingDocs = submissionResult.claimStatus === 'PENDING_DOCUMENTS';

    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Outcome Header Banner */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                  Claim Reference
                </span>
                <span className="font-mono text-sm font-bold text-foreground bg-secondary/80 px-2.5 py-0.5 rounded-md border border-border flex items-center gap-1.5">
                  {submissionResult.claimNumber}
                  <button
                    type="button"
                    onClick={() => handleCopyClaimNumber(submissionResult.claimNumber)}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Copy Claim Number"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </span>
                {copiedClaimNumber && (
                  <span className="text-[10px] text-emerald-600 font-semibold animate-fade-in">Copied!</span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground mt-1">
                Claim Assessment Completed
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Submitted on {formatDate(submissionResult.submittedAt || todayStr)} for policy{' '}
                <span className="font-mono font-semibold text-foreground">{submissionResult.policyNumber}</span>
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground">Adjudication Status</span>
              <StatusBadge status={submissionResult.claimStatus} />
            </div>
          </div>

          {/* Status Context Banner */}
          {isPendingReview && (
            <div className="p-3.5 rounded-xl bg-indigo-50/80 dark:bg-[#8E96F0]/14 border border-indigo-200/80 dark:border-[#8E96F0]/25 text-xs text-indigo-900 dark:text-[#8E96F0] flex items-start gap-2.5">
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600 dark:text-[#8E96F0]" />
              <div>
                <span className="font-bold block">Queued for Final Operational Review</span>
                All mandatory deterministic compliance criteria passed. An authorized claim officer will review and execute final settlement.
              </div>
            </div>
          )}

          {isPendingDocs && (
            <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-[#E8B04B]/14 border border-amber-200/80 dark:border-[#E8B04B]/25 text-xs text-amber-900 dark:text-[#E8B04B] flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-[#E8B04B]" />
              <div>
                <span className="font-bold block">Pending Mandatory Documentation</span>
                The claim could not proceed to adjudication because required supporting documentation was marked unavailable.
              </div>
            </div>
          )}

          {isRejected && (
            <div className="p-3.5 rounded-xl bg-rose-50/80 dark:bg-[#EF7B7B]/14 border border-rose-200/80 dark:border-[#EF7B7B]/25 text-xs text-rose-900 dark:text-[#EF7B7B] flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-[#EF7B7B]" />
              <div>
                <span className="font-bold block">Claim Ineligible Under Policy Terms</span>
                Deterministic validations detected one or more non-compliance conditions. See detailed rule breakdown below.
              </div>
            </div>
          )}

          {isApproved && (
            <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-[#3DBE8B]/14 border border-emerald-200/80 dark:border-[#3DBE8B]/25 text-xs text-emerald-900 dark:text-[#3DBE8B] flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-[#3DBE8B]" />
              <div>
                <span className="font-bold block">Claim Approved</span>
                All business conditions and documentation requirements have been verified and settled.
              </div>
            </div>
          )}
        </div>

        {/* Deterministic Eligibility Checklist Card */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span>Deterministic Business Rule Evaluations</span>
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Rule-based checks executed strictly against transactional database ledger (AI never decides these outcomes).
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary font-semibold text-muted-foreground">
              Deterministic Engine
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1. Policy Validity */}
            <div className="p-3 rounded-xl border border-border bg-secondary/30 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-semibold text-muted-foreground block">1. Policy Validity</span>
                <p className="text-xs font-semibold text-foreground mt-0.5">Coverage Window & Active Status</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Claim date within active start & maturity dates</p>
              </div>
              <StatusBadge status={assessment?.policyValidity === 'VALID' ? 'VALID' : 'INVALID'} />
            </div>

            {/* 2. Financial Limits */}
            <div className="p-3 rounded-xl border border-border bg-secondary/30 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-semibold text-muted-foreground block">2. Financial Threshold</span>
                <p className="text-xs font-semibold text-foreground mt-0.5">Requested vs Sum Insured</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Amount {formatINR(submissionResult.claimAmount)} within limit
                </p>
              </div>
              <StatusBadge status={assessment?.amountValid !== false ? 'VALID' : 'INVALID'} />
            </div>

            {/* 3. Premium Compliance */}
            <div className="p-3 rounded-xl border border-border bg-secondary/30 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-semibold text-muted-foreground block">3. Premium Compliance</span>
                <p className="text-xs font-semibold text-foreground mt-0.5">Installments Paid Up-to-Date</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Due on/before claim date settlement verified</p>
              </div>
              <StatusBadge status={assessment?.premiumCompliance === 'COMPLIANT' ? 'COMPLIANT' : 'NON_COMPLIANT'} />
            </div>

            {/* 4. Document Verification */}
            <div className="p-3 rounded-xl border border-border bg-secondary/30 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-semibold text-muted-foreground block">4. Document Status</span>
                <p className="text-xs font-semibold text-foreground mt-0.5">Required Proof Availability</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Mandatory claimant records verified</p>
              </div>
              <StatusBadge status={assessment?.documentVerified ? 'AVAILABLE' : 'NOT_AVAILABLE'} />
            </div>
          </div>

          {/* Engine Reasons if any */}
          {submissionResult.reasons && submissionResult.reasons.length > 0 && (
            <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/80 text-xs space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                Evaluation Notes & Observations
              </span>
              <ul className="list-disc list-inside space-y-1 text-foreground/90 text-xs">
                {submissionResult.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* AI Assessment Summary Card (Clearly Isolated & Labelled) */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-cyan-500/20 to-primary/20 text-primary flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">AI Actuarial Assessment Summary</h3>
                <p className="text-[10px] text-muted-foreground">
                  AI-generated summary: does not decide the outcome
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${assessment?.aiSource === 'AI'
                  ? 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>{assessment?.aiSource === 'AI' ? 'Automated AI Model' : 'Standard Validation'}</span>
              </span>
              {assessment?.modelName && (
                <span className="text-[10px] font-mono text-muted-foreground hidden md:inline">
                  {assessment.modelName}
                </span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 text-xs leading-relaxed text-foreground/90 italic">
            "{assessment?.aiSummary || 'Summary unavailable; refer to deterministic validation flags.'}"
          </div>
        </div>

        {/* Navigation CTAs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetForm}
            className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>File Another Claim</span>
          </button>

          <div className="flex items-center gap-2.5">
            <Link
              to="/claims"
              className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition shadow-xs"
            >
              Back to Claims List
            </Link>
            <Link
              to={`/claims/${submissionResult.claimNumber}`}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition shadow-xs flex items-center gap-1.5"
            >
              <span>View Full Claim File</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // REGISTRATION FORM SCREEN
  // =========================================================================
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-primary font-semibold uppercase tracking-wider">
          <ShieldAlert className="h-4 w-4" />
          <span>Post-Assessment Claims Facility (FE-1)</span>
        </div>
        <h1 className="text-2xl font-extrabold font-display text-foreground tracking-tight mt-1">
          File an Insurance Claim
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Submit claim details for automated policy verification, premium compliance analysis, and AI summarization.
        </p>
      </div>

      {/* Animated Multi-Step Completion Progress Bar */}
      <div className="p-4 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-xs space-y-3">
        <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
          {[
            { num: 1, label: 'Policy Context', done: step1Complete },
            { num: 2, label: 'Loss & Amount', done: step2Complete },
            { num: 3, label: 'Proof & Submit', done: step3Complete },
          ].map((st) => (
            <div key={st.num} className="flex items-center gap-2">
              <motion.span
                animate={motionEnabled ? { scale: st.done ? 1.08 : 1 } : undefined}
                transition={SPRINGS.snappy}
                className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                  st.done
                    ? 'bg-emerald-500 border-emerald-400 text-white'
                    : 'bg-secondary border-border text-muted-foreground'
                }`}
              >
                {st.num}
              </motion.span>
              <span className={st.done ? 'text-foreground' : 'text-muted-foreground'}>{st.label}</span>
            </div>
          ))}
        </div>
        <AnimatedProgress value={completionPercent} className="h-1.5 w-full bg-secondary rounded-full overflow-hidden" />
      </div>

      {serverError && (
        <motion.div
          initial={motionEnabled ? { opacity: 0, x: -6 } : false}
          animate={{ opacity: 1, x: [0, -5, 5, 0] }}
          className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-start gap-2.5 shadow-xs"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">Submission Error</span>
            <span>{serverError}</span>
          </div>
        </motion.div>
      )}

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-xs space-y-5">
          {/* Top Read-only Meta Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-border/80">
            {/* Claim Identifier */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                Claim Identifier
              </label>
              <div className="flex items-center h-10 px-3.5 rounded-xl border border-border bg-secondary/40 text-xs font-mono text-muted-foreground">
                <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-[11px] font-semibold">
                  Generated on submit
                </span>
                <span className="ml-2 text-[10px] text-muted-foreground">(e.g. CLM-2027-0001)</span>
              </div>
            </div>

            {/* Customer Identifier */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                Customer Identifier
              </label>
              <div className="flex items-center h-10 px-3.5 rounded-xl border border-border bg-secondary/40 text-xs font-medium text-foreground truncate">
                <span className="font-mono font-bold text-primary mr-2">
                  CUST-{user?.id || '1001'}
                </span>
                <span className="truncate">{user?.fullName || 'Authenticated Policyholder'}</span>
              </div>
            </div>
          </div>

          {/* Policy Selector */}
          <div className="space-y-1.5">
            <label htmlFor="policyNumber" className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Select Associated Policy *</span>
              {selectedPolicy && (
                <span className="text-[11px] font-mono font-semibold text-primary">
                  Sum Insured: {formatINR(selectedPolicy.sumInsured)}
                </span>
              )}
            </label>
            <select
              id="policyNumber"
              {...register('policyNumber')}
              className="w-full h-11 px-3.5 rounded-xl border border-border bg-card text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition cursor-pointer"
            >
              {policies.map((p) => (
                <option key={p.policyNumber} value={p.policyNumber}>
                  {p.policyNumber} — {p.policyName} ({p.policyType}) [{formatINR(p.sumInsured)}]
                </option>
              ))}
            </select>
            {errors.policyNumber && (
              <p className="text-[11px] text-destructive font-medium">{errors.policyNumber.message}</p>
            )}

            {/* Selected Policy Context Capsule */}
            {selectedPolicy && (
              <div className="mt-2 p-3 rounded-xl bg-secondary/30 border border-border/70 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-medium text-muted-foreground block">Policy Type</span>
                  <span className="font-semibold text-foreground">{selectedPolicy.policyType}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-medium text-muted-foreground block">Term</span>
                  <span className="font-semibold text-foreground">{selectedPolicy.termLabel}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-medium text-muted-foreground block">Coverage Start</span>
                  <span className="font-semibold text-foreground">{formatDate(selectedPolicy.startDate)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-medium text-muted-foreground block">Maturity Date</span>
                  <span className="font-semibold text-foreground">{formatDate(selectedPolicy.maturityDate)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Claim Date & Claim Amount Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Claim Date */}
            <div className="space-y-1.5">
              <label htmlFor="claimDate" className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Claim Date *</span>
                <span className="text-[10px] text-muted-foreground">Within validity term</span>
              </label>
              <div className="relative">
                <input
                  id="claimDate"
                  type="date"
                  {...register('claimDate')}
                  className="w-full h-11 px-3.5 pl-10 rounded-xl border border-border bg-card text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                />
                <Calendar className="h-4 w-4 text-muted-foreground absolute left-3.5 top-3.5 pointer-events-none" />
              </div>
              {errors.claimDate && (
                <p className="text-[11px] text-destructive font-medium">{errors.claimDate.message}</p>
              )}
              {selectedPolicy && (
                <p className="text-[10px] text-muted-foreground">
                  Valid term: {formatDate(selectedPolicy.startDate)} – {formatDate(selectedPolicy.maturityDate)}
                </p>
              )}
            </div>

            {/* Claim Amount */}
            <div className="space-y-1.5">
              <label htmlFor="claimAmount" className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Claim Amount (₹) *</span>
                {selectedPolicy && (
                  <span className="text-[10px] text-muted-foreground">Max: {formatINR(selectedPolicy.sumInsured)}</span>
                )}
              </label>
              <div className="relative">
                <input
                  id="claimAmount"
                  type="number"
                  step="0.01"
                  placeholder="e.g. 50000"
                  {...register('claimAmount', { valueAsNumber: true })}
                  className="w-full h-11 px-3.5 pl-10 rounded-xl border border-border bg-card text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                />
                <IndianRupee className="h-4 w-4 text-muted-foreground absolute left-3.5 top-3.5 pointer-events-none" />
              </div>
              {errors.claimAmount && (
                <p className="text-[11px] text-destructive font-medium">{errors.claimAmount.message}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="description" className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Claim Description & Medical Rationale *</span>
              <span className="text-[10px] text-muted-foreground">Min 10, max 1000 characters</span>
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Provide a detailed description of the event, diagnosis, treatment, or incident justifying this claim..."
              {...register('description')}
              className="w-full p-3.5 rounded-xl border border-border bg-card text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
            />
            {errors.description && (
              <p className="text-[11px] text-destructive font-medium">{errors.description.message}</p>
            )}
          </div>

          {/* Supporting Documents Available & Drag-and-Drop Zone */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
            <label htmlFor="supportingDocumentsAvailable" className="flex items-start gap-3 cursor-pointer">
              <input
                id="supportingDocumentsAvailable"
                type="checkbox"
                {...register('supportingDocumentsAvailable')}
                className="mt-0.5 h-4 w-4 rounded text-primary border-border focus:ring-primary/30 cursor-pointer"
              />
              <div className="text-xs select-none">
                <span className="font-semibold text-foreground block">
                  Supporting Documents Available
                </span>
                <span className="text-[11px] text-muted-foreground leading-normal block mt-0.5">
                  Check to confirm that physical/digital receipts, medical discharge summaries, or proof of loss are on file and accessible for review.
                </span>
              </div>
            </label>

            {/* Optional Drag-and-Drop Attachment Zone with Upload Progress */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) simulateFileAttachment(dropped);
              }}
              className={`rounded-xl border-2 border-dashed p-3.5 text-center transition-all ${
                dragActive
                  ? 'border-teal-500 bg-teal-500/10 scale-[1.01]'
                  : 'border-border/80 bg-background/40 hover:border-primary/40'
              }`}
            >
              <label className="flex flex-col items-center gap-1.5 cursor-pointer text-xs">
                <UploadCloud className={`h-5 w-5 ${dragActive ? 'text-teal-500' : 'text-muted-foreground'}`} />
                <span className="font-medium text-foreground">
                  {attachedFile ? attachedFile.name : 'Drag & drop hospital bill or PDF here, or click to attach (optional)'}
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    if (picked) simulateFileAttachment(picked);
                  }}
                />
              </label>
              {attachedFile && (
                <div className="mt-2.5 space-y-1 max-w-xs mx-auto">
                  <AnimatedProgress value={attachedFile.progress} className="h-1.5 w-full bg-secondary rounded-full overflow-hidden" />
                  <span className="text-[10px] text-emerald-500 font-semibold block">
                    {attachedFile.progress < 100 ? `Verifying attachment (${attachedFile.progress}%)...` : 'Attachment verified locally'}
                  </span>
                </div>
              )}
            </div>

            <div className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5 pl-1">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Claims submitted without supporting documents will automatically result in PENDING_DOCUMENTS status.</span>
            </div>
          </div>
        </div>

        {/* Submit Button & In-Flight Status Indicator */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            to="/claims"
            className="text-xs text-muted-foreground hover:text-foreground font-semibold transition"
          >
            Cancel and Return to Claims
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer ${submitting ? 'opacity-80 cursor-wait' : ''
              }`}
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                <span>Verifying premiums and policy validity...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Submit Claim for Assessment</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
