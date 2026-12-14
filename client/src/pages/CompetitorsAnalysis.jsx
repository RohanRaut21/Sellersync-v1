import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Users2, 
  Award, 
  RefreshCw,
  Star
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Cell 
} from 'recharts';

export const CompetitorsAnalysis = () => {
  const { 
    products, 
    selectedProductId, 
    setSelectedProductId, 
    selectedProduct, 
    setActiveTab, 
    runProductAnalysis, 
    isAnalyzing 
  } = useApp();

  const prod = selectedProduct;

  if (!prod) {
    return (
      <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
        <Users2 className="w-10 h-10 text-slate-600 mx-auto" />
        <h2 className="text-lg font-bold text-white">No Products to Compare</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your inventory is currently empty. Add or import products in My Inventory to track competitor prices across Amazon.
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

  const competitors = prod.competitors || [];
  const primaryComp = competitors[0] || { name: 'Amazon Listing', price: prod.currentPrice, marketplace: 'Amazon' };
  const recommendedPrice = Number(prod.forecast?.recommendedPrice ?? prod.currentPrice);
  const formatPrice = (price) => `₹${Number(price).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

  // Price comparison chart data
  const chartData = [
    { label: 'Your price', detail: 'Your current selling price', price: Number(prod.currentPrice), type: 'seller' },
    ...competitors.map((c, index) => ({
      label: `Competitor ${index + 1}`,
      detail: `${c.name} (${c.marketplace})`,
      price: Number(c.price),
      type: 'competitor',
      marketplace: c.marketplace
    })),
    { label: 'AI suggested', detail: 'Recommended selling price', price: recommendedPrice, type: 'ai' }
  ];
  const competitorPrices = competitors.map(c => Number(c.price)).filter(price => Number.isFinite(price) && price > 0);
  const lowestCompetitorPrice = competitorPrices.length ? Math.min(...competitorPrices) : null;
  const chartMax = Math.max(...chartData.map(item => item.price).filter(Number.isFinite), 1) * 1.15;
  const chartHeight = Math.max(220, chartData.length * 48);
  const priceDelta = recommendedPrice - Number(prod.currentPrice);

  // Buy Box estimation
  const isWinningBuyBox = prod.currentPrice <= (primaryComp?.price || 0) && prod.stock > 0;
  const priceDiff = prod.currentPrice - (primaryComp?.price || prod.currentPrice);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded bg-emerald-500/10 text-emerald-400">
              <Users2 className="w-4 h-4" />
            </span>
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
              Competitor Price Checker
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Competitor Prices for: {prod.name}
          </h1>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
            <span>Comparing current prices on <strong>Amazon</strong></span>
          </div>
        </div>

        {/* Product selector and Refresh */}
        <div className="flex items-center gap-3">
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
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
            <span>{isAnalyzing ? 'Updating...' : 'Check Competitors'}</span>
          </button>
        </div>
      </div>

      {/* Top Benchmark KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Your Price Card */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
            Your Current Price
          </span>
          <div className="text-2xl font-bold text-white mb-1">
            ₹{prod.currentPrice.toFixed(2)}
          </div>
          <span className="text-xs text-slate-400">
            Your Cost: ₹{prod.costPrice.toFixed(2)} ({(((prod.currentPrice - prod.costPrice)/prod.currentPrice)*100).toFixed(0)}% profit)
          </span>
        </div>

        {/* Amazon Competitor Price */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
            Competitor Price
          </span>
          <div className="text-2xl font-bold text-amber-400 mb-1">
            ₹{Number(primaryComp?.price || 0).toFixed(2)}
          </div>
          <span className="text-xs text-slate-400 line-clamp-1">
            {primaryComp?.name} ({primaryComp?.marketplace})
          </span>
        </div>

        {/* Buy Box Status Card */}
        <div className={`p-5 rounded-2xl border ${
          isWinningBuyBox 
            ? 'bg-emerald-950/30 border-emerald-500/30' 
            : 'bg-rose-950/30 border-rose-500/30'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Top Offer Position
            </span>
            <Award className={`w-4 h-4 ${isWinningBuyBox ? 'text-emerald-400' : 'text-rose-400'}`} />
          </div>
          <div className={`text-xl font-bold ${isWinningBuyBox ? 'text-emerald-400' : 'text-rose-400'} mb-1`}>
            {isWinningBuyBox ? 'Best Deal (Top Seller)' : 'Competitor Has Lower Price'}
          </div>
          <span className="text-xs text-slate-300">
            {isWinningBuyBox 
              ? 'You match or beat the Amazon competitor price' 
              : `+₹${priceDiff.toFixed(2)} higher than Amazon competitor`}
          </span>
        </div>
      </div>

      {/* Price Corridor Chart */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 shadow-xl shadow-black/10">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-1.5 h-5 rounded-full bg-brand-400" />
              <h2 className="font-bold text-base text-white">Price Comparison</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                {competitors.length} {competitors.length === 1 ? 'competitor' : 'competitors'}
              </span>
            </div>
            <p className="text-xs text-slate-400">Compare your current price with tracked Amazon offers and the AI recommendation.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
            <span className="flex items-center gap-1.5 text-blue-300">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span> Your price
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-slate-500"></span> Competitors
            </span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span> AI suggested
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px]" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 28, left: 0, bottom: 8 }} barCategoryGap={16}>
                <CartesianGrid horizontal={false} strokeDasharray="3 5" stroke="#263449" />
                <XAxis
                  type="number"
                  domain={[0, chartMax]}
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `₹${value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}`}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={92}
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }}
                  contentStyle={{ backgroundColor: '#0b1220', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '12px', padding: '10px 12px' }}
                  labelStyle={{ color: '#94a3b8', marginBottom: 4 }}
                  itemStyle={{ color: '#f8fafc', fontWeight: 700 }}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.detail || ''}
                  formatter={(value) => [formatPrice(value), 'Selling price']}
                />
                <Bar dataKey="price" radius={[0, 6, 6, 0]} barSize={20}>
                  {chartData.map((entry, index) => {
                    let fill = '#64748b';
                    if (entry.type === 'seller') fill = '#3b82f6';
                    if (entry.type === 'ai') fill = '#10b981';
                    return <Cell key={`cell-${index}`} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Your current price</p>
            <p className="text-sm font-bold text-blue-300 mt-1">{formatPrice(prod.currentPrice)}</p>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Lowest competitor</p>
            <p className="text-sm font-bold text-slate-200 mt-1">
              {lowestCompetitorPrice === null ? 'No offers tracked' : formatPrice(lowestCompetitorPrice)}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-500/[0.07] border border-emerald-500/20 px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-emerald-400/70">AI suggested price</p>
            <div className="flex flex-wrap items-baseline gap-x-2 mt-1">
              <p className="text-sm font-bold text-emerald-300">{formatPrice(recommendedPrice)}</p>
              <span className={`text-[10px] font-medium ${priceDelta <= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                {priceDelta === 0 ? 'No change' : `${priceDelta < 0 ? '−' : '+'}${formatPrice(Math.abs(priceDelta))} vs current`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Competitor Listings Detailed Table */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-base text-white">Competitor Price List</h2>
            <p className="text-xs text-slate-400">Real-time competitor prices, delivery speeds, and customer ratings</p>
          </div>
          <span className="text-xs text-slate-400">
            {competitors.length} Competitors Tracked
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Competitor Store</th>
                <th className="py-3 px-3">Platform</th>
                <th className="py-3 px-3">Their Price</th>
                <th className="py-3 px-3">Difference vs You</th>
                <th className="py-3 px-3">Customer Rating</th>
                <th className="py-3 px-3">Delivery & Stock</th>
                <th className="py-3 px-3 text-right">Advice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {competitors.map((comp) => {
                const diff = +(comp.price - prod.currentPrice).toFixed(2);
                const isUnder = diff < 0;

                return (
                  <tr key={comp.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-200">{comp.name}</div>
                      <div className="text-[10px] text-slate-400">Seller ID: {comp.id}</div>
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded font-semibold text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        Amazon
                      </span>
                    </td>

                    <td className="py-3.5 px-3 font-bold text-white text-sm">
                      ₹{comp.price.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-3 font-medium">
                      {isUnder ? (
                        <span className="text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded text-[11px]">
                          Cheaper by ₹{Math.abs(diff).toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                          Higher by +₹{diff.toFixed(2)}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1 font-semibold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{comp.rating}</span>
                        <span className="text-slate-400 font-normal text-[10px]">({comp.reviews} reviews)</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="text-slate-200 text-xs font-medium">{comp.delivery}</div>
                      <div className="text-[10px] text-slate-400">{comp.stockStatus}</div>
                    </td>

                    <td className="py-3.5 px-3 text-right">
                      {isUnder ? (
                        <button
                          onClick={() => setActiveTab('forecast')}
                          className="text-[11px] font-semibold text-brand-400 hover:text-brand-300 underline"
                        >
                          Check Best Price &rarr;
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-400 font-medium">
                          You are cheaper
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
