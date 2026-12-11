import React from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { 
  Zap, 
  ChevronDown,
  LogOut,
  CheckCircle2
} from 'lucide-react';

export const Navbar = () => {
  const { products, selectedProductId, setSelectedProductId, notification, setViewMode } = useApp();
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-2.5">
      <div className="flex items-center justify-between gap-4">
        {/* Clean Logo */}
        <div 
          onClick={() => setViewMode('landing')}
          className="flex items-center gap-2.5 cursor-pointer group select-none"
          title="Return to Landing Page"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center shadow-md shadow-brand-500/20 text-white font-bold group-hover:scale-105 transition-transform">
            <Zap className="w-4 h-4 fill-white" />
          </div>
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
            SellerSync
          </span>
        </div>

        {/* Global Product Switcher */}
        <div className="flex-1 max-w-sm mx-4">
          <div className="relative">
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              disabled={products.length === 0}
              className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-3 pr-8 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500/50 appearance-none cursor-pointer hover:border-slate-600 transition-colors truncate disabled:opacity-60"
              title="Active Product"
            >
              {products.length === 0 ? (
                <option value="" className="bg-slate-900 text-slate-400">
                  No products in inventory
                </option>
              ) : (
                products.map(p => (
                  <option key={p.id || p._id} value={p.id || p._id} className="bg-slate-900 text-slate-200">
                    {p.name} (₹{p.currentPrice.toFixed(2)})
                  </option>
                ))
              )}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* User Account / Auth Action */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-brand-600/20 border border-brand-500/30 flex items-center justify-center font-bold text-xs text-brand-300">
                  {user?.name?.slice(0, 2).toUpperCase() || 'SS'}
                </div>
                <div className="hidden sm:block text-left text-xs">
                  <div className="font-semibold text-slate-200 line-clamp-1 max-w-[130px]">
                    {user?.storeName || user?.name || 'Seller Studio'}
                  </div>
                </div>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 border border-slate-700 transition-colors"
                title="Sign out of seller account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal('login')}
              className="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition-all shadow-md shadow-brand-600/25"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Global Notification Banner */}
      {notification && (
        <div className={`mt-2 py-1.5 px-4 rounded-md text-xs font-medium flex items-center gap-2 transition-all ${
          notification.type === 'success' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800' :
          notification.type === 'warning' ? 'bg-amber-950/80 text-amber-300 border border-amber-800' :
          'bg-brand-950/80 text-brand-300 border border-brand-800'
        }`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{notification.message}</span>
        </div>
      )}
    </header>
  );
};
