import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../lib/api';
import { AvailableProduct } from '../types';
import { formatINR } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { ResponsiveTable } from '../components/ResponsiveTable';
import { EmptyPoliciesIllustration } from '../components/illustrations/EmptyStates';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Tabs } from '../components/ui/Tabs';
import {
  Search,
  ArrowRight,
  LayoutGrid,
  Table as TableIcon,
  Sparkles,
  ChevronDown,
  Scale,
  Check,
  X,
} from 'lucide-react';
import { TermPolicyArt, HealthPolicyArt, SavingsPolicyArt } from '../components/illustrations/PolicyTypeIllustrations';
import {
  DURATIONS,
  EASE_DEFAULT,
  SPRINGS,
  Skeleton,
  StaggerList,
  fadeUp,
  useMotionEnabled,
} from '../lib/motion';

interface TiltProductCardProps {
  product: AvailableProduct;
  isRecommended: boolean;
  isCompared: boolean;
  onToggleCompare: (code: string) => void;
  illustration: React.ReactNode;
}

const TiltProductCard: React.FC<TiltProductCardProps> = ({
  product,
  isRecommended,
  isCompared,
  onToggleCompare,
  illustration,
}) => {
  const motionEnabled = useMotionEnabled();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [expanded, setExpanded] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!motionEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    // Max 4 degree tilt
    setTilt({
      rotateX: Number((-y * 8).toFixed(2)),
      rotateY: Number((x * 8).toFixed(2)),
    });
  };

  const resetTilt = () => {
    if (tilt.rotateX !== 0 || tilt.rotateY !== 0) {
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  };

  const highlights = [
    `Entry Age: ${product.minEntryAge} to ${product.maxEntryAge} years`,
    `Payment Cadence: ${product.premiumFrequency || 'YEARLY'}`,
    `Zero-claim deterministic schedule & 30-day grace protection`,
  ];

  return (
    <motion.div
      variants={motionEnabled ? fadeUp : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      animate={
        motionEnabled
          ? {
              rotateX: tilt.rotateX,
              rotateY: tilt.rotateY,
            }
          : undefined
      }
      whileHover={motionEnabled ? { y: -4 } : undefined}
      transition={SPRINGS.snappy}
      style={motionEnabled ? { transformPerspective: 1000 } : undefined}
      className={`relative rounded-2xl border bg-card/90 backdrop-blur-md p-6 shadow-card hover:shadow-card-hover flex flex-col justify-between h-full transition-colors duration-200 group ${
        isCompared
          ? 'border-teal-500 ring-2 ring-teal-500/20'
          : isRecommended
            ? 'border-teal-500/45 dark:border-teal-400/40'
            : 'border-border hover:border-primary/50'
      }`}
    >
      {/* Animated Recommended Ribbon */}
      {isRecommended && (
        <motion.div
          initial={motionEnabled ? { opacity: 0, y: -6, scale: 0.9 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRINGS.snappy}
          className="absolute -top-3 right-5 z-10 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-teal-500 to-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-glow-teal"
        >
          <Sparkles className={`h-3 w-3 ${motionEnabled ? 'animate-pulse' : ''}`} />
          <span>Recommended</span>
        </motion.div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3 gap-2">
          <span className="font-mono text-[11px] font-semibold text-muted-foreground bg-secondary/80 px-2 py-0.5 rounded-md">
            {product.productCode}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleCompare(product.productCode)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition flex items-center gap-1 cursor-pointer ${
                isCompared
                  ? 'bg-primary/15 border-primary text-primary'
                  : 'bg-secondary/60 border-border text-muted-foreground hover:text-foreground'
              }`}
              title="Toggle policy comparison"
            >
              {isCompared ? <Check className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
              <span>{isCompared ? 'Compared' : 'Compare'}</span>
            </button>
            <StatusBadge status={product.policyType} />
          </div>
        </div>

        <div className="mb-4 rounded-xl overflow-hidden bg-secondary/25 p-2 flex items-center justify-center">
          {illustration}
        </div>

        <h3 className="text-base font-display font-bold text-foreground group-hover:text-primary transition-colors">
          {product.policyName}
        </h3>
        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{product.description}</p>

        <div className="my-4 p-3.5 rounded-xl bg-secondary/35 border border-border/70 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Sum Insured</span>
            <span className="font-mono font-tabular font-bold text-foreground mt-0.5 block">
              {formatINR(product.sumInsured)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Installment</span>
            <span className="font-mono font-tabular font-bold text-foreground mt-0.5 block">
              {formatINR(product.premiumAmount)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Term</span>
            <span className="font-medium text-foreground mt-0.5 block">
              {product.termLabel || `${product.termMonths} Months`}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Age Limit</span>
            <span className="font-medium text-foreground mt-0.5 block">
              {product.minEntryAge} - {product.maxEntryAge} yrs
            </span>
          </div>
        </div>

        {/* Expandable Feature Accordion */}
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between text-[11px] font-semibold text-muted-foreground hover:text-foreground py-1.5 cursor-pointer transition-colors"
            aria-expanded={expanded}
          >
            <span>Coverage Highlights</span>
            <motion.span
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.ul
                initial={motionEnabled ? { height: 0, opacity: 0 } : false}
                animate={{ height: 'auto', opacity: 1 }}
                exit={motionEnabled ? { height: 0, opacity: 0 } : undefined}
                transition={{ duration: DURATIONS.base, ease: EASE_DEFAULT }}
                className="overflow-hidden space-y-1.5 pt-1.5 text-[11px] text-muted-foreground"
              >
                {highlights.map((h) => (
                  <li key={h} className="flex items-start gap-1.5">
                    <Check className="h-3.5 w-3.5 text-teal-500 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>

      <Link
        to={`/policies/register/${product.productCode}`}
        className={`w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-all group-hover:shadow-glow-teal cursor-pointer ${
          motionEnabled ? 'btn-shine' : ''
        }`}
      >
        <span>Register Policy</span>
        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
      </Link>
    </motion.div>
  );
};

export const ProductsPage: React.FC = () => {
  const motionEnabled = useMotionEnabled();
  const [products, setProducts] = useState<AvailableProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [compareCodes, setCompareCodes] = useState<string[]>([]);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<AvailableProduct[]>('/products/available');
      setProducts(res.data);
    } catch (err: any) {
      console.error('Failed to load available products:', err);
      setError(err.response?.data?.detail || err.response?.data?.message || 'Unable to load available products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const toggleCompare = (code: string) => {
    setCompareCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : prev.length < 3 ? [...prev, code] : [...prev.slice(1), code]
    );
  };

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.policyName.toLowerCase().includes(search.toLowerCase()) ||
      p.productCode.toLowerCase().includes(search.toLowerCase());
    const matchesType = selectedType === 'ALL' || p.policyType === selectedType;
    return matchesSearch && matchesType;
  });

  const comparedProducts = products.filter((p) => compareCodes.includes(p.productCode));

  const getIllustration = (type: string) => {
    switch (type) {
      case 'TERM':
        return <TermPolicyArt className="w-full h-32" />;
      case 'HEALTH':
        return <HealthPolicyArt className="w-full h-32" />;
      case 'SAVINGS':
        return <SavingsPolicyArt className="w-full h-32" />;
      default:
        return <HealthPolicyArt className="w-full h-32" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-foreground">Available Insurance Products</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Verified policies tailored to life stages, health security, and wealth accumulation goals.
          </p>
        </div>

        <Tabs<'cards' | 'table'>
          layoutId="productsViewTabs"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'cards', label: 'Cards', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
            { value: 'table', label: 'Table', icon: <TableIcon className="h-3.5 w-3.5" /> },
          ]}
        />
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80 group">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by policy name or code..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition shadow-xs"
          />
        </div>

        <Tabs<string>
          layoutId="productsTypeTabs"
          value={selectedType}
          onChange={setSelectedType}
          options={['ALL', 'TERM', 'HEALTH', 'SAVINGS'].map((t) => ({ value: t, label: t }))}
          className="self-start sm:self-auto"
        />
      </div>

      {/* Interactive Side-by-Side Comparison Highlight Bar */}
      <AnimatePresence>
        {comparedProducts.length >= 2 && (
          <motion.div
            initial={motionEnabled ? { opacity: 0, height: 0, y: -8 } : false}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={motionEnabled ? { opacity: 0, height: 0, y: -8 } : undefined}
            transition={{ duration: DURATIONS.base, ease: EASE_DEFAULT }}
            className="overflow-hidden rounded-2xl border border-teal-500/40 bg-card/95 backdrop-blur-md p-5 shadow-glow-teal space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <Scale className="h-4 w-4" />
                <span>Quick Coverage Comparison ({comparedProducts.length} selected)</span>
              </div>
              <button
                type="button"
                onClick={() => setCompareCodes([])}
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {comparedProducts.map((cp) => (
                <div key={cp.productCode} className="p-3.5 rounded-xl bg-secondary/40 border border-border/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground truncate">{cp.policyName}</span>
                    <StatusBadge status={cp.policyType} />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sum Insured</span>
                    <span className="font-mono font-bold text-teal-600 dark:text-teal-400">{formatINR(cp.sumInsured)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Installment</span>
                    <span className="font-mono font-semibold text-foreground">{formatINR(cp.premiumAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Term</span>
                    <span className="font-medium text-foreground">{cp.termLabel || `${cp.termMonths} Months`}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Catalog Display */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-2xl border border-border bg-card/80 p-6 space-y-4">
              <div className="flex justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-16" rounded="full" />
              </div>
              <Skeleton className="h-32 w-full" rounded="xl" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-16 w-full" rounded="xl" />
              <Skeleton className="h-10 w-full" rounded="xl" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Catalog Unavailable" message={error} onRetry={fetchProducts} />
      ) : filtered.length === 0 ? (
        <div className="border border-border rounded-2xl bg-card/85 shadow-card">
          <EmptyState
            illustration={<EmptyPoliciesIllustration />}
            title="No Matching Products Found"
            description="All active catalog products matching this filter are either already registered by your account or your query returned empty."
          />
        </div>
      ) : viewMode === 'cards' ? (
        <StaggerList staggerDelay={0.07} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product, idx) => (
            <TiltProductCard
              key={product.productCode}
              product={product}
              isRecommended={idx === 0 || product.policyType === 'HEALTH'}
              isCompared={compareCodes.includes(product.productCode)}
              onToggleCompare={toggleCompare}
              illustration={getIllustration(product.policyType)}
            />
          ))}
        </StaggerList>
      ) : (
        <ResponsiveTable<AvailableProduct>
          data={filtered}
          keyExtractor={(p) => p.productCode}
          columns={[
            {
              header: 'Product Code',
              isSticky: true,
              sortable: true,
              sortValue: (p) => p.productCode,
              className: 'font-mono font-tabular font-semibold text-primary whitespace-nowrap',
              accessor: (p) => p.productCode,
            },
            {
              header: 'Policy Name',
              sortable: true,
              sortValue: (p) => p.policyName,
              className: 'font-semibold text-foreground whitespace-nowrap',
              accessor: (p) => p.policyName,
            },
            {
              header: 'Policy Type',
              accessor: (p) => <StatusBadge status={p.policyType} />,
            },
            {
              header: 'Policy Term',
              className: 'text-muted-foreground font-medium whitespace-nowrap',
              accessor: (p) => p.termLabel || `${p.termMonths} Months`,
            },
            {
              header: 'Sum Insured',
              sortable: true,
              sortValue: (p) => Number(p.sumInsured) || 0,
              className: 'font-mono font-tabular font-semibold text-foreground whitespace-nowrap',
              accessor: (p) => formatINR(p.sumInsured),
            },
            {
              header: 'Premium Frequency',
              className: 'text-muted-foreground font-medium whitespace-nowrap',
              accessor: (p) => p.premiumFrequency || 'YEARLY',
            },
            {
              header: 'Premium Amount',
              sortable: true,
              sortValue: (p) => Number(p.premiumAmount) || 0,
              className: 'font-mono font-tabular font-medium text-foreground whitespace-nowrap',
              accessor: (p) => formatINR(p.premiumAmount),
            },
            {
              header: 'Action',
              className: 'text-right whitespace-nowrap',
              accessor: (p) => (
                <Link
                  to={`/policies/register/${p.productCode}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  <span>Register</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ),
            },
          ]}
          renderCard={(p) => (
            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {p.productCode}
                </span>
                <StatusBadge status={p.policyType} />
              </div>
              <div>
                <h4 className="font-display font-semibold text-sm text-foreground">{p.policyName}</h4>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-secondary/30 border border-border/70">
                <div>
                  <span className="text-[10px] text-muted-foreground block uppercase font-medium">Sum Insured</span>
                  <span className="font-mono font-bold text-foreground">{formatINR(p.sumInsured)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block uppercase font-medium">Installment</span>
                  <span className="font-mono font-bold text-foreground">{formatINR(p.premiumAmount)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block uppercase font-medium">Term</span>
                  <span className="font-medium text-foreground">{p.termLabel || `${p.termMonths}m`}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block uppercase font-medium">Frequency</span>
                  <span className="font-medium text-foreground">{p.premiumFrequency || 'YEARLY'}</span>
                </div>
              </div>
              <Link
                to={`/policies/register/${p.productCode}`}
                className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition"
              >
                <span>Register Policy</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        />
      )}
    </div>
  );
};
