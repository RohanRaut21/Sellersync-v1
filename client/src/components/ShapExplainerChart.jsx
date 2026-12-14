import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Layers,
  Sparkles,
  Flame,
  Star,
  Package,
  IndianRupee,
  Activity,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal
} from 'lucide-react';

const getDriverIcon = (featureLabel = '') => {
  const f = featureLabel.toLowerCase();
  if (f.includes('seasonal') || f.includes('trend')) return Flame;
  if (f.includes('rating') || f.includes('review')) return Star;
  if (f.includes('stock') || f.includes('inventory')) return Package;
  if (f.includes('elasticity')) return Activity;
  if (f.includes('price') || f.includes('competitor')) return IndianRupee;
  return Layers;
};

const getConfidenceLabel = (score) => {
  if (score >= 90) return 'High Confidence';
  if (score >= 78) return 'Solid Confidence';
  return 'Moderate Confidence';
};

export const ShapExplainerChart = ({
  shapDrivers,
  rationale,
  confidenceScore,
  recommendedPrice,
  currentPrice,
  competitorPrice
}) => {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'positive' | 'negative'

  const summary = useMemo(() => {
    if (!shapDrivers || shapDrivers.length === 0) return null;

    const maxAbsImpact = Math.max(...shapDrivers.map((d) => Math.abs(d.impact)), 1);
    const totalAbsImpact = Math.max(
      shapDrivers.reduce((acc, d) => acc + Math.abs(d.impact), 0),
      0.01
    );

    const positives = shapDrivers.filter((d) => d.impact >= 0);
    const negatives = shapDrivers.filter((d) => d.impact < 0);

    const posSum = positives.reduce((acc, d) => acc + Math.abs(d.impact), 0);
    const negSum = negatives.reduce((acc, d) => acc + Math.abs(d.impact), 0);
    const posSharePct = Math.round((posSum / totalAbsImpact) * 100);
    const negSharePct = 100 - posSharePct;

    const topPositive = positives[0] || null;
    const topNegative = negatives[0] || null;

    const netUndercutPct =
      recommendedPrice && competitorPrice && competitorPrice > 0
        ? (((recommendedPrice - competitorPrice) / competitorPrice) * 100).toFixed(1)
        : null;

    return {
      maxAbsImpact,
      totalAbsImpact,
      positivesCount: positives.length,
      negativesCount: negatives.length,
      posSharePct,
      negSharePct,
      topPositive,
      topNegative,
      netUndercutPct
    };
  }, [shapDrivers, recommendedPrice, competitorPrice]);

  if (!shapDrivers || shapDrivers.length === 0 || !summary) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
        No pricing decision drivers available for this product yet. Run a forecast to inspect live TreeSHAP attribution.
      </div>
    );
  }

  const visibleDrivers = shapDrivers.filter((driver) => {
    if (filterMode === 'positive') return driver.impact >= 0;
    if (filterMode === 'negative') return driver.impact < 0;
    return true;
  });

  const safeConfidence = confidenceScore || 92;

  return (
    <section className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-500/5 blur-3xl" />

      {/* Section Header */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/90">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-xl bg-gradient-to-br from-brand-500/20 to-indigo-500/15 border border-brand-500/30 text-brand-300 shadow-inner">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-lg text-white tracking-tight">
              Pricing Decision Drivers
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
              TreeSHAP Attribution
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Transparent signal-by-signal breakdown showing how Buy-Box competition, elasticity, stock, and seasonality shaped your optimal price.
          </p>
        </div>

        {/* Confidence + Signal Count Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
            {summary.positivesCount} {summary.positivesCount === 1 ? 'Booster' : 'Boosters'}
          </span>
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/25 flex items-center gap-1.5">
            <ArrowDownRight className="w-3.5 h-3.5" />
            {summary.negativesCount} {summary.negativesCount === 1 ? 'Constraint' : 'Constraints'}
          </span>
          <span className="px-3 py-1 text-[11px] font-bold rounded-lg bg-brand-500/15 text-brand-300 border border-brand-500/30">
            {safeConfidence}% • {getConfidenceLabel(safeConfidence)}
          </span>
        </div>
      </div>

      {/* AI Pricing Thesis + Summary Highlights */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* AI Pricing Thesis Banner */}
        {rationale && (
          <div className="lg:col-span-7 p-4 rounded-xl bg-gradient-to-br from-brand-950/60 via-slate-950/70 to-slate-900 border border-brand-500/25 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="p-2 rounded-lg bg-brand-500/15 text-brand-300 shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-300">
                    AI Pricing Thesis
                  </span>
                  {summary.netUndercutPct !== null && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {Number(summary.netUndercutPct) <= 0
                        ? `${summary.netUndercutPct}% vs Amazon Competitor`
                        : `+${summary.netUndercutPct}% vs Competitor`}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{rationale}</p>
              </div>
            </div>

            {recommendedPrice && currentPrice ? (
              <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  Suggested:{' '}
                  <strong className="text-white">
                    ₹{Number(recommendedPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                  {' '}from ₹{Number(currentPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                {competitorPrice ? (
                  <span>
                    Amazon Rival:{' '}
                    <strong className="text-slate-200">
                      ₹{Number(competitorPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        )}

        {/* Key Signal Balance & Dominant Factors */}
        <div
          className={`${
            rationale ? 'lg:col-span-5' : 'lg:col-span-12'
          } p-4 rounded-xl bg-slate-950/75 border border-slate-800/90 flex flex-col justify-between gap-3`}
        >
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
              <span className="text-emerald-400">Opportunity Weight ({summary.posSharePct}%)</span>
              <span className="text-rose-400">Market Pressure ({summary.negSharePct}%)</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-brand-600 to-emerald-400 transition-all duration-700"
                style={{ width: `${summary.posSharePct}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-700"
                style={{ width: `${summary.negSharePct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 pt-1">
            <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                Top Demand Booster
              </span>
              {summary.topPositive ? (
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {summary.topPositive.feature}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                    +{summary.topPositive.impact.toFixed(1)}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-500 mt-1 block">No positive lift</span>
              )}
            </div>

            <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                Key Price Constraint
              </span>
              {summary.topNegative ? (
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {summary.topNegative.feature}
                  </span>
                  <span className="text-[11px] font-bold text-rose-400 shrink-0">
                    {summary.topNegative.impact.toFixed(1)}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-400 font-medium">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Unconstrained upside</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Axis Header */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/70">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/90 border border-slate-800 w-fit">
          {[
            { id: 'all', label: `All Signals (${shapDrivers.length})` },
            { id: 'positive', label: `Boosters (${summary.positivesCount})` },
            { id: 'negative', label: `Constraints (${summary.negativesCount})` }
          ].map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Pulls Price Down
          </span>
          <span className="text-slate-500">• Baseline (0) •</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Boosts Opportunity
          </span>
        </div>
      </div>

      {/* Diverging SHAP Driver Rows */}
      <div className="mt-4 space-y-3">
        {visibleDrivers.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-950/50 border border-slate-800 text-center text-xs text-slate-400">
            No {filterMode === 'positive' ? 'positive demand boosters' : 'price constraints'} recorded in this forecast.
          </div>
        ) : (
          visibleDrivers.map((driver, index) => {
            const isPositive = driver.impact >= 0;
            const halfPercent = Math.max(8, Math.round((Math.abs(driver.impact) / summary.maxAbsImpact) * 100));
            const sharePct = Math.max(1, Math.round((Math.abs(driver.impact) / summary.totalAbsImpact) * 100));
            const DriverIcon = getDriverIcon(driver.feature);

            return (
              <div
                key={`${driver.feature}-${index}`}
                className={`group p-4 rounded-xl bg-slate-950/70 border transition-all duration-200 ${
                  isPositive
                    ? 'border-slate-800/90 hover:border-emerald-500/40'
                    : 'border-slate-800/90 hover:border-rose-500/40'
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center">
                  {/* Factor Details (7 cols) */}
                  <div className="md:col-span-7 flex items-start gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 mt-0.5 border ${
                        isPositive
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                          : 'bg-rose-500/10 border-rose-500/25 text-rose-400'
                      }`}
                    >
                      <DriverIcon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                          #{index + 1}
                        </span>
                        <h4 className="font-semibold text-sm text-slate-100 leading-snug">
                          {driver.feature}
                        </h4>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-800">
                          {sharePct}% weight
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {driver.explanation}
                      </p>
                    </div>
                  </div>

                  {/* Diverging Center-Zero SHAP Impact Meter + Score (5 cols) */}
                  <div className="md:col-span-5 flex items-center gap-3">
                    {/* Desktop Center-Zero Diverging Bar */}
                    <div className="flex-1 hidden md:flex items-center h-7 bg-slate-900/90 border border-slate-800/90 rounded-lg px-2 relative overflow-hidden">
                      {/* Left (Negative) Half */}
                      <div className="w-1/2 flex justify-end pr-0.5">
                        {!isPositive && (
                          <div
                            className="h-2.5 rounded-l-full bg-gradient-to-l from-amber-500 to-rose-500 transition-all duration-500"
                            style={{ width: `${halfPercent}%` }}
                          />
                        )}
                      </div>

                      {/* Center Zero Baseline */}
                      <div className="w-px h-4 bg-slate-600 shrink-0 z-10" />

                      {/* Right (Positive) Half */}
                      <div className="w-1/2 flex justify-start pl-0.5">
                        {isPositive && (
                          <div
                            className="h-2.5 rounded-r-full bg-gradient-to-r from-brand-500 to-emerald-400 transition-all duration-500"
                            style={{ width: `${halfPercent}%` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* Mobile Compact Progress Track */}
                    <div className="flex-1 md:hidden bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          isPositive
                            ? 'bg-gradient-to-r from-brand-500 to-emerald-400'
                            : 'bg-gradient-to-r from-rose-500 to-amber-500'
                        }`}
                        style={{ width: `${halfPercent}%` }}
                      />
                    </div>

                    {/* Signed Impact Chip */}
                    <div
                      className={`min-w-[68px] text-right px-2.5 py-1 rounded-lg text-xs font-bold flex items-center justify-end gap-1 border shrink-0 ${
                        isPositive
                          ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
                          : 'text-rose-300 bg-rose-500/10 border-rose-500/25'
                      }`}
                    >
                      {isPositive ? (
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {isPositive ? `+${driver.impact.toFixed(1)}` : driver.impact.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Interpretability Legend */}
      <div className="mt-5 pt-3.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-brand-400" />
          TreeSHAP Explainability • Stage 1 XGBoost Demand + Stage 2 Buy-Box Optimizer
        </span>
        <span>
          Percentage weights reflect each factor&apos;s share of total pricing attribution
        </span>
      </div>
    </section>
  );
};
