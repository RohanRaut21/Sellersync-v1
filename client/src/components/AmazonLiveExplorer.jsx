import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { 
  Search, 
  ExternalLink, 
  RefreshCw, 
  Key, 
  Star, 
  ShoppingBag, 
  Check, 
  Copy, 
  ArrowUpRight, 
  ArrowDownRight, 
  Globe, 
  Sparkles, 
  AlertCircle,
  TrendingUp,
  Tag
} from 'lucide-react';

export const AmazonLiveExplorer = ({ isLandingPreview = false }) => {
  const { products, selectedProductId, setActiveTab, setNotification } = useApp?.() || {};

  const currentProduct = products?.find(p => (p.id === selectedProductId || p._id === selectedProductId)) || products?.[0];

  const [query, setQuery] = useState(currentProduct?.name || 'OnePlus Nord');
  const [domain, setDomain] = useState('amazon.in');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('sellersync_serpapi_key') || '');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey);

  const [resultsData, setResultsData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedAsin, setCopiedAsin] = useState(null);

  const handleSearch = async (overrideQuery = null, overrideDomain = null) => {
    const q = (overrideQuery !== null ? overrideQuery : query).trim();
    const d = overrideDomain !== null ? overrideDomain : domain;

    if (!q) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.searchAmazon(q, d, apiKey);
      if (res && res.results) {
        setResultsData(res);
      }
    } catch (err) {
      setError(err.message || 'Failed to search Amazon market data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initial search on mount
    handleSearch(query, domain);
  }, []);

  const handleSaveApiKey = () => {
    const cleanKey = tempKey.trim();
    setApiKey(cleanKey);
    if (cleanKey) {
      localStorage.setItem('sellersync_serpapi_key', cleanKey);
    } else {
      localStorage.removeItem('sellersync_serpapi_key');
    }
    setShowKeyModal(false);
    // Re-run search with new key
    setTimeout(() => {
      handleSearch();
    }, 100);
  };

  const handleCopyAsin = (asin) => {
    navigator.clipboard.writeText(asin);
    setCopiedAsin(asin);
    setTimeout(() => setCopiedAsin(null), 2000);
  };

  const handleTrackCompetitor = (item) => {
    if (setNotification) {
      setNotification({
        type: 'success',
        message: `Amazon listing "${item.title.slice(0, 30)}..." (${item.priceRaw}) added to live tracking feed!`
      });
    }
    if (setActiveTab) {
      setActiveTab('competitors');
    }
  };

  // Quick suggestion chips
  const quickChips = [
    ...(products?.slice(0, 3).map(p => ({ label: p.name.split(' ').slice(0, 3).join(' '), query: p.name })) || []),
    { label: 'OnePlus 12R', query: 'OnePlus 12R' },
    { label: 'Sony Headphones', query: 'Sony WH-1000XM5' },
    { label: 'Apple Watch', query: 'Apple Watch Series 9' },
    { label: 'Wireless Earbuds', query: 'wireless earbuds' }
  ];

  // Filter out persistent tracking ads, sponsored clicks, and unwanted cards
  const isExcludedCard = (item) => {
    if (!item) return true;
    if (item.sponsored || item.is_sponsored || item.is_ad) return true;

    const asin = (item.asin || '').toUpperCase();
    if (asin === 'B0F6VB8K86') return true;

    const link = (item.link || '').toLowerCase();
    if (
      link.includes('/sspa/click') || 
      link.includes('sspa') || 
      link.includes('sp_atf') || 
      link.includes('sp_csd') ||
      link.includes('ref=sr_1_2_sspa')
    ) {
      return true;
    }

    const title = (item.title || '').toLowerCase();
    if (
      title.includes('dark edition 35 l') ||
      title.includes('fits 15.6 inch laptop | padded shoulder straps') ||
      title.includes('wildcraft-backpack') ||
      (title.includes('wildcraft') && title.includes('35 l')) ||
      (title.includes('laptop backpack') && title.includes('anti-theft') && title.includes('dark black'))
    ) {
      return true;
    }

    return false;
  };

  const visibleResults = (resultsData?.results || []).filter(item => !isExcludedCard(item));

  return (
    <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm relative overflow-hidden">
      {/* Background Accent glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Real-Time Amazon Intelligence</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-brand-500/10 text-brand-400 border border-brand-500/20">
              Live Market Sync
            </span>
            {resultsData && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                resultsData.mode === 'live'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
              }`}>
                {resultsData.mode === 'live' ? '● Live Market Stream' : '⚡ Interactive Feed'}
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Explore Real-Time Amazon Market Data
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Query live Amazon product listings, monitor competitor pricing, review ratings, and track ASIN buy-boxes.
          </p>
        </div>

        {/* Action Controls (hidden on public landing preview) */}
        {!isLandingPreview && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setTempKey(apiKey);
                setShowKeyModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors"
              title="Configure Live Data API Key"
            >
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>{apiKey ? 'Live Key Active' : 'Connect Live Feed'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Search Bar & Region Switcher */}
      <div className="flex flex-col sm:flex-row items-center gap-2.5 mb-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search Amazon (e.g., OnePlus Nord, Sony Headphones, Nike Pegasus...)"
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
          />
        </div>

        {/* Region Domain Selector */}
        <div className="relative w-full sm:w-auto">
          <select
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              handleSearch(query, e.target.value);
            }}
            className="w-full sm:w-44 bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
          >
            <option value="amazon.in">Amazon India (amazon.in)</option>
            <option value="amazon.com">Amazon US (amazon.com)</option>
            <option value="amazon.co.uk">Amazon UK (amazon.co.uk)</option>
            <option value="amazon.de">Amazon Germany (amazon.de)</option>
          </select>
        </div>

        {/* Search Submit */}
        <button
          onClick={() => handleSearch()}
          disabled={isLoading}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold text-xs transition-all shadow-md shadow-brand-600/30 flex items-center justify-center gap-2 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Searching...' : 'Search Amazon'}</span>
        </button>
      </div>

      {/* Quick Explore Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5 text-xs">
        <span className="text-slate-400 text-[11px] font-semibold shrink-0">Popular:</span>
        {quickChips.map((chip, i) => (
          <button
            key={i}
            onClick={() => {
              setQuery(chip.query);
              handleSearch(chip.query, domain);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 hover:text-brand-300 border border-slate-700/70 text-slate-300 text-[11px] font-medium transition-colors shrink-0 whitespace-nowrap"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Catalog Comparison Context Bar */}
      {currentProduct && !isLandingPreview && (
        <div className="mb-5 p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Comparing Against Your Active Item:</span>
            <span className="font-bold text-white">{currentProduct.name}</span>
            <span className="px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 font-mono text-[11px]">
              ₹{currentProduct.currentPrice.toFixed(2)}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Real-time price difference calculated automatically per card below
          </span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="p-4 mb-4 rounded-xl bg-rose-950/40 border border-rose-900/60 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Grid */}
      {isLoading ? (
        <div className="py-16 text-center">
          <RefreshCw className="w-8 h-8 text-brand-400 animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-white">Fetching live listings from Amazon...</p>
          <p className="text-xs text-slate-400 mt-1">Loading product rankings, prices, ratings, and delivery terms</p>
        </div>
      ) : visibleResults.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleResults.map((item, idx) => {
            // Price difference vs current seller price
            const sellerPrice = currentProduct?.currentPrice || 0;
            const diff = sellerPrice > 0 && item.price > 0 ? +(item.price - sellerPrice).toFixed(2) : null;
            const isAmazonCheaper = diff !== null && diff < 0;
            const isAmazonMoreExpensive = diff !== null && diff > 0;

            return (
              <div 
                key={item.asin || idx}
                className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 hover:border-brand-500/40 hover:shadow-lg hover:shadow-brand-950/30 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-slate-800/70">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center text-[11px] font-bold">
                        #{item.position || idx + 1}
                      </span>
                      {item.badge && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          {item.badge}
                        </span>
                      )}
                      {item.isPrime && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-blue-500/15 text-blue-400 border border-blue-500/30">
                          Prime
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleCopyAsin(item.asin)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors shrink-0"
                      title="Click to copy ASIN"
                    >
                      <span>{item.asin}</span>
                      {copiedAsin === item.asin ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-500" />
                      )}
                    </button>
                  </div>

                  {/* Product Image & Title */}
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-slate-900 border border-slate-800/90 overflow-hidden shrink-0 flex items-center justify-center p-1.5 shadow-inner">
                      <img 
                        src={item.thumbnail} 
                        alt={item.title} 
                        className="w-full h-full object-contain rounded-lg group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop&q=60';
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <a 
                        href={item.link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-slate-100 hover:text-brand-300 line-clamp-3 leading-snug transition-colors inline-flex items-start gap-1"
                        title={item.title}
                      >
                        <span>{item.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-60 mt-0.5" />
                      </a>

                      {/* Ratings */}
                      <div className="flex items-center gap-2 mt-2.5 text-xs">
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{item.rating}</span>
                        </div>
                        <span className="text-slate-400 text-[11px]">
                          ({item.reviews ? item.reviews.toLocaleString('en-IN') : 'No'} reviews)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing Comparison */}
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800/80 mb-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-slate-400 text-xs font-medium">Amazon Price</span>
                      <span className="text-lg font-extrabold text-white tracking-tight">
                        {item.priceRaw}
                      </span>
                    </div>

                    {diff !== null && !isLandingPreview && (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">vs Your Price (₹{sellerPrice.toFixed(2)}):</span>
                        <span className={`font-semibold flex items-center gap-0.5 ${
                          isAmazonCheaper 
                            ? 'text-rose-400' 
                            : isAmazonMoreExpensive 
                            ? 'text-emerald-400' 
                            : 'text-slate-300'
                        }`}>
                          {isAmazonCheaper && <ArrowDownRight className="w-3.5 h-3.5" />}
                          {isAmazonMoreExpensive && <ArrowUpRight className="w-3.5 h-3.5" />}
                          {isAmazonCheaper 
                            ? `Amazon is ₹${Math.abs(diff).toFixed(2)} cheaper`
                            : isAmazonMoreExpensive
                            ? `Amazon is +₹${diff.toFixed(2)} higher`
                            : 'Exact Price Match'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Delivery terms */}
                  {item.delivery && (
                    <p className="text-[11px] text-slate-400 mb-3.5 line-clamp-1 flex items-center gap-1.5">
                      <span>🚚</span>
                      <span>{item.delivery}</span>
                    </p>
                  )}
                </div>

                {/* Card Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-800/70">
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Amazon Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    onClick={() => handleTrackCompetitor(item)}
                    className="py-2 px-3 rounded-xl bg-brand-600/20 hover:bg-brand-600/30 text-brand-300 hover:text-white border border-brand-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Track Price</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-slate-400 text-xs">
          <p>No products found for "{query}". Try a different keyword like "OnePlus", "Smartwatch", or "Earbuds".</p>
        </div>
      )}

      {/* Live Data Key Configuration Modal */}
      {showKeyModal && !isLandingPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Connect Live Market Feed</h3>
                <p className="text-xs text-slate-400">Enable real-time Amazon search data</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Enter your live market data API key to stream real-time Amazon listings. When no key is provided, SellerSync serves curated market data in interactive mode.
            </p>

            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Live Data API Key
                </label>
                <input
                  type="text"
                  value={tempKey}
                  onChange={(e) => setTempKey(e.target.value)}
                  placeholder="Paste API key..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowKeyModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveApiKey}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md shadow-brand-600/30 transition-all"
              >
                Save & Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
