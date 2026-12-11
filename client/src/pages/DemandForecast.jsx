import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { ShapExplainerChart } from '../components/ShapExplainerChart';
import { 
  TrendingUp, 
  Sparkles, 
  Package, 
  Check, 
  Sliders, 
  RefreshCw,
  Zap
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';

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
  const forecast = prod?.forecast;

  // Sandbox simulation slider
  const [simulatedPrice, setSimulatedPrice] = useState(prod?.currentPrice || 0);
  const [backendSim, setBackendSim] = useState(null);

  // Sync simulated price if selected product changes
  useEffect(() => {
    if (prod) {
      setSimulatedPrice(prod.currentPrice);
      setBackendSim(null);
    }
  }, [prod?._id, prod?.id, prod?.currentPrice]);

  // Query Category 1 real-time simulation API
  useEffect(() => {
    if (!prod) return;
    let isCancelled = false;
    const timer = setTimeout(async () => {
      try {
        const id = prod._id || prod.id;
        if (id && simulatedPrice > 0) {
          const sim = await api.simulatePrice(id, simulatedPrice);
          if (!isCancelled) {
            setBackendSim(sim);
          }
        }
      } catch (err) {
        // Fall back seamlessly to local calculation
      }
    }, 150);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [prod?._id, prod?.id, simulatedPrice]);

  if (!prod || !forecast) {
    return (
      <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <TrendingUp className="w-10 h-10 text-slate-600 mx-auto" />
        <h2 className="text-lg font-bold text-white">No Products Available for Forecasting</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your inventory is currently empty. Add or import products in My Inventory to view demand forecasts, SHAP price drivers, and price simulations.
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

  const priceDiff = simulatedPrice - prod.currentPrice;
  const elasticityFactor = -1.8;
  const simulatedDemandDeltaPct = ((priceDiff / prod.currentPrice) * elasticityFactor * 100);
  const localDemand30d = Math.max(0, Math.round(forecast.predictedDemand30d * (1 + simulatedDemandDeltaPct / 100)));
  const localMargin = simulatedPrice > 0 ? (((simulatedPrice - prod.costPrice) / simulatedPrice) * 100).toFixed(0) : '0';
  const localRevenue = Math.round(simulatedPrice * localDemand30d);
  const localProfit = Math.round((simulatedPrice - prod.costPrice) * localDemand30d);

  const displayDemand30d = backendSim ? backendSim.simulatedDemand30d : localDemand30d;
  const displayMargin = backendSim ? backendSim.simulatedMarginPct : localMargin;
  const displayRevenue = backendSim ? backendSim.simulatedRevenue : localRevenue;
  const displayProfit = backendSim ? backendSim.simulatedProfit : localProfit;
  const profitDelta = backendSim 
    ? backendSim.profitDelta 
    : (localProfit - Math.round((prod.currentPrice - prod.costPrice) * forecast.predictedDemand30d));

  const isPriceDifferent = Math.abs(prod.currentPrice - forecast.recommendedPrice) > 0.05;

  const baseDailySales = prod.salesLast30Days > 0 ? Math.max(1, Math.round(prod.salesLast30Days / 30)) : 0;
  const optimalDailySales = forecast.predictedDemand30d > 0 ? Math.max(1, Math.round(forecast.predictedDemand30d / 30)) : 0;
  const trendPoints = prod.historicalTrend || [];
  const forecastChartData = [
    { period: "3 Wks Ago", historical: trendPoints[0]?.sales ?? baseDailySales, baselineDemand: null, modelOptimalDemand: null },
    { period: "2 Wks Ago", historical: trendPoints[1]?.sales ?? baseDailySales, baselineDemand: null, modelOptimalDemand: null },
    { period: "Last Wk", historical: trendPoints[2]?.sales ?? baseDailySales, baselineDemand: null, modelOptimalDemand: null },
    { period: "Today", historical: trendPoints[trendPoints.length - 1]?.sales ?? baseDailySales, baselineDemand: baseDailySales, modelOptimalDemand: baseDailySales },
    { period: "In 3 Days", historical: null, baselineDemand: baseDailySales, modelOptimalDemand: optimalDailySales },
    { period: "In 7 Days", historical: null, baselineDemand: baseDailySales, modelOptimalDemand: Math.round(forecast.predictedDemand7d / 7) || optimalDailySales },
    { period: "In 10 Days", historical: null, baselineDemand: baseDailySales, modelOptimalDemand: optimalDailySales },
    { period: "In 14 Days", historical: null, baselineDemand: baseDailySales, modelOptimalDemand: optimalDailySales },
  ];

  return (
    <div className="space-y-6">
      {/* Product Selector Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded bg-brand-500/10 text-brand-400">
              <TrendingUp className="w-4 h-4" />
            </span>
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400 whitespace-nowrap">
              Demand Forecasting
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            {prod.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-400">
            <span>Product Code: <strong className="text-slate-200">{prod.sku}</strong></span>
            <span>•</span>
            <span>Category: <strong className="text-slate-200">{prod.category}</strong></span>
            <span>•</span>
            <span>Your Buying Cost: <strong className="text-slate-200">₹{prod.costPrice.toFixed(2)}</strong></span>
            <span>•</span>
            <span>Stock: <strong className={prod.stock <= prod.lowStockThreshold ? 'text-amber-400' : 'text-emerald-400'}>{prod.stock} units</strong></span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <select
            value={selectedProductId}
            onChange={(e) => {
              setSelectedProductId(e.target.value);
              const next = products.find(p => p.id === e.target.value);
              if (next) setSimulatedPrice(next.currentPrice);
            }}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          >
            {products.map(p => (
              <option key={p.id} value={p.id}>
                {p.name.slice(0, 26)}... (ID: {p.sku})
              </option>
            ))}
          </select>

          <button
            onClick={() => runProductAnalysis(prod.id)}
            disabled={isAnalyzing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-400 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'Recalculating...' : 'Refresh Price'}</span>
          </button>
        </div>
      </div>

      {/* Hero Recommendation Summary Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recommended Price Hero Box */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-950/60 via-slate-900 to-slate-900 border border-brand-500/30 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Recommended Selling Price
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                Best Value
              </span>
            </div>

            <div className="flex items-baseline gap-3 my-2">
              <span className="text-4xl font-extrabold text-white tracking-tight">
                ₹{forecast.recommendedPrice.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                Current: <span className="line-through">₹{prod.currentPrice.toFixed(2)}</span>
              </span>
            </div>

            <div className="mt-3 py-2 px-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Your Profit per Item:</span>
              <span className="font-bold text-emerald-400">{forecast.projectedMargin} Margin</span>
            </div>

            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              {forecast.pricingRationale}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80">
            <button
              onClick={() => updateProductPrice(prod.id, forecast.recommendedPrice)}
              disabled={!isPriceDifferent}
              className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all ${
                isPriceDifferent
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isPriceDifferent ? 'Update to Recommended Price' : 'Price is Already Optimal'}</span>
            </button>
            <p className="text-[10px] text-slate-400 text-center mt-2">
              Clicking will save this price and record it in your Price History.
            </p>
          </div>
        </div>

        {/* Expected Sales & Stock Runway */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Expected Sales & Stock Time Left
            </span>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">Next 7 Days</span>
                <span className="text-2xl font-bold text-white">{forecast.predictedDemand7d}</span>
                <span className="text-[10px] text-emerald-400 block mt-0.5">items expected to sell</span>
              </div>

              <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">Next 30 Days</span>
                <span className="text-2xl font-bold text-white">{forecast.predictedDemand30d}</span>
                <span className="text-[10px] text-brand-400 block mt-0.5">{forecast.demandChangePercent} sales trend</span>
              </div>
            </div>

            <div className="mt-4 p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 block">Stock Time Left:</span>
                <span className={`text-sm font-bold ${
                  forecast.stockRunwayDays <= 5 ? 'text-rose-400' :
                  forecast.stockRunwayDays <= 15 ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  ~{forecast.stockRunwayDays} Days until sold out
                </span>
              </div>
              <div className={`p-2 rounded-lg ${
                forecast.stockRunwayDays <= 5 ? 'bg-rose-500/10 text-rose-400' :
                forecast.stockRunwayDays <= 15 ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'
              }`}>
                <Package className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Try Different Prices Sandbox */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Try Different Prices (Simulator)
              </span>
              <span className="text-[10px] text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                Interactive
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Slide to see how changing your price affects your monthly sales and total profit:
            </p>

            {/* Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Test Price:</span>
                <span className="font-bold text-white text-base">₹{Number(simulatedPrice).toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={Math.round(prod.costPrice * 1.15)}
                max={Math.round(prod.costPrice * 2.8)}
                step="1"
                value={simulatedPrice}
                onChange={(e) => setSimulatedPrice(parseFloat(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Lowest: ₹{(prod.costPrice * 1.15).toFixed(0)}</span>
                <span>Current: ₹{prod.currentPrice.toFixed(0)}</span>
                <span>Highest: ₹{(prod.costPrice * 2.8).toFixed(0)}</span>
              </div>
            </div>

            {/* Simulation Results */}
            <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Est. 30-Day Sales</span>
                <span className="font-bold text-white">{displayDemand30d} items</span>
              </div>
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Profit Margin</span>
                <span className="font-bold text-emerald-400">{displayMargin}%</span>
              </div>
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Total Sales</span>
                <span className="font-bold text-slate-200">₹{Number(displayRevenue).toLocaleString('en-IN')}</span>
              </div>
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Total Profit</span>
                <span className="font-bold text-brand-400">₹{Number(displayProfit).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Profit Delta Badge */}
            <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                <Zap className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                <span>Profit Impact:</span>
              </div>
              <div>
                {profitDelta > 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    +₹{Number(profitDelta).toLocaleString('en-IN')}/mo extra profit
                  </span>
                ) : profitDelta < 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    -₹{Math.abs(profitDelta).toLocaleString('en-IN')}/mo profit loss
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-300">
                    Same as current price
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => updateProductPrice(prod._id || prod.id, simulatedPrice)}
            className="mt-4 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 hover:border-brand-500/40 transition-all flex items-center justify-center gap-2"
          >
            <Check className="w-3.5 h-3.5 text-brand-400" />
            <span>Apply This Price (₹{Number(simulatedPrice).toFixed(2)})</span>
          </button>
        </div>
      </div>

      {/* Projection Trend Chart */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="font-bold text-base text-white">Sales Comparison: Current Price vs Recommended Price</h2>
            <p className="text-xs text-slate-400">See how your sales are expected to increase over the next 14 days with the recommended price</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span> Past Sales
            </span>
            <span className="flex items-center gap-1.5 text-amber-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Sales at Current Price
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> Sales at Recommended Price
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecastChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="period" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '12px' }}
                itemStyle={{ color: '#e2e8f0' }}
              />
              <Line type="monotone" dataKey="historical" stroke="#94a3b8" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="baselineDemand" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="modelOptimalDemand" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SHAP Explainability Engine */}
      <ShapExplainerChart
        shapDrivers={forecast.shapDrivers}
        rationale={forecast.pricingRationale}
        confidenceScore={forecast.confidenceScore}
      />
    </div>
  );
};
