import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  HeartPulse,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Sparkles,
  Clock,
  ArrowRight,
  LayoutDashboard,
  Shield,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { createStaggerContainer, fadeUp, useMotionEnabled } from '../lib/motion';
import loginHeroWebp from '../assets/login-hero.webp';
import loginHeroPng from '../assets/login-hero.png';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const motionEnabled = useMotionEnabled();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Login page must be in light mode by default
    document.documentElement.classList.remove('dark');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      setSuccess(true);
      const savedTheme = localStorage.getItem('healthdekho_theme');
      if (savedTheme !== 'light') {
        document.documentElement.classList.add('dark');
      }
      setTimeout(() => {
        navigate('/dashboard');
      }, motionEnabled ? 280 : 0);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || 'Invalid email or password';
      setError(msg);
      setLoading(false);
    }
  };

  const setDemoCredentials = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo@1234');
    setError(null);
  };

  return (
    <div className="h-full h-dvh w-full flex flex-col lg:flex-row bg-background selection:bg-primary/20 selection:text-primary overflow-hidden">
      {/* Left Brand Panel: Symmetrical, Centred Layout with Smooth Ambient Depth & Effects */}
      <div
        data-testid="left-brand-panel"
        className="hidden lg:flex lg:w-1/2 h-full bg-gradient-to-br from-[#0B1517] via-[#0E1A20] to-[#10202A] text-white flex-col justify-between relative overflow-y-auto shrink-0 border-r border-border/60 select-none px-6 xl:px-10 py-5 xl:py-7"
      >
        {/* Animated Ambient Aurora Blobs & Subtle Dot Grid */}
        <div className="absolute inset-0 bg-dot-grid opacity-30 pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div className={`absolute -top-24 -left-20 w-80 h-80 xl:w-96 xl:h-96 rounded-full bg-[#2FB5A3]/20 blur-[90px] ${motionEnabled ? 'animate-aurora-1' : ''}`} />
          <div className={`absolute -top-24 -right-20 w-80 h-80 xl:w-96 xl:h-96 rounded-full bg-[#8E96F0]/18 blur-[90px] ${motionEnabled ? 'animate-aurora-2' : ''}`} />
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-[#3DBE8B]/10 blur-[100px]" />
        </div>

        {/* 1. Brand Logo */}
        <div
          data-testid="brand-logo"
          className="shrink-0 flex items-center justify-center gap-2.5 relative z-10 mx-auto"
        >
          <div className="h-8 w-8 xl:h-9 xl:w-9 rounded-xl bg-gradient-to-tr from-[#2FB5A3] to-[#8E96F0] flex items-center justify-center text-white shadow-md shadow-teal-500/25 border border-white/20">
            <HeartPulse className="h-4 w-4 xl:h-5 xl:w-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg xl:text-xl tracking-tight text-white block leading-tight">
            InsureAI
          </span>
        </div>

        {/* 2. Middle Content Group */}
        <div
          data-testid="middle-group"
          className="flex-1 flex flex-col items-center justify-center gap-3 xl:gap-4 relative z-10 w-full min-h-0 my-auto"
        >
          {/* Text block: centered */}
          <div className="w-full max-w-xl mx-auto flex flex-col items-center text-center space-y-1.5 xl:space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-[#2FB5A3] shadow-xs shadow-teal-500/10">
              <Sparkles className="h-3 w-3 text-[#2FB5A3]" />
              <span className="text-[10px] xl:text-[11px] font-bold tracking-widest uppercase">
                Intelligent AI Insurance, Simplified
              </span>
            </div>
            <h1
              data-testid="brand-headline"
              className="text-xl sm:text-2xl xl:text-[2rem] font-display font-extrabold tracking-tight text-white leading-tight text-balance text-center"
            >
              Protection for the people who{' '}
              <span className="bg-gradient-to-r from-[#2FB5A3] via-[#3DBE8B] to-[#8E96F0] bg-clip-text text-transparent">
                matter most.
              </span>
            </h1>
            <p
              data-testid="brand-subtext"
              className="text-slate-300/85 text-xs xl:text-sm leading-relaxed max-w-md mx-auto text-center"
            >
              Manage your insurance policies, pay premiums on time and get personalised plan recommendations, all in one secure place.
            </p>
          </div>

          {/* Simple, un-cluttered Hero Image Presentation */}
          <div className="relative flex items-center justify-center mx-auto my-1 xl:my-2">
            {/* Soft, calm ambient glow behind the card */}
            <div
              className="absolute -inset-2.5 rounded-3xl bg-gradient-to-tr from-[#2FB5A3]/25 via-[#3DBE8B]/15 to-[#8E96F0]/20 blur-xl pointer-events-none"
              aria-hidden="true"
            />
            {/* Clean rectangular presentation card displaying the full image naturally */}
            <div
              data-testid="hero-card"
              className="relative rounded-2xl xl:rounded-3xl bg-gradient-to-b from-[#FFFFFF] via-[#F8FCFB] to-[#EDF7F6] p-2.5 sm:p-3 xl:p-3.5 shadow-xl shadow-black/30 border border-teal-200/50 flex items-center justify-center z-10"
            >
              <picture className="flex items-center justify-center">
                <source srcSet={loginHeroWebp} type="image/webp" />
                <img
                  data-testid="hero-image"
                  src={loginHeroPng}
                  alt="Protection for the people who matter most"
                  width={1122}
                  height={1402}
                  loading="eager"
                  // @ts-expect-error React 18 fetchPriority typing
                  fetchpriority="high"
                  style={{ mixBlendMode: 'multiply' }}
                  className="h-[160px] sm:h-[180px] xl:h-[210px] w-auto max-w-full object-contain select-none pointer-events-none"
                />
              </picture>
            </div>
          </div>
        </div>

        {/* 3. Bottom group: Benefits + Footer */}
        <div className="shrink-0 flex flex-col items-center gap-3 xl:gap-4 relative z-10 w-full">
          {/* Benefits: ONE row of THREE EQUAL-WIDTH glass cards */}
          <div
            data-testid="benefits-row"
            className="grid grid-cols-3 gap-2.5 xl:gap-3.5 w-full max-w-xl mx-auto"
          >
            {/* Card 1 */}
            <div
              data-testid="benefit-card-1"
              className="h-full flex flex-col items-center justify-start text-center p-2.5 xl:p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/20 transition-all duration-300 backdrop-blur-md group"
            >
              <div className="h-7 w-7 xl:h-8 xl:w-8 rounded-full bg-[#2FB5A3]/15 text-[#2FB5A3] flex items-center justify-center mb-1.5 mx-auto shrink-0 group-hover:scale-105 transition-transform duration-300 shadow-xs shadow-teal-500/20">
                <LayoutDashboard className="h-3.5 w-3.5 xl:h-4 xl:w-4 text-[#2FB5A3]" />
              </div>
              <h4 className="font-semibold text-white tracking-tight text-center text-xs xl:text-sm leading-snug whitespace-nowrap">
                View all your policies
              </h4>
              <p className="text-[10px] xl:text-[11px] text-slate-300/80 leading-snug mt-1 text-center">
                See your coverage, sum insured and upcoming due dates.
              </p>
            </div>

            {/* Card 2 */}
            <div
              data-testid="benefit-card-2"
              className="h-full flex flex-col items-center justify-start text-center p-2.5 xl:p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/20 transition-all duration-300 backdrop-blur-md group"
            >
              <div className="h-7 w-7 xl:h-8 xl:w-8 rounded-full bg-[#3DBE8B]/15 text-[#3DBE8B] flex items-center justify-center mb-1.5 mx-auto shrink-0 group-hover:scale-105 transition-transform duration-300 shadow-xs shadow-emerald-500/20">
                <Clock className="h-3.5 w-3.5 xl:h-4 xl:w-4 text-[#3DBE8B]" />
              </div>
              <h4 className="font-semibold text-white tracking-tight text-center text-xs xl:text-sm leading-snug whitespace-nowrap">
                Pay premiums easily
              </h4>
              <p className="text-[10px] xl:text-[11px] text-slate-300/80 leading-snug mt-1 text-center">
                Pay in full or in parts, with a one-month grace period.
              </p>
            </div>

            {/* Card 3 */}
            <div
              data-testid="benefit-card-3"
              className="h-full flex flex-col items-center justify-start text-center p-2.5 xl:p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/20 transition-all duration-300 backdrop-blur-md group"
            >
              <div className="h-7 w-7 xl:h-8 xl:w-8 rounded-full bg-[#8E96F0]/15 text-[#8E96F0] flex items-center justify-center mb-1.5 mx-auto shrink-0 group-hover:scale-105 transition-transform duration-300 shadow-xs shadow-indigo-500/20">
                <Sparkles className="h-3.5 w-3.5 xl:h-4 xl:w-4 text-[#8E96F0]" />
              </div>
              <h4 className="font-semibold text-white tracking-tight text-center text-xs xl:text-sm leading-snug whitespace-nowrap">
                Find the right plan
              </h4>
              <p className="text-[10px] xl:text-[11px] text-slate-300/80 leading-snug mt-1 text-center">
                Recommendations based on your age and goals.
              </p>
            </div>
          </div>

          {/* Footer: 1px divider across benefits row width, centred stacked text */}
          <div
            data-testid="brand-footer"
            className="w-full max-w-xl mx-auto border-t border-white/10 pt-2.5 xl:pt-3 flex flex-col items-center justify-center text-center"
          >
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300/90 text-center">
              <Shield className="h-3.5 w-3.5 text-[#2FB5A3] shrink-0" />
              <span>Your data stays private and is visible only to you.</span>
            </div>
            <span className="text-[10px] text-slate-500 text-center block mt-0.5">© 2026 InsureAI</span>
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex-1 h-full overflow-y-auto px-6 py-6 sm:px-10 sm:py-8 lg:px-12 xl:px-14 flex flex-col">
        <div className="max-w-xl mx-auto w-full my-auto py-2 sm:py-4">
        <div>
          {/* Mobile & Tablet Compact Centred Banner (< lg) */}
          <div
            data-testid="mobile-banner"
            className="flex flex-col items-center text-center lg:hidden mb-6 p-4 rounded-2xl bg-gradient-to-br from-[#0B1517] to-[#10202A] border border-border/80 shadow-md text-white overflow-hidden relative"
          >
            <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-[#2FB5A3]/15 blur-2xl pointer-events-none" />
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[#8E96F0]/15 blur-2xl pointer-events-none" />

            {/* Logo */}
            <div className="flex items-center justify-center gap-2 mb-2 relative z-10">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-[#2FB5A3] to-[#8E96F0] flex items-center justify-center text-white shadow-sm">
                <HeartPulse className="h-4 w-4" />
              </div>
              <span className="font-display font-bold text-sm text-white">InsureAI</span>
            </div>

            {/* Eyebrow & Headline (smaller) */}
            <div className="relative z-10 mb-3">
              <span className="text-[10px] font-bold text-[#2FB5A3] tracking-widest uppercase block mb-0.5">
                INTELLIGENT AI INSURANCE, SIMPLIFIED
              </span>
              <h3 className="font-display font-bold text-base sm:text-lg text-white leading-tight text-balance">
                Protection for the people who{' '}
                <span className="bg-gradient-to-r from-[#2FB5A3] to-[#8E96F0] bg-clip-text text-transparent">
                  matter most.
                </span>
              </h3>
            </div>

            {/* Simple centered hero image (< lg) */}
            <div className="relative z-10 rounded-2xl bg-white p-2.5 shadow-md border border-white/40 flex items-center justify-center">
              <picture className="flex items-center justify-center">
                <source srcSet={loginHeroWebp} type="image/webp" />
                <img
                  src={loginHeroPng}
                  alt="Protection for the people who matter most"
                  width={1122}
                  height={1402}
                  loading="eager"
                  style={{ mixBlendMode: 'multiply' }}
                  className="h-[110px] w-auto max-w-full object-contain select-none"
                />
              </picture>
            </div>
          </div>

          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-foreground">Welcome back</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Sign in to manage your policies and payments.</p>
        </div>

        {error && (
          <motion.div
            initial={motionEnabled ? { opacity: 0, x: -6 } : false}
            animate={{ opacity: 1, x: [0, -5, 5, 0] }}
            className="mt-5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2.5 shadow-xs"
          >
            <div className="h-2 w-2 rounded-full bg-destructive shrink-0 animate-pulse" />
            <span>{error}</span>
          </motion.div>
        )}

        <motion.form
          onSubmit={handleSubmit}
          variants={motionEnabled ? createStaggerContainer(0.06, 0.03) : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          className="mt-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">Email address</label>
            <div className="relative group">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition shadow-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">Password</label>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition shadow-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition p-1 rounded-md cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <motion.div variants={motionEnabled ? fadeUp : undefined}>
          <button
            type="submit"
            disabled={loading || success}
            className={`w-full py-3 px-4 rounded-xl text-white font-semibold text-sm shadow-md transition-all disabled:opacity-75 mt-2 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] ${
              success
                ? 'bg-emerald-600 shadow-emerald-500/25'
                : 'bg-gradient-to-r from-teal-600 via-teal-700 to-indigo-700 hover:from-teal-500 hover:to-indigo-600 shadow-teal-700/20 hover:shadow-lg'
            } ${motionEnabled && !success ? 'btn-shine' : ''}`}
          >
            {success ? (
              <>
                <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                <span>Authenticated — Redirecting...</span>
              </>
            ) : loading ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign in to Account</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
          </motion.div>
        </motion.form>

        {/* Demo Accounts Quick-Fill Box */}
        <div className="mt-8 pt-5 border-t border-border">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Demo accounts
            </span>
            <span className="text-[11px] text-muted-foreground font-mono">Password: Demo@1234</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDemoCredentials('aarav.sharma@example.com')}
              className="p-2.5 sm:p-3 rounded-xl border border-border bg-card hover:bg-accent/70 hover:border-primary/40 text-left transition-all group flex flex-col justify-between cursor-pointer min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">Aarav Sharma</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 font-medium shrink-0">Customer</span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono mt-1 truncate block">aarav.sharma@example.com</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoCredentials('rohan.verma@example.com')}
              className="p-2.5 sm:p-3 rounded-xl border border-border bg-card hover:bg-accent/70 hover:border-primary/40 text-left transition-all group flex flex-col justify-between cursor-pointer min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">Rohan Verma</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 font-medium shrink-0">New customer</span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono mt-1 truncate block">rohan.verma@example.com</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoCredentials('meera.iyer@example.com')}
              className="p-2.5 sm:p-3 rounded-xl border border-border bg-card hover:bg-accent/70 hover:border-primary/40 text-left transition-all group flex flex-col justify-between cursor-pointer min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">Meera Iyer</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 font-medium shrink-0">Customer</span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono mt-1 truncate block">meera.iyer@example.com</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoCredentials('agent.verma@example.com')}
              className="p-2.5 sm:p-3 rounded-xl border border-border bg-card hover:bg-accent/70 hover:border-indigo-500/40 text-left transition-all group flex flex-col justify-between cursor-pointer min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-foreground group-hover:text-indigo-600 dark:group-hover:text-[#8E96F0] transition-colors whitespace-nowrap">Rajesh Verma</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400 font-medium shrink-0">Agent</span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono mt-1 truncate block">agent.verma@example.com</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
