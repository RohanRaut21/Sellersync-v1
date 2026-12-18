import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import {
  Bot,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  IndianRupee,
  Loader2,
  MessageSquare,
  Package,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  Zap
} from 'lucide-react';

const formatInr = (num) => {
  const n = Number(num) || 0;
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const getLeverStyle = (category = '') => {
  const c = category.toLowerCase();
  if (c.includes('pricing') || c.includes('buy-box')) {
    return { icon: Tag, badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', accent: 'hover:border-emerald-500/40' };
  }
  if (c.includes('inventory') || c.includes('fulfillment')) {
    return { icon: Package, badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', accent: 'hover:border-amber-500/40' };
  }
  if (c.includes('conversion') || c.includes('review')) {
    return { icon: Star, badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30', accent: 'hover:border-sky-500/40' };
  }
  return { icon: Flame, badge: 'bg-brand-500/15 text-brand-300 border-brand-500/30', accent: 'hover:border-brand-500/40' };
};

const QUICK_QUESTIONS = [
  'How do I run Amazon Ads profitably at this price?',
  'When and how many units should I restock?',
  'How can I boost conversion without cutting margin further?'
];

export const SellerGrowthAdvisor = ({ product, forecast, stage1Features, onApplyPrice }) => {
  const prodId = product?._id || product?.id;
  const isLocalDemo = !prodId || String(prodId).startsWith('prod-');

  const [advisorData, setAdvisorData] = useState(product?.growthPlaybook || null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaResult, setQaResult] = useState(null);

  const loadPlaybook = async (refresh = false) => {
    if (isLocalDemo) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getGrowthPlaybook(prodId, refresh);
      setAdvisorData(res);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load AI Growth Playbook');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setQaResult(null);
    setQuestion('');
    if (isLocalDemo) {
      setAdvisorData(null);
      return;
    }
    if (
      product?.growthPlaybook?.playbook &&
      product.growthPlaybook.recommendedPrice === forecast?.recommendedPrice
    ) {
      setAdvisorData(product.growthPlaybook);
    } else {
      loadPlaybook(false);
    }
  }, [prodId, forecast?.recommendedPrice]);

  const handleAsk = async (presetQuestion = null) => {
    const q = (presetQuestion ?? question).trim();
    if (!q || isLocalDemo || asking) return;
    if (presetQuestion) setQuestion(presetQuestion);
    setAsking(true);
    try {
      const res = await api.askGrowthAdvisor(prodId, q);
      setQaResult({ question: q, ...res });
    } catch (err) {
      setQaResult({
        question: q,
        answer: err.message || 'Unable to answer right now. Ensure the backend server is running.',
        actionItems: []
      });
    } finally {
      setAsking(false);
    }
  };

  if (!product || !forecast) return null;

  const playbook = advisorData?.playbook;
  const isGrokLive = advisorData?.source === 'grok';
  const recPrice = playbook?.recommendedPrice || forecast.recommendedPrice;
  const isPriceDifferent = Math.abs((product.currentPrice || 0) - recPrice) > 0.05;
  const compPrice = stage1Features?.competitorPrice;
  const profitUplift = playbook?.profitUpliftMonthly ?? 0;

  return (
    <section className="relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-xl space-y-6">
      {/* Subtle Ambient Accent */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-indigo-500/5 blur-3xl" />

      {/* Section Header */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/90">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-xl bg-gradient-to-br from-brand-500/20 to-indigo-500/20 border border-brand-500/30 text-brand-300">
              <Bot className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-lg text-white tracking-tight">
              AI Profit &amp; Growth Playbook
            </h3>
            {advisorData && (
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                  isGrokLive
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                }`}
                title={
                  isGrokLive
                    ? `Live Grok model: ${advisorData.model}`
                    : advisorData?.grokStatus?.reason || 'Grounded ML Growth Strategist'
                }
              >
                <Sparkles className="w-3 h-3" />
                {isGrokLive ? `Grok AI Live (${advisorData.model})` : 'Smart Growth Engine'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Actionable pricing, Buy-Box, inventory, and conversion steps tailored to sell more units at maximum net profit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isPriceDifferent && onApplyPrice && (
            <button
              type="button"
              onClick={() => onApplyPrice(prodId, recPrice)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply Optimal {formatInr(recPrice)}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => loadPlaybook(true)}
            disabled={loading || isLocalDemo}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Analyzing...' : 'Refresh Playbook'}</span>
          </button>
        </div>
      </div>

      {/* Grok Credit / Status Notice (only when API key needs credits/top-up while fallback runs smoothly) */}
      {advisorData && !isGrokLive && advisorData?.grokStatus?.reason?.includes('403') && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Fallback Active:</strong> Running on SellerSync ML Growth Strategist because your xAI Grok team needs credits activated on console.x.ai. Live Grok reasoning activates automatically once topped up.
          </span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {loading && !playbook ? (
        <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 text-brand-400 animate-spin" />
          <span className="text-xs font-medium">Generating profit &amp; growth strategy for {product.name}...</span>
        </div>
      ) : playbook ? (
        <>
          {/* Headline Strategy + Economics Strip */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Strategy Callout (7 cols) */}
            <div className="xl:col-span-7 p-4 rounded-xl bg-gradient-to-br from-brand-950/60 via-slate-950/80 to-slate-900 border border-brand-500/25 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-lg bg-brand-500/15 text-brand-300 shrink-0 mt-0.5">
                  <Compass className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-300 block mb-1">
                    Recommended Growth Strategy
                  </span>
                  <h4 className="text-sm font-bold text-white leading-snug">
                    {playbook.headline}
                  </h4>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {playbook.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Monthly Profit Economics (5 cols) */}
            <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Optimal Selling Price
                  </span>
                  <div className="text-xl font-black text-white mt-0.5">
                    {formatInr(recPrice)}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {compPrice ? `Below ${formatInr(compPrice)} rival` : `${forecast.projectedMargin} margin`}
                  </span>
                </div>
                <span className="p-2 rounded-lg bg-brand-500/10 text-brand-400">
                  <IndianRupee className="w-4 h-4" />
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Est. Monthly Gross Profit
                  </span>
                  <div className="text-xl font-black text-emerald-400 mt-0.5">
                    {formatInr(playbook.estimatedMonthlyProfit)}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    At {forecast.predictedDemand30d} units/mo • {forecast.projectedMargin} margin
                  </span>
                </div>
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Monthly Profit Delta
                  </span>
                  <div
                    className={`text-xl font-black mt-0.5 ${
                      profitUplift >= 0 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {profitUplift >= 0 ? `+${formatInr(profitUplift)}` : formatInr(profitUplift)}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    vs current {formatInr(playbook.baselineMonthlyProfit)}/mo baseline
                  </span>
                </div>
                <span className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Zap className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>

          {/* 4 High-ROI Growth Levers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(playbook.levers || []).map((lever, idx) => {
              const style = getLeverStyle(lever.category);
              const Icon = style.icon;
              return (
                <div
                  key={`${lever.title}-${idx}`}
                  className={`p-4 rounded-xl bg-slate-950/75 border border-slate-800/90 ${style.accent} transition-all flex flex-col justify-between gap-3`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg border ${style.badge}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {lever.category}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          lever.priority === 'High'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {lever.priority} Priority
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white leading-snug">
                      {lever.title}
                    </h4>

                    <ul className="mt-3 space-y-2">
                      {(lever.actionSteps || []).map((step, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Expected Impact:</span>
                    <span className="font-bold text-emerald-400">{lever.expectedImpact}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Wins + Interactive Seller Q&A */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Same-Day Quick Wins (5 cols) */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-300">
                <Zap className="w-3.5 h-3.5" />
                <span>Same-Day Profit Quick Wins</span>
              </div>
              <ul className="space-y-2.5">
                {(playbook.quickWins || []).map((win, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                    <span className="w-5 h-5 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{win}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Interactive Advisor Q&A (7 cols) */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300 mb-2.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ask Seller Growth Advisor</span>
                </div>

                {/* Preset Quick Prompts */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={asking}
                      onClick={() => handleAsk(q)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-brand-500/40 transition-all text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {/* Custom Question Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAsk();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask how to boost sales, optimize ads, bundle SKUs, or plan restocks..."
                    className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  />
                  <button
                    type="submit"
                    disabled={asking || !question.trim()}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-all shrink-0"
                  >
                    {asking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Ask</span>
                  </button>
                </form>
              </div>

              {qaResult && (
                <div className="p-3.5 rounded-xl bg-slate-900/95 border border-indigo-500/30 space-y-2">
                  <div className="text-[11px] font-semibold text-indigo-300">
                    Q: {qaResult.question}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{qaResult.answer}</p>
                  {qaResult.actionItems?.length > 0 && (
                    <ul className="pt-1 space-y-1">
                      {qaResult.actionItems.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-300">
                          <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
};
