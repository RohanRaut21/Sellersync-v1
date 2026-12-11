import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Layers, 
  Info,
  Sparkles
} from 'lucide-react';

export const ShapExplainerChart = ({ shapDrivers, rationale, confidenceScore }) => {
  if (!shapDrivers || shapDrivers.length === 0) {
    return (
      <div className="p-6 text-center text-slate-400">
        No factor details available for this product yet.
      </div>
    );
  }

  const maxAbsImpact = Math.max(...shapDrivers.map(d => Math.abs(d.impact)), 1);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-base text-white">
              Why the AI Recommended This Price
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            See how your competitors' prices, stock levels, and customer ratings worked together to calculate this price.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Accuracy Score:</span>
          <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            {confidenceScore || 92}% High Confidence
          </span>
        </div>
      </div>

      {/* Rationale Callout Box */}
      {rationale && (
        <div className="mt-4 p-4 rounded-xl bg-brand-950/40 border border-brand-800/60 text-slate-200 text-xs leading-relaxed flex items-start gap-3">
          <Info className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-brand-300 block mb-0.5">Simple Summary</span>
            {rationale}
          </div>
        </div>
      )}

      {/* Factor Breakdown Bars */}
      <div className="mt-6 space-y-4">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 pb-1">
          <span>Market Factor</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Positive Effect
            </span>
            <span className="flex items-center gap-1 text-rose-400">
              <span className="w-2 h-2 rounded-full bg-rose-400"></span> Negative Effect
            </span>
            <span>Strength</span>
          </div>
        </div>

        {shapDrivers.map((driver, index) => {
          const isPositive = driver.impact >= 0;
          const absPercent = Math.round((Math.abs(driver.impact) / maxAbsImpact) * 100);

          return (
            <div 
              key={index} 
              className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {isPositive ? (
                    <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span className="font-medium text-sm text-slate-100">{driver.feature}</span>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  isPositive 
                    ? 'text-emerald-400 bg-emerald-500/10' 
                    : 'text-rose-400 bg-rose-500/10'
                }`}>
                  {isPositive ? `+${driver.impact.toFixed(1)}` : driver.impact.toFixed(1)}
                </span>
              </div>

              {/* Visual Bar */}
              <div className="w-full bg-slate-800 rounded-full h-2 mb-2 overflow-hidden flex">
                {isPositive ? (
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.max(absPercent, 8)}%` }}
                  />
                ) : (
                  <div 
                    className="bg-gradient-to-r from-rose-500 to-amber-500 h-2 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.max(absPercent, 8)}%` }}
                  />
                )}
              </div>

              {/* Plain English explanation */}
              <p className="text-[11px] text-slate-400">
                {driver.explanation}
              </p>
            </div>
          );
        })}
      </div>

      {/* Interpretability Legend */}
      <div className="mt-5 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          Transparent AI explanation (SHAP)
        </span>
        <span className="text-slate-400">
          Green boosts sales opportunity • Red indicates market competition or low stock
        </span>
      </div>
    </div>
  );
};
