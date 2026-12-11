import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { RegistrationPreview, PolicyRegistrationResponse } from '../types';
import { formatINR, formatDate, getLocalDateString } from '../lib/format';
import { Shield, Lock, Calendar, CheckCircle2, AlertCircle, Copy, ArrowRight, User, Check, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

export const RegisterPolicyPage: React.FC = () => {
  const { productCode: paramProductCode } = useParams<{ productCode: string }>();
  const [searchParams] = useSearchParams();
  const productCode = paramProductCode || searchParams.get('productCode') || '';
  const recommendationItemId = searchParams.get('recommendationItemId');
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState('');
  const [minDate, setMinDate] = useState('');
  const [maxDate, setMaxDate] = useState('');
  const [preview, setPreview] = useState<RegistrationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<PolicyRegistrationResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const todayStr = getLocalDateString();
  const maxDateFallback = new Date();
  maxDateFallback.setDate(maxDateFallback.getDate() + 30);
  const maxDateStr = getLocalDateString(maxDateFallback);

  const fetchPreview = async (dateParam?: string) => {
    if (!productCode) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const url = dateParam
        ? `/policies/registration-preview?productCode=${productCode}&startDate=${dateParam}`
        : `/policies/registration-preview?productCode=${productCode}`;
      const res = await api.get<RegistrationPreview>(url);
      setPreview(res.data);
      if (!startDate || !dateParam) {
        setStartDate(res.data.startDate);
        setMinDate(res.data.startDate);
        const parts = res.data.startDate.split('-').map(Number);
        if (parts.length === 3) {
          const maxD = new Date(parts[0], parts[1] - 1, parts[2] + 30);
          setMaxDate(getLocalDateString(maxD));
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Failed to load policy registration preview';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreview();
  }, [productCode]);

  const handleDateChange = (val: string) => {
    setStartDate(val);
    if (val) {
      fetchPreview(val);
    }
  };

  const handleRegister = async () => {
    if (!productCode || !preview?.eligibility.isEligible) return;

    const effectiveMin = minDate || todayStr;
    const effectiveMax = maxDate || maxDateStr;

    if (startDate < effectiveMin) {
      setError(`Policy start date cannot be before ${formatDate(effectiveMin)}`);
      return;
    }
    if (startDate > effectiveMax) {
      setError(`Policy start date must be within 30 days of ${formatDate(effectiveMin)}`);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await api.post<PolicyRegistrationResponse>('/policies', {
        productCode,
        startDate,
        recommendationItemId: recommendationItemId ? parseInt(recommendationItemId, 10) : null,
      });
      setSuccess(res.data);
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#0d9488', '#6366f1', '#10b981', '#f59e0b']
        });
      } catch (e) { }
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Registration failed';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const copyPolicyNumber = () => {
    if (!success?.policyNumber) return;
    navigator.clipboard.writeText(success.policyNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="max-w-xl mx-auto p-8 border border-border rounded-2xl bg-card shadow-sm text-center my-8"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 10, stiffness: 200, delay: 0.1 }}
          className="h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 dark:bg-[#3DBE8B]/14 dark:text-[#3DBE8B] flex items-center justify-center mx-auto mb-4 border border-emerald-500/30 dark:border-[#3DBE8B]/25"
        >
          <CheckCircle2 className="h-10 w-10" />
        </motion.div>

        <h2 className="text-2xl font-display font-bold text-foreground">Policy Registration Successful!</h2>
        <p className="text-sm text-muted-foreground mt-1">{success.message || 'Your insurance cover is active and schedule is initialized.'}</p>

        {/* Ticket-style Card for Policy Number */}
        <div className="my-6 p-4 rounded-xl bg-secondary/50 border border-border inline-flex items-center gap-3">
          <span className="font-mono text-lg font-bold text-primary">{success.policyNumber}</span>
          <button
            onClick={copyPolicyNumber}
            className="p-1.5 rounded-lg hover:bg-card border border-border text-muted-foreground hover:text-foreground transition cursor-pointer"
            title="Copy Policy Number"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          </button>
          {copied && <span className="text-xs text-emerald-600 font-semibold">Copied!</span>}
        </div>

        <div className="space-y-2.5 text-xs text-muted-foreground max-w-sm mx-auto text-left border-y border-border py-4 my-6">
          <div className="flex justify-between">
            <span>Policy Name:</span>
            <span className="font-semibold text-foreground">{success.policyName}</span>
          </div>
          <div className="flex justify-between">
            <span>Start Date:</span>
            <span className="font-medium text-foreground">{formatDate(success.startDate)}</span>
          </div>
          <div className="flex justify-between">
            <span>Maturity Date:</span>
            <span className="font-medium text-foreground">{formatDate(success.maturityDate)}</span>
          </div>
          <div className="flex justify-between">
            <span>Total Premium Payable:</span>
            <span className="font-mono font-bold text-foreground">{formatINR(success.totalPremiumPayable)}</span>
          </div>
          <div className="flex justify-between">
            <span>Installments Count:</span>
            <span className="font-semibold text-foreground">{success.installmentCount}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border hover:bg-accent text-xs font-semibold text-foreground transition cursor-pointer text-center"
          >
            Return to Dashboard
          </button>
          <button
            onClick={() => navigate(`/payments?policy=${success.policyNumber}`)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
          >
            <span>View Payment Schedule</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Stepper Header */}
      <div className="pb-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">Step 2 of 2 · Final Review</span>
            <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground mt-0.5">Policy Registration</h1>
          </div>
          <Link to="/products" className="text-xs text-muted-foreground hover:text-foreground">
            Cancel & Browse
          </Link>
        </div>
        <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-3">
          <div className="bg-primary h-full w-full rounded-full transition-all duration-500" />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center border border-border rounded-2xl bg-card animate-pulse space-y-4">
          <div className="h-6 w-1/3 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
          <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      ) : !productCode ? (
        <div className="p-12 text-center border border-border rounded-2xl bg-card shadow-xs">
          <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="font-display font-semibold text-foreground text-base">No Policy Selected</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Please choose an available policy from our catalog to begin the registration process.
          </p>
          <div className="mt-5">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs"
            >
              <span>Explore Available Products</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : !preview && error ? (
        <div className="p-8 text-center rounded-2xl border border-destructive/30 bg-destructive/5 shadow-xs max-w-lg mx-auto space-y-4">
          <div className="h-12 w-12 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-destructive">Unable to Load Policy Preview</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">{error}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/products"
              className="px-4 py-2 rounded-xl border border-border hover:bg-secondary text-xs font-semibold text-foreground transition"
            >
              Back to Catalog
            </Link>
            <button
              type="button"
              onClick={() => fetchPreview()}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      ) : preview ? (
        <div className="space-y-6">
          {/* Eligibility Banner */}
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3.5 ${preview.eligibility.isEligible
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-[#3DBE8B]'
              : 'bg-destructive/10 border-destructive/20 text-destructive'
              }`}
          >
            {preview.eligibility.isEligible ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <span className="font-bold block">
                {preview.eligibility.isEligible ? 'Customer Eligible for Coverage' : 'Eligibility Restriction Encountered'}
              </span>
              <p className="mt-0.5 leading-relaxed">{preview.eligibility.message}</p>
            </div>
          </div>

          {/* Section 1: Customer Profile Information (Auto-filled, Read-Only) */}
          <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-foreground text-sm flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span>Customer Profile Details</span>
              </h3>
              <span className="text-[10px] font-semibold text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-md flex items-center gap-1">
                <Lock className="h-3 w-3 text-muted-foreground" /> Auto-filled · Read-Only
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {/* Field 1: Customer Name */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Customer Name</span>
                <span className="font-semibold text-foreground block mt-1">{preview.customerFullName}</span>
              </div>

              {/* Field 2: Date of Birth */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Date of Birth</span>
                <span className="font-medium text-foreground block mt-1">{formatDate(preview.customerDateOfBirth)}</span>
              </div>

              {/* Field 3: Contact Information */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Contact Information</span>
                <span className="font-medium text-foreground block mt-1 truncate" title={`${preview.customerEmail} · ${preview.customerPhone}`}>
                  {preview.customerEmail}
                  <span className="block text-[11px] text-muted-foreground font-mono">{preview.customerPhone}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Policy Contract & Schedule Configuration (All 12 Spec Fields) */}
          <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-foreground text-sm flex items-center gap-2">
                <Shield className="h-4 w-4 text-teal-600" />
                <span>Policy Terms & Coverage Schedule</span>
              </h3>
              <span className="text-[10px] font-semibold text-muted-foreground bg-secondary px-2.5 py-0.5 rounded-md flex items-center gap-1">
                <Lock className="h-3 w-3 text-muted-foreground" /> Verified Contract
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {/* Field 4: Policy Type */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Policy Type</span>
                <span className="font-semibold text-foreground block mt-1">{preview.policyType}</span>
              </div>

              {/* Field 5: Policy Name */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Policy Name</span>
                <span className="font-semibold text-foreground block mt-1">{preview.policyName}</span>
              </div>

              {/* Field 6: Policy Term */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Policy Term</span>
                <span className="font-semibold text-foreground block mt-1">{preview.termLabel || `${preview.termMonths} Months`}</span>
              </div>

              {/* Field 7: Policy Start Date (Editable, defaults to today) */}
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 col-span-1 sm:col-span-2 lg:col-span-1">
                <label className="text-[10px] text-primary block uppercase font-bold mb-1">
                  Policy Start Date (Editable)
                </label>
                <input
                  type="date"
                  value={startDate}
                  min={minDate || todayStr}
                  max={maxDate || maxDateStr}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full p-2 rounded-lg border border-border bg-card text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                />
                <span className="text-[10px] text-muted-foreground block mt-1">
                  Range: {minDate ? formatDate(minDate) : 'Today'} to {maxDate ? formatDate(maxDate) : '+30 days'}
                </span>
              </div>

              {/* Field 8: Policy Maturity Date (Calculated automatically) */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Policy Maturity Date</span>
                <span className="font-semibold text-foreground block mt-1">{formatDate(preview.maturityDate)}</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">Calculated: start + term</span>
              </div>

              {/* Field 9: Premium Payment Frequency */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Premium Frequency</span>
                <span className="font-semibold text-foreground block mt-1">{preview.premiumFrequency}</span>
              </div>

              {/* Field 10: Premium Amount */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Premium Amount</span>
                <span className="font-mono font-semibold text-foreground block mt-1">{formatINR(preview.premiumAmount)}</span>
              </div>

              {/* Field 11: Sum Insured */}
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/70">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Sum Insured</span>
                <span className="font-mono font-bold text-foreground block mt-1">{formatINR(preview.sumInsured)}</span>
              </div>

              {/* Field 12: Total Premium Payable (Calculated automatically) */}
              <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30">
                <span className="text-[10px] text-teal-600 dark:text-primary block uppercase font-bold">Total Premium Payable</span>
                <span className="font-mono font-bold text-teal-700 dark:text-primary block mt-1">{formatINR(preview.totalPremiumPayable)}</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">({preview.installmentCount} installments)</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border hover:bg-accent text-xs font-semibold text-foreground transition cursor-pointer text-center"
            >
              Back to Catalog
            </button>
            <button
              type="button"
              disabled={!preview.eligibility.isEligible || submitting}
              onClick={handleRegister}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Registering Contract...</span>
                </>
              ) : (
                <>
                  <span>Confirm & Register Policy</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
