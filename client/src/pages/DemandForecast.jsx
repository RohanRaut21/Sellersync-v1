import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ShapExplainerChart } from '../components/ShapExplainerChart';
import { SellerGrowthAdvisor } from '../components/SellerGrowthAdvisor';
import {
  Activity,
  ArrowLeft,
  Boxes,
  Check,
  Flame,
  IndianRupee,
  Package,
  RefreshCw,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  Users2
} from 'lucide-react';

const AnimatedScoreCounter = ({ target }) => {
  const [display, setDisplay] = useState(target || 0);
  const prevRef = useRef(target || 0);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = Number.isFinite(target) ? target : 0;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const duration = 650;
    const startTime = performance.now();
    let frameId = null;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [target]);

  return <span>{display}</span>;
};

const deriveFallbackStage1 = (prod) => {
  const comps = prod.competitors || [];
  const compPrices = comps.length > 0 ? comps.map(c => c.price) : [prod.currentPrice];
  const compPrice = compPrices[0];
  const compRatings = comps.length > 0 ? comps.map(c => c.rating ?? 4.2) : [4.2];
  const compRating = compRatings.reduce((a, b) => a + b, 0) / compRatings.length;
  const inStockCount = comps.filter(c => !String(c.stockStatus || '').toLowerCase().includes('out of stock')).length;
  const compInStockPct = comps.length > 0 ? Math.round((inStockCount / comps.length) * 100) : 100;
  const threshold = prod.lowStockThreshold ?? 20;

  return {
    ownPrice: prod.currentPrice,
    priceRatioVsCompetitor: +(prod.currentPrice / Math.max(compPrice, 0.01)).toFixed(2),
    ownStock: prod.stock,
    lowStockThreshold: threshold,
    ownStockStatus: prod.stock === 0 ? 'Out of Stock' : prod.stock <= threshold ? 'Low Stock' : 'In Stock',
    competitorPrice: +compPrice.toFixed(2),
    competitorCount: comps.length,
    competitorInStockPct: compInStockPct,
    competitorStockSummary: comps.length > 0 ? `${inStockCount} of ${comps.length} In Stock` : 'No competitor tracked',
    productCategory: prod.category || 'General',
    ownRating: prod.rating ?? 4.5,
    reviewCount: prod.reviewCount ?? 0,
    competitorRating: +compRating.toFixed(2),
    seasonalTrendIndex: 1.0,
    matchedBrand: prod.brand || 'Generic / Unbranded',
    brandPopularityTier: 'Generic'
  };
};

