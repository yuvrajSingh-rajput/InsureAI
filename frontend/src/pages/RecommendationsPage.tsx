import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../lib/api';
import { RecommendationResponse, RecommendationItem } from '../types';
import { formatINR } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { ResponsiveTable } from '../components/ResponsiveTable';
import { Tabs } from '../components/ui/Tabs';
import { EmptyState } from '../components/ui/EmptyState';
import { EmptyPoliciesIllustration } from '../components/illustrations/EmptyStates';
import {
  Sparkles,
  AlertCircle,
  ArrowRight,
  Bot,
  Lightbulb,
  ShieldAlert,
  UserCheck,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react';
import {
  AnimatedCard,
  CountUp,
  EASE_DEFAULT,
  StaggerList,
  fadeUp,
  slideInLeft,
  useMotionEnabled,
} from '../lib/motion';

const StreamingText: React.FC<{ text: string; animateKey?: string }> = ({ text, animateKey }) => {
  const motionEnabled = useMotionEnabled();
  const [visibleChars, setVisibleChars] = useState(motionEnabled ? 0 : text.length);

  useEffect(() => {
    if (!motionEnabled) {
      setVisibleChars(text.length);
      return;
    }
    setVisibleChars(0);
    const total = text.length;
    const step = Math.max(2, Math.ceil(total / 28));
    const timer = setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + step >= total) {
          clearInterval(timer);
          return total;
        }
        return prev + step;
      });
    }, 18);
    return () => clearInterval(timer);
  }, [text, animateKey, motionEnabled]);

  return <span>{text.slice(0, visibleChars)}</span>;
};

const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
  const motionEnabled = useMotionEnabled();
  const size = 54;
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const targetArc = (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div className="relative h-[54px] w-[54px] flex items-center justify-center shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={4.5}
          className="text-secondary"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2FB5A3"
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeDasharray={`${targetArc} ${circumference}`}
          initial={motionEnabled ? { strokeDasharray: `0 ${circumference}` } : false}
          animate={{ strokeDasharray: `${targetArc} ${circumference}` }}
          transition={{ duration: motionEnabled ? 1.1 : 0, ease: EASE_DEFAULT }}
        />
      </svg>
      <span className="absolute font-mono font-tabular font-bold text-[11px] text-primary">
        <CountUp value={score} format="percent" duration={1000} />
      </span>
    </div>
  );
};

