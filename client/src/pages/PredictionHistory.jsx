import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  History, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight 
} from 'lucide-react';

export const PredictionHistory = () => {
  const { history, updateProductPrice, setSelectedProductId, setActiveTab } = useApp();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded bg-brand-500/10 text-brand-400">
              <History className="w-4 h-4" />
            </span>
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
              Activity History
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Price Change History
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            See previous price recommendations, what price changes were made, and the main reasons behind each suggestion.
          </p>
        </div>

        <div className="text-xs text-slate-400 bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
          Total Recorded Updates: <strong className="text-white">{history.length}</strong>
        </div>
      </div>

      {/* History Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-3">Product Name & ID</th>
                <th className="py-3.5 px-3">Previous Price</th>
                <th className="py-3.5 px-3">Suggested Price</th>
                <th className="py-3.5 px-3">Change</th>
                <th className="py-3.5 px-3">Main Reason</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No price updates recorded yet. Apply a recommended price to see your history here.
                  </td>
                </tr>
              ) : (
                history.map((item) => {
                  const priceDelta = item.recommendedPrice - item.oldPrice;
                  const isPriceIncrease = priceDelta > 0;

                  return (
                    <tr key={item.id || item._id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4 text-slate-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{item.appliedDate}</span>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-200 line-clamp-1">{item.productName}</div>
                        <div className="text-[10px] text-slate-400">ID: {item.sku}</div>
                      </td>

                      <td className="py-3.5 px-3 text-slate-300">
                        ₹{item.oldPrice.toFixed(2)}
                      </td>

                      <td className="py-3.5 px-3 font-bold text-white">
                        ₹{item.recommendedPrice.toFixed(2)}
                      </td>

                      <td className="py-3.5 px-3 font-semibold">
                        <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full ${
                          isPriceIncrease ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
                        }`}>
                          {isPriceIncrease ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                          {isPriceIncrease ? `+₹${priceDelta.toFixed(2)}` : `-₹${Math.abs(priceDelta).toFixed(2)}`}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-slate-300 max-w-xs">
                        <div className="line-clamp-1 text-xs">{item.primaryDriver}</div>
                        <span className="text-[10px] text-slate-400">Confidence: {item.confidence}</span>
                      </td>

                      <td className="py-3.5 px-3">
                        {item.status === 'Applied' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" />
                            Price Updated
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Clock className="w-3 h-3" />
                            Needs Review
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {item.status === 'Pending Review' ? (
                          <button
                            onClick={() => updateProductPrice(item.productId, item.recommendedPrice)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors"
                          >
                            Use This Price
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedProductId(item.productId);
                              setActiveTab('forecast');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
                          >
                            View Details
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
