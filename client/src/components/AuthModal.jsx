import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { 
  Zap, 
  X, 
  Lock, 
  Mail, 
  Store, 
  User as UserIcon, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

export const AuthModal = () => {
  const { 
    isAuthModalOpen, 
    closeAuthModal, 
    authModalMode, 
    setAuthModalMode, 
    login, 
    register, 
    isLoading, 
    authError, 
    setAuthError 
  } = useAuth();

  const { setViewMode, showNotification } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [connectedMarketplaces, setConnectedMarketplaces] = useState(['Amazon', 'Flipkart']);

  if (!isAuthModalOpen) return null;

  const handleFillDemo = () => {
    setEmail('seller@sellersync.ai');
    setPassword('password123');
    setAuthError(null);
  };

  const handleMarketplaceToggle = (marketplace) => {
    if (connectedMarketplaces.includes(marketplace)) {
      if (connectedMarketplaces.length > 1) {
        setConnectedMarketplaces(connectedMarketplaces.filter(m => m !== marketplace));
      }
    } else {
      setConnectedMarketplaces([...connectedMarketplaces, marketplace]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (authModalMode === 'login') {
        await login(email, password);
        showNotification("Welcome back! Logged in successfully.", "success");
      } else {
        await register({
          name,
          email,
          password,
          storeName,
          connectedMarketplaces
        });
        showNotification("Account created! Welcome to SellerSync.", "success");
      }
      setViewMode('app');
    } catch (err) {
      // Error handled in AuthContext and displayed in modal
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-brand-500/10 blur-[80px] pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 text-white font-bold mb-3 shadow-lg shadow-brand-500/30">
            <Zap className="w-6 h-6 fill-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            {authModalMode === 'login' ? 'Sign in to SellerSync' : 'Create Seller Account'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {authModalMode === 'login' 
              ? 'Access your inventory health, competitor intelligence, and dynamic pricing.' 
              : 'Join multi-channel online sellers using AI to maximize profits.'}
          </p>
        </div>

        {/* Quick Demo Credentials Pill */}
        {authModalMode === 'login' && (
          <div className="mb-5 p-3 rounded-xl bg-brand-950/40 border border-brand-800/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-400 shrink-0" />
              <span className="text-slate-300 text-[11px]">Testing the MVP?</span>
            </div>
            <button
              type="button"
              onClick={handleFillDemo}
              className="px-2.5 py-1 rounded-lg bg-brand-600/30 hover:bg-brand-600/50 text-brand-300 hover:text-white border border-brand-500/40 font-semibold text-[11px] transition-all"
            >
              Fill Demo Seller
            </button>
          </div>
        )}

        {/* Error Alert */}
        {authError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{authError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {authModalMode === 'signup' && (
            <>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Your Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Store / Business Name</label>
                <div className="relative">
                  <Store className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Retail Hub"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1.5">Connected Marketplaces</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Amazon', 'Flipkart', 'Meesho'].map((m) => {
                    const isSelected = connectedMarketplaces.includes(m);
                    return (
                      <button
                        type="button"
                        key={m}
                        onClick={() => handleMarketplaceToggle(m)}
                        className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-all ${
                          isSelected 
                            ? 'bg-brand-600/20 text-brand-300 border-brand-500/40' 
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-slate-300 font-medium mb-1">Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="seller@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Password *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-lg shadow-brand-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <span>{isLoading ? 'Processing...' : authModalMode === 'login' ? 'Sign In to Dashboard' : 'Create Seller Account'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Switcher Footer */}
        <div className="mt-6 pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
          {authModalMode === 'login' ? (
            <span>
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('signup');
                  setAuthError(null);
                }}
                className="text-brand-400 font-semibold hover:underline"
              >
                Sign up free
              </button>
            </span>
          ) : (
            <span>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  setAuthError(null);
                }}
                className="text-brand-400 font-semibold hover:underline"
              >
                Sign in
              </button>
            </span>
          )}
        </div>

        {/* Security badge */}
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Encrypted JWT Sessions • MongoDB Atlas Protected</span>
        </div>
      </div>
    </div>
  );
};