export const RecommendationsPage: React.FC = () => {
  const motionEnabled = useMotionEnabled();
  const [goals, setGoals] = useState('');
  const [preferredTerm, setPreferredTerm] = useState<number | ''>('');
  const [policyType, setPolicyType] = useState<string>('');
  const [dob, setDob] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<RecommendationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thinkingMessageIndex, setThinkingMessageIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');
  const [streamVersion, setStreamVersion] = useState(0);

  const calculateInputAge = (birthDateStr: string): number | null => {
    if (!birthDateStr) return null;
    const birthDate = new Date(birthDateStr);
    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const overrideAge = calculateInputAge(dob);

  const thinkingMessages = [
    'Analyzing profile against IRDAI compliance matrices...',
    'Querying verified policy catalog candidate sets...',
    'Evaluating life stage suitability & term coverage...',
    'Running deterministic rule guardrails...',
    'Synthesizing personalized coverage recommendations...',
  ];

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (loading) {
      interval = setInterval(() => {
        setThinkingMessageIndex((prev) => (prev + 1) % thinkingMessages.length);
      }, 1400);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loading]);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const res = await api.get<RecommendationResponse>('/recommendations/latest');
        if (res.data.recommendations && res.data.recommendations.length > 0) {
          setResponse(res.data);
        }
      } catch {
        // silent fail on initial latest fetch
      }
    };
    fetchLatest();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (overrideAge !== null && overrideAge < 18) {
      setError(
        `Calculated age is ${overrideAge} years. Insurance policies require a minimum entry age of 18. Please clear the DOB override or enter an eligible date of birth.`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await api.post<RecommendationResponse>('/recommendations', {
        goals: goals.trim() || null,
        preferredTermMonths: preferredTerm ? Number(preferredTerm) : null,
        policyType: policyType || null,
        dateOfBirth: dob.trim() || null,
      });
      setResponse(res.data);
      setStreamVersion((v) => v + 1);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Recommendation generation failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const exampleGoals = [
    'Long-term income replacement and high sum insured for family security',
    'Complete health and hospitalization floater cover for parents and self',
    'Disciplined 10-year savings growth with life insurance protection',
  ];

  const getSuitabilityScore = (suitability: string) => {
    switch (suitability) {
      case 'HIGH':
        return 95;
      case 'MEDIUM':
        return 80;
      case 'LOW':
        return 65;
      default:
        return 85;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center text-white shadow-glow-teal">
              <Sparkles className={`h-5 w-5 ${motionEnabled ? 'animate-pulse' : ''}`} />
            </div>
            <span>AI Policy Recommendation Advisor</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Personalized insurance suggestions tailored to your life stage and financial goals with verified policy coverage.
          </p>
        </div>
      </div>

      {/* Query Builder Form */}
      <div className="p-6 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-card">
        <h3 className="font-display font-semibold text-foreground text-sm mb-4">Define Your Protection Objectives</h3>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              What are your primary insurance and financial goals?
            </label>
            <textarea
              rows={3}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="e.g. I need life cover for 20 years to support my family and ensure financial security..."
              className="w-full p-3 rounded-xl border border-border bg-background/80 text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/25 focus:border-primary focus:outline-none transition"
            />
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Lightbulb className="h-3 w-3 text-amber-500" /> Sample goal:
              </span>
              {exampleGoals.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setGoals(sample)}
                  className="px-2.5 py-1 rounded-lg bg-secondary/80 hover:bg-secondary text-[11px] text-secondary-foreground transition cursor-pointer"
                >
                  "{sample.substring(0, 42)}..."
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">Preferred Term Duration (Months)</label>
              <input
                type="number"
                value={preferredTerm}
                onChange={(e) => setPreferredTerm(e.target.value ? parseInt(e.target.value, 10) : '')}
                placeholder="e.g. 120 or 240"
                className="w-full p-2.5 rounded-xl border border-border bg-background/80 text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/25 focus:border-primary focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">Policy Category Filter</label>
              <select
                value={policyType}
                onChange={(e) => setPolicyType(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-border bg-background/80 text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/25 focus:border-primary focus:outline-none transition"
              >
                <option value="">Any Policy Type</option>
                <option value="TERM">Term Insurance (Pure Life Cover)</option>
                <option value="HEALTH">Health & Medical Insurance</option>
                <option value="SAVINGS">Savings & Endowment Plan</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-semibold text-foreground mb-1.5 flex items-center justify-between">
                <span>Date of Birth Override</span>
                <span className="text-[10px] text-muted-foreground font-normal">Optional</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full p-2 rounded-xl border border-border bg-background/80 text-foreground text-base sm:text-xs focus:ring-2 focus:ring-primary/25 focus:border-primary focus:outline-none transition"
                />
                {dob && (
                  <button
                    type="button"
                    onClick={() => setDob('')}
                    className="px-2.5 py-1 text-[11px] rounded-lg bg-secondary hover:bg-secondary/80 text-secondary-foreground font-medium transition cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {overrideAge !== null ? (
                <span
                  className={`text-[10px] mt-1 block font-medium ${
                    overrideAge < 18 ? 'text-destructive font-semibold' : 'text-teal-600 dark:text-teal-400'
                  }`}
                >
                  {overrideAge < 18
                    ? `Age ${overrideAge}y — minimum entry age is 18`
                    : `Age ${overrideAge}y — eligible for adult coverage`}
                </span>
              ) : (
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  Defaults to your registered profile birth date.
                </span>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span>IRDAI compliance guardrails: verified policy rates and coverage criteria.</span>
            </span>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={!loading && motionEnabled ? { y: -1.5 } : undefined}
              whileTap={!loading && motionEnabled ? { scale: 0.97 } : undefined}
              className={`px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-glow-teal flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer ${
                motionEnabled ? 'btn-shine' : ''
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{loading ? 'Analyzing...' : 'Generate AI Recommendations'}</span>
            </motion.button>
          </div>
        </form>
      </div>

      {error && (
        <motion.div
          initial={motionEnabled ? { opacity: 0, x: -6 } : false}
          animate={{ opacity: 1, x: [0, -5, 5, 0] }}
          className="p-4 rounded-xl bg-destructive/10 border border-destructive/25 text-destructive text-xs flex items-center gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </motion.div>
      )}

      {/* Animated AI Typing Indicator Bubble */}
      {loading && (
        <motion.div
          variants={motionEnabled ? slideInLeft : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          className="p-6 border border-teal-500/30 rounded-2xl bg-card/90 backdrop-blur-md flex items-center gap-4 shadow-glow-teal max-w-2xl"
        >
          <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
            <Bot className="h-5 w-5" />
          </div>
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-display font-bold text-foreground">InsureAI Advisor</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    animate={motionEnabled ? { y: [0, -4, 0] } : undefined}
                    transition={{
                      repeat: Infinity,
                      duration: 0.75,
                      delay: dot * 0.14,
                      ease: 'easeInOut',
                    }}
                    className="h-1.5 w-1.5 rounded-full bg-teal-400 inline-block"
                  />
                ))}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{thinkingMessages[thinkingMessageIndex]}</p>
          </div>
        </motion.div>
      )}

      {/* Recommendations Results */}
      {!loading && response && (
        <div className="space-y-4">
          {response.source === 'FALLBACK' && (
            <motion.div
              variants={motionEnabled ? fadeUp : undefined}
              initial={motionEnabled ? 'hidden' : false}
              animate={motionEnabled ? 'visible' : undefined}
              className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-xs"
            >
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold text-sm block">Deterministic Rule Fallback Active</span>
                <p className="mt-0.5 leading-relaxed">
                  {response.message ||
                    'Recommendations have been deterministically selected and ranked based on verified IRDAI actuarial suitability rules.'}
                </p>
              </div>
            </motion.div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="font-display font-bold text-foreground text-lg">Recommended Plans</h3>
                {response.calculatedAge > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground text-[11px] font-medium flex items-center gap-1">
                    <UserCheck className="h-3 w-3 text-teal-600" /> Age: {response.calculatedAge}y
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ranked by actuarial fit and personal coverage suitability
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <Tabs<'cards' | 'table'>
                layoutId="recViewTabs"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'cards', label: 'Cards', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
                  { value: 'table', label: 'Table', icon: <TableIcon className="h-3.5 w-3.5" /> },
                ]}
              />

              {response.source === 'AI' ? (
                <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-[#3DBE8B] dark:bg-[#3DBE8B]/14 border border-emerald-500/20 dark:border-[#3DBE8B]/25 text-xs font-semibold flex items-center gap-1.5 shadow-2xs">
                  <Sparkles className={`h-3.5 w-3.5 text-emerald-600 dark:text-[#3DBE8B] ${motionEnabled ? 'animate-pulse' : ''}`} />
                  <span>AI Powered ({response.modelName || 'Gemini'})</span>
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-xs font-semibold flex items-center gap-1.5 shadow-2xs">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Rule Fallback</span>
                </span>
              )}
            </div>
          </div>

          {response.recommendations.length === 0 ? (
            <div className="border border-border rounded-2xl bg-card/85 shadow-card">
              <EmptyState
                illustration={<EmptyPoliciesIllustration />}
                title="No Matching Policies Available"
                description={
                  response.message ||
                  'No available policies match your profile or age criteria. You may already hold active coverage for all eligible catalog plans.'
                }
              />
            </div>
          ) : viewMode === 'table' ? (
            <ResponsiveTable<RecommendationItem>
              data={response.recommendations}
              keyExtractor={(item, idx) => String(item.recommendationItemId || idx)}
              columns={[
                {
                  header: 'Product Code',
                  isSticky: true,
                  className: 'font-mono font-tabular font-semibold text-primary whitespace-nowrap',
                  accessor: (item) => item.productCode,
                },
                {
                  header: 'Policy Name',
                  className: 'font-semibold text-foreground whitespace-nowrap',
                  accessor: (item) => item.policyName,
                },
                {
                  header: 'Policy Type',
                  accessor: (item) => <StatusBadge status={item.policyType} />,
                },
                {
                  header: 'Policy Term',
                  className: 'text-muted-foreground font-medium whitespace-nowrap',
                  accessor: (item) => item.termLabel || `${item.termMonths} Months`,
                },
                {
                  header: 'Sum Insured',
                  className: 'font-mono font-tabular font-semibold text-foreground whitespace-nowrap',
                  accessor: (item) => formatINR(item.sumInsured),
                },
                {
                  header: 'Premium Amount',
                  className: 'font-mono font-tabular text-foreground font-medium whitespace-nowrap',
                  accessor: (item) => formatINR(item.premiumAmount),
                },
                {
                  header: 'Recommendation Reason',
                  className: 'text-xs text-muted-foreground leading-relaxed min-w-[200px]',
                  accessor: (item) => item.recommendationReason,
                },
                {
                  header: 'Suitability',
                  accessor: (item) => <StatusBadge status={item.suitability} />,
                },
                {
                  header: 'Action',
                  className: 'text-right whitespace-nowrap',
                  accessor: (item) => (
                    <Link
                      to={`/policies/register/${item.productCode}?recommendationItemId=${item.recommendationItemId}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition cursor-pointer"
                    >
                      <span>Register</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ),
                },
              ]}
            />
          ) : (
            <StaggerList staggerDelay={0.08} className="space-y-4">
              {response.recommendations.map((item, idx) => {
                const isTop = idx === 0;
                const score = getSuitabilityScore(item.suitability);
                return (
                  <AnimatedCard
                    key={item.recommendationItemId || idx}
                    spotlight={isTop}
                    liftY={-3}
                    className={`p-6 rounded-2xl border backdrop-blur-md transition-all ${
                      isTop
                        ? 'border-teal-500/50 bg-gradient-to-r from-card via-card to-teal-500/5 shadow-glow-teal'
                        : 'border-border bg-card/90 shadow-card'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isTop && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider shadow-xs">
                              <Sparkles className="h-3 w-3" />
                              Top Pick #{item.rankOrder}
                            </span>
                          )}
                          <span className="font-mono text-xs font-semibold text-muted-foreground bg-secondary/80 px-2 py-0.5 rounded-md">
                            {item.productCode}
                          </span>
                          <StatusBadge status={item.policyType} />
                        </div>
                        <h4 className="text-base font-display font-bold text-foreground">{item.policyName}</h4>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-center">
                        <div className="text-right">
                          <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Suitability</span>
                          <span className="text-xs font-bold text-foreground">{item.suitability}</span>
                        </div>
                        <ScoreRing score={score} />
                      </div>
                    </div>

                    <div className="mt-3 p-3.5 rounded-xl bg-secondary/35 border border-border/70 text-xs text-muted-foreground leading-relaxed relative z-10 flex items-start gap-2.5">
                      <Bot className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-foreground mr-1.5">AI Actuarial Rationale:</span>
                        <StreamingText
                          text={item.recommendationReason}
                          animateKey={`${streamVersion}-${item.productCode}`}
                        />
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                      <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs font-mono font-tabular">
                        <div>
                          <span className="text-[10px] text-muted-foreground block font-sans uppercase">Sum Insured</span>
                          <span className="font-bold text-foreground">{formatINR(item.sumInsured)}</span>
                        </div>
                        <div className="border-l border-border pl-3 sm:pl-4">
                          <span className="text-[10px] text-muted-foreground block font-sans uppercase">Term</span>
                          <span className="font-semibold text-foreground font-sans">
                            {item.termLabel || `${item.termMonths} Months`}
                          </span>
                        </div>
                        <div className="border-l border-border pl-3 sm:pl-4">
                          <span className="text-[10px] text-muted-foreground block font-sans uppercase">Installment</span>
                          <span className="font-semibold text-foreground">{formatINR(item.premiumAmount)}</span>
                        </div>
                      </div>

                      <Link
                        to={`/policies/register/${item.productCode}?recommendationItemId=${item.recommendationItemId}`}
                        className={`px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer ${
                          motionEnabled ? 'btn-shine' : ''
                        }`}
                      >
                        <span>Register Plan</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </AnimatedCard>
                );
              })}
            </StaggerList>
          )}
        </div>
      )}
    </div>
  );
};
