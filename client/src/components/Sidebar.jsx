import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  Boxes, 
  TrendingUp, 
  Users2, 
  History, 
  Sparkles, 
  ShieldCheck
} from 'lucide-react';

export const Sidebar = () => {
  const { activeTab, setActiveTab, products } = useApp();

  const lowStockCount = products.filter(p => p.stock <= p.lowStockThreshold).length;

  const navItems = [
    {
      id: 'dashboard',
      label: 'Home Dashboard',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'inventory',
      label: 'My Inventory',
      icon: Boxes,
      badge: lowStockCount > 0 ? `${lowStockCount} low` : null,
      badgeType: 'warning'
    },
    {
      id: 'forecast',
      label: 'Demand Forecasting',
      icon: TrendingUp,
      badge: null
    },
    {
      id: 'competitors',
      label: 'Competitor Prices',
      icon: Users2,
      badge: null
    },
    {
      id: 'history',
      label: 'Price History',
      icon: History,
      badge: null
    }
  ];

  return (
    <aside className="w-[270px] bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 min-h-[calc(100vh-65px)]">
      <div className="p-4 space-y-6">
        {/* Navigation list */}
        <div className="space-y-1">
          <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Main Menu
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="whitespace-nowrap truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ml-2 ${
                    isActive 
                      ? 'bg-white/20 text-white' 
                      : item.badgeType === 'warning'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : item.badgeType === 'emerald'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Smart Helper Card */}
        <div className="p-3.5 rounded-xl bg-gradient-to-b from-slate-800/80 to-slate-900 border border-slate-700/60 text-xs">
          <div className="flex items-center gap-2 text-brand-400 font-semibold mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart Assistant Active</span>
          </div>
          <p className="text-slate-400 text-[11px] leading-relaxed mb-2.5">
            Compares competitor prices, your stock levels, and ratings to suggest the most profitable price.
          </p>
          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300">
            <div className="p-1.5 bg-slate-950/60 rounded border border-slate-800">
              <span className="text-slate-400 block">Forecast:</span>
              30-Day Sales
            </div>
            <div className="p-1.5 bg-slate-950/60 rounded border border-slate-800">
              <span className="text-slate-400 block">Reasons:</span>
              Full Explanation
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Store Prices Connected
          </span>
          <span className="text-slate-400">Easy View</span>
        </div>
        <p className="text-[10px] text-slate-400">
          Suggestions are advice only. You choose when to update your prices.
        </p>
      </div>
    </aside>
  );
};