export const DemandForecast = () => {
  const {
    products,
    selectedProductId,
    setSelectedProductId,
    selectedProduct,
    setActiveTab,
    updateProductPrice,
    runProductAnalysis,
    isAnalyzing
  } = useApp();

  const prod = selectedProduct;
  const prodId = prod?._id || prod?.id;
  const forecast = prod?.forecast;

  // Run real-time Amazon competitor sync + Stage 1/2 ML evaluation whenever the selected product opens
  useEffect(() => {
    if (!prodId || String(prodId).startsWith('prod-')) return;
    runProductAnalysis(prodId, { silent: true, syncCompetitors: true });
  }, [prodId]);

  if (!prod || !forecast) {
    return (
      <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <TrendingUp className="w-10 h-10 text-slate-600 mx-auto" />
        <h2 className="text-lg font-bold text-white">No Products Available for Forecasting</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your inventory is empty. Add or import products in My Inventory to run real-time Stage 1 demand scoring and Stage 2 price optimization.
        </p>
        <button
          onClick={() => setActiveTab('inventory')}
          className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
        >
          Go to My Inventory
        </button>
      </div>
    );
  }

  const s1 = forecast.stage1Features || deriveFallbackStage1(prod);
  const demandScore = Math.max(0, Math.min(100, forecast.demandScore ?? 65));
  const demandTier =
    forecast.demandTier ||
    (demandScore >= 80
      ? 'Surging Demand'
      : demandScore >= 62
      ? 'High Demand'
      : demandScore >= 40
      ? 'Moderate Demand'
      : 'Low Demand');

  const isPriceDifferent = Math.abs(prod.currentPrice - forecast.recommendedPrice) > 0.05;

  // Radial gauge geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (demandScore / 100) * circumference;

  const scorePalette =
    demandScore >= 75
      ? {
          stroke: '#10b981',
          glow: 'shadow-emerald-500/20',
          badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          text: 'text-emerald-400'
        }
      : demandScore >= 55
      ? {
          stroke: '#0ea5e9',
          glow: 'shadow-sky-500/20',
          badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
          text: 'text-sky-400'
        }
      : demandScore >= 35
      ? {
          stroke: '#f59e0b',
          glow: 'shadow-amber-500/20',
          badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          text: 'text-amber-400'
        }
      : {
          stroke: '#f43f5e',
          glow: 'shadow-rose-500/20',
          badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
          text: 'text-rose-400'
        };

  const stockBadgeClass =
    s1.ownStockStatus === 'Out of Stock'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : s1.ownStockStatus === 'Low Stock'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

  const seasonalPct = Math.min(100, Math.max(10, Math.round(((s1.seasonalTrendIndex - 0.7) / 0.9) * 100)));

  return (
    <div className="space-y-6">
      {/* Compact Real-Time Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('inventory')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Inventory</span>
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-semibold">
              <span className={`w-2 h-2 rounded-full ${isAnalyzing ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
              {isAnalyzing
                ? 'Evaluating Stage 1 ML...'
                : forecast.inferenceMs
                ? `Real-Time Stage 1 ML • ${forecast.inferenceMs}ms`
                : 'Real-Time Stage 1 ML'}
            </span>
          </div>

          <h1 className="text-xl font-extrabold text-white tracking-tight">{prod.name}</h1>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
            <span>SKU: <strong className="text-slate-200 font-mono">{prod.sku}</strong></span>
            <span>•</span>
            <span>Category: <strong className="text-slate-200">{s1.productCategory}</strong></span>
            <span>•</span>
            <span>Brand: <strong className="text-brand-300">{s1.matchedBrand}</strong></span>
            <span>•</span>
            <span>Marketplace: <strong className="text-amber-300">Amazon</strong></span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50 max-w-xs"
          >
            {products.map((p) => {
              const id = p._id || p.id;
              return (
                <option key={id} value={id}>
                  {p.name.slice(0, 30)} ({p.sku})
                </option>
              );
            })}
          </select>

          <button
            onClick={() => runProductAnalysis(prodId, { silent: false, syncCompetitors: true })}
            disabled={isAnalyzing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-400 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'Running...' : 'Recalculate Live'}</span>
          </button>
        </div>
      </div>

      {/* Hero Row: Stage 1 Animated Demand Score + Stage 2 Optimal Price */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stage 1: Animated Demand Score Gauge (7 cols) */}
        <div className={`lg:col-span-7 p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 shadow-xl ${scorePalette.glow} flex flex-col justify-between relative overflow-hidden`}>
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-brand-500/5 blur-3xl pointer-events-none" />

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-brand-500/10 text-brand-400">
                <Activity className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                  Stage 1 Calculated Demand Score
                </h2>
                <p className="text-[11px] text-slate-400">
                  XGBoost real-time demand prediction from all 7 live market & seasonal signals
                </p>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-[11px] font-bold border ${scorePalette.badge}`}>
              {demandTier}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-2">
            {/* Animated Radial Gauge */}
            <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
              <svg className="w-40 h-40 -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="12"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={scorePalette.stroke}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{
                    transition: 'stroke-dashoffset 750ms cubic-bezier(0.22, 1, 0.36, 1), stroke 400ms ease'
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className={`text-4xl font-black tracking-tight ${scorePalette.text}`}>
                  <AnimatedScoreCounter target={demandScore} />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  / 100 Score
                </span>
              </div>
            </div>

            {/* Demand Volume Breakdown */}
            <div className="grid grid-cols-3 gap-3 w-full">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 transition-all hover:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                  7-Day Demand
                </span>
                <div className="text-2xl font-extrabold text-white">{forecast.predictedDemand7d}</div>
                <span className="text-[10px] text-emerald-400">units expected</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 transition-all hover:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                  30-Day Demand
                </span>
                <div className="text-2xl font-extrabold text-white">{forecast.predictedDemand30d}</div>
                <span className="text-[10px] text-brand-400">{forecast.demandChangePercent}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 transition-all hover:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                  Stock Runway
                </span>
                <div className={`text-2xl font-extrabold ${
                  forecast.stockRunwayDays <= 5
                    ? 'text-rose-400'
                    : forecast.stockRunwayDays <= 15
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}>
                  {forecast.stockRunwayDays}d
                </div>
                <span className="text-[10px] text-slate-400">until sold out</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stage 2: Optimal Profit Price Recommendation (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-gradient-to-br from-brand-950/60 via-slate-900 to-slate-900 border border-brand-500/30 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Stage 2 Optimal Selling Price
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30">
                {forecast.confidenceScore}% Confidence
              </span>
            </div>

            <div className="flex items-baseline gap-3 my-2">
              <span className="text-4xl font-extrabold text-white tracking-tight">
                ₹{Number(forecast.recommendedPrice).toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                Current: <span className="line-through">₹{prod.currentPrice.toFixed(2)}</span>
              </span>
            </div>

            <div className="mt-3 py-2 px-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Projected Profit Margin:</span>
              <span className="font-bold text-emerald-400">{forecast.projectedMargin}</span>
            </div>

            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              {forecast.pricingRationale}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800/80">
            <button
              onClick={() => updateProductPrice(prodId, forecast.recommendedPrice)}
              disabled={!isPriceDifferent}
              className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all ${
                isPriceDifferent
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isPriceDifferent ? 'Apply Recommended Price' : 'Price is Already Optimal'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real-Time Stage 1 Input Features Panel (All 7 Inputs) */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Stage 1 ML Input Features (Live Feed)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time feature values passed into the XGBoost demand model for this product
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
            7 Active Feature Signals
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Own Price */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider">1. Own Price</span>
              <IndianRupee className="w-4 h-4 text-brand-400" />
            </div>
            <div className="text-xl font-extrabold text-white">₹{Number(s1.ownPrice).toLocaleString('en-IN')}</div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              {s1.priceRatioVsCompetitor}x vs Amazon competitor
            </span>
          </div>

          {/* 2. Own Stock Status */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider">2. Own Stock Status</span>
              <Package className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${stockBadgeClass}`}>
                {s1.ownStockStatus}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-2 block">
              {s1.ownStock} units on hand (limit: {s1.lowStockThreshold})
            </span>
          </div>

          {/* 3. Competitor Price */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider">3. Competitor Price</span>
              <TrendingUp className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl font-extrabold text-amber-400">
              ₹{Number(s1.competitorPrice).toLocaleString('en-IN')}
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Selected Amazon product price
            </span>
          </div>

          {/* 4. Competitor Stock */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider">4. Competitor Stock</span>
              <Users2 className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-xl font-extrabold text-white">{s1.competitorInStockPct}% In Stock</div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-700"
                style={{ width: `${s1.competitorInStockPct}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1.5 block">{s1.competitorStockSummary}</span>
          </div>

          {/* 5. Product Category */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider">5. Product Category</span>
              <Boxes className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-base font-bold text-white truncate">{s1.productCategory}</div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Amazon marketplace catalog
            </span>
          </div>

          {/* 6. Rating & Reviews (SerpApi) */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider">6. Rating & Reviews</span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            </div>
            <div className="text-xl font-extrabold text-white">
              {Number(s1.ownRating).toFixed(1)}★{' '}
              <span className="text-xs font-medium text-slate-400">
                ({Number(s1.reviewCount).toLocaleString('en-IN')})
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Competitor rating: {Number(s1.competitorRating).toFixed(1)}★
            </span>
          </div>

          {/* 7. Seasonal Trend Index (2 cols on lg so grid balances cleanly) */}
          <div className="sm:col-span-2 p-4 rounded-xl bg-gradient-to-r from-slate-950 via-slate-950 to-brand-950/30 border border-slate-800 hover:border-brand-500/40 transition-all duration-300 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                7. Seasonal Trend Index (Static Amazon DB)
              </span>
              <Tag className="w-4 h-4 text-emerald-400" />
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-black text-emerald-400">
                  {Number(s1.seasonalTrendIndex).toFixed(2)}x
                </span>
                <span className="text-xs font-semibold text-slate-200">
                  {s1.matchedBrand}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/15 text-brand-300 border border-brand-500/30">
                  {s1.brandPopularityTier} Brand Tier
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Category & brand popularity multiplier
              </span>
            </div>

            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-gradient-to-r from-brand-500 to-emerald-400 rounded-full transition-all duration-700"
                style={{ width: `${seasonalPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stage 2 Pricing Decision Drivers (TreeSHAP) */}
      <ShapExplainerChart
        shapDrivers={forecast.shapDrivers}
        rationale={forecast.pricingRationale}
        confidenceScore={forecast.confidenceScore}
        recommendedPrice={forecast.recommendedPrice}
        currentPrice={prod.currentPrice}
        competitorPrice={s1?.competitorPrice}
      />

      {/* AI Profit & Growth Playbook (Grok Strategist) */}
      <SellerGrowthAdvisor
        product={prod}
        forecast={forecast}
        stage1Features={s1}
        onApplyPrice={updateProductPrice}
      />
    </div>
  );
};
