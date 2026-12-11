import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export const StatCard = ({ title, value, change, changeType, icon: Icon, subtitle, highlightColor = 'brand' }) => {
  return (
    <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm hover:border-slate-700 transition-all">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
        <div className={`p-2.5 rounded-xl ${
          highlightColor === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' :
          highlightColor === 'rose' ? 'bg-rose-500/10 text-rose-400' :
          highlightColor === 'amber' ? 'bg-amber-500/10 text-amber-400' :
          highlightColor === 'purple' ? 'bg-purple-500/10 text-purple-400' :
          'bg-brand-500/10 text-brand-400'
        }`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-2xl font-bold tracking-tight text-white">{value}</span>
        {change && (
          <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
            changeType === 'positive' ? 'text-emerald-400 bg-emerald-500/10' :
            changeType === 'negative' ? 'text-rose-400 bg-rose-500/10' :
            'text-slate-400 bg-slate-800'
          }`}>
            {changeType === 'positive' && <ArrowUpRight className="w-3 h-3 mr-0.5" />}
            {changeType === 'negative' && <ArrowDownRight className="w-3 h-3 mr-0.5" />}
            {changeType === 'neutral' && <Minus className="w-3 h-3 mr-0.5" />}
            {change}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="text-xs text-slate-400">{subtitle}</p>
      )}
    </div>
  );
};
