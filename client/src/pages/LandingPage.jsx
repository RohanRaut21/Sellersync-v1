import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Reveal } from '../components/Reveal';
import { 
  Zap, 
  TrendingUp, 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  BarChart3, 
  Package, 
  Users2, 
  CheckCircle2, 
  IndianRupee, 
  Sliders, 
  Layers, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Store, 
  Award,
  AlertTriangle,
  PlayCircle
} from 'lucide-react';
import { AmazonLiveExplorer } from '../components/AmazonLiveExplorer';

export const LandingPage = () => {
  const { setViewMode, setActiveTab } = useApp();
  const { openAuthModal, isAuthenticated, user } = useAuth();

  // ROI Calculator states (in INR)
  const [monthlyRevenue, setMonthlyRevenue] = useState(200000);
  const [productCount, setProductCount] = useState(40);

  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState(null);

  // Scroll progress & parallax state
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [cockpitVisible, setCockpitVisible] = useState(false);
  const cockpitRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(100, Math.max(0, (currentY / docHeight) * 100)) : 0;
      setScrollY(currentY);
      setScrollProgress(progress);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const el = cockpitRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCockpitVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  // ROI Calculation metrics
  const estMarginIncreasePct = 14; // Conservative 14% margin optimization
  const additionalProfit = Math.round((monthlyRevenue * (estMarginIncreasePct / 100)));
  const stockoutDaysSaved = Math.round(productCount * 0.35);

  const handleLaunchApp = (tab = 'dashboard') => {
    setActiveTab(tab);
    setViewMode('app');
  };

  const faqs = [
    {
      q: "Does SellerSync automatically change my prices on Amazon, Flipkart, or Meesho?",
      a: "No. You maintain 100% control over your store listings. SellerSync calculates data-driven price recommendations and alerts you to market shifts. You review the suggestions and apply them with a single click."
    },
    {
      q: "How does SellerSync forecast product demand?",
      a: "SellerSync uses an XGBoost machine-learning regression pipeline trained on past sales velocity, customer review ratings, competitor price gaps, and seasonal shopping trends to forecast 7-day and 30-day unit demand."
    },
    {
      q: "How are prices recommended?",
      a: "SellerSync analyzes live competitor prices, customer review ratings, historical sales velocity, and demand elasticity to recommend prices that optimize your sales volume and profit."
    },
    {
      q: "What is SHAP and why does it matter for sellers?",
      a: "SHAP (SHapley Additive exPlanations) is an explainable AI system. Instead of being a mysterious 'black box', SellerSync breaks down the exact reasons behind each suggested price (e.g., competitor undercut, high ratings, or low stock)."
    },
    {
      q: "Which e-commerce platforms are supported?",
      a: "SellerSync is designed specifically for multi-channel online merchants operating across Amazon, Flipkart, and Meesho."
    }
  ];

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-brand-500 selection:text-white">
      {/* Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-brand-500 via-indigo-400 to-teal-300 transition-[width] duration-75 ease-out shadow-[0_0_10px_rgba(30,184,84,0.6)]"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Navigation */}
      <header className={`sticky top-0 z-50 backdrop-blur-md border-b px-6 md:px-12 py-4 transition-all duration-300 ${
        scrollY > 20
          ? 'bg-slate-950/95 border-slate-700/80 shadow-xl shadow-black/40'
          : 'bg-slate-950/80 border-slate-800/80'
      }`}>
        <div className="w-full flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-brand-500/25 text-white font-bold">
              <Zap className="w-5 h-5 fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                  SellerSync
                </span>
                <span className="px-2 py-0.5 text-xs uppercase font-bold tracking-wider rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/30">
                  AI Platform
                </span>
              </div>
              <p className="text-xs text-slate-400 -mt-0.5">Dynamic Pricing & Demand Forecasting</p>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">Core Features</a>
            <a href="#amazon-explorer" className="hover:text-white transition-colors flex items-center gap-1.5">
              <span>Amazon Live Data</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">New</span>
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#calculator" className="hover:text-white transition-colors">Profit Calculator</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => handleLaunchApp('dashboard')}
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-brand-600 hover:bg-brand-500 rounded-xl shadow-lg shadow-brand-600/30 transition-all hover:scale-[1.02]"
              >
                <span>{user?.storeName || 'My Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl transition-all"
                >
                  Sign In
                </button>
                <button
                  onClick={() => openAuthModal('signup')}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-brand-600 hover:bg-brand-500 rounded-xl shadow-lg shadow-brand-600/30 transition-all hover:scale-[1.02]"
                >
                  <span>Register Free</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-24 overflow-hidden">
        {/* Glow effects with subtle scroll parallax & ambient float */}
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[380px] bg-brand-500/15 blur-[120px] rounded-full pointer-events-none"
          style={{ transform: `translate(-50%, calc(-50% + ${Math.min(scrollY * 0.15, 90)}px))` }}
        >
          <div className="w-full h-full animate-float-slow" />
        </div>
        <div
          className="absolute top-1/3 right-10 w-[420px] h-[320px] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none animate-float-slow-delayed"
          style={{ transform: `translateY(${Math.min(scrollY * 0.1, 70)}px)` }}
        />

        <div className="w-full px-6 md:px-12 relative z-10 text-center">
          {/* Badge */}
          <Reveal variant="fade-down" delay={0}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-sm text-slate-300 mb-6 shadow-sm">
              <Sparkles className="w-4 h-4 text-brand-400 animate-pulse" />
              <span>Built for online sellers on Amazon, Flipkart & Meesho</span>
            </div>
          </Reveal>

          {/* Headline */}
          <Reveal variant="fade-up" delay={100}>
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight text-white w-full leading-[1.15]">
              Price Smarter. Stock Better.{' '}
              <span className="bg-gradient-to-r from-brand-400 via-indigo-300 to-teal-300 bg-clip-text text-transparent">
                Stop Leaving Profit on the Table.
              </span>
            </h1>
          </Reveal>

          {/* Subtitle */}
          <Reveal variant="fade-up" delay={200}>
            <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-4xl mx-auto leading-relaxed">
              SellerSync bridges inventory management, multi-platform competitor tracking, and machine-learning demand forecasting into one intelligent workspace.
            </p>
          </Reveal>

          {/* CTA Buttons */}
          <Reveal variant="fade-up" delay={300}>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => handleLaunchApp('dashboard')}
                className="w-full sm:w-auto px-7 py-4 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-base font-bold shadow-xl shadow-brand-600/30 flex items-center justify-center gap-2 transition-all hover:scale-105"
              >
                <span>Launch Live Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleLaunchApp('forecast')}
                className="w-full sm:w-auto px-7 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-base font-semibold border border-slate-800 flex items-center justify-center gap-2 transition-all hover:border-slate-700"
              >
                <TrendingUp className="w-4 h-4 text-brand-400" />
                <span>Explore Demand Forecasting</span>
              </button>
            </div>
          </Reveal>

          {/* Trust proof */}
          <Reveal variant="fade-up" delay={380}>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-sm text-slate-400">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                XGBoost Demand Regressor
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                SHAP Transparent Explainability
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Live Competitor Price Benchmarking
              </span>
            </div>
          </Reveal>

          {/* Interactive Live Preview Card (Hero Teaser) */}
          <Reveal variant="zoom-in" delay={200} duration={800}>
            <div ref={cockpitRef} className="mt-14 w-full rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl overflow-hidden p-6 md:p-8 text-left hover:border-slate-700/80 transition-colors">
              <div className="flex items-center justify-between pb-6 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 animate-pulse"></span>
                  <span className="ml-2 text-sm font-mono text-slate-400">SellerSync Cockpit • Live Preview</span>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/30">
                  Connected: Amazon, Flipkart, Meesho
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                {/* Card 1: Recommender Hero */}
                <div className="p-5 rounded-2xl bg-gradient-to-b from-brand-950/40 to-slate-950 border border-brand-500/30 hover:-translate-y-1 transition-all duration-300">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-400 block mb-1">
                    AI Recommended Price
                  </span>
                  <div className="flex items-baseline gap-2 my-1">
                    <span className="text-4xl font-extrabold text-white font-mono">₹3,749</span>
                    <span className="text-sm text-slate-400 line-through">₹3,999</span>
                  </div>
                  <div className="text-sm text-emerald-400 font-semibold mt-1">
                    Target Profit Margin: 47%
                  </div>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Price cut to ₹3,749 undercuts Amazon competitor ApexTech (₹3,599) while leveraging your 4.5★ rating advantage.
                  </p>
                  <button 
                    onClick={() => handleLaunchApp('forecast')}
                    className="mt-4 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-all shadow-md shadow-emerald-600/20"
                  >
                    Apply Recommended Price
                  </button>
                </div>

                {/* Card 2: Competitor Live Benchmark */}
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 hover:-translate-y-1 transition-all duration-300">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Marketplace Competitors
                  </span>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800/80 hover:border-slate-700 transition-colors">
                      <div>
                        <span className="font-semibold text-slate-200 block">ApexTech Store</span>
                        <span className="text-xs text-amber-400">Amazon • 4.3★</span>
                      </div>
                      <span className="font-mono font-bold text-white">₹3,599</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800/80 hover:border-slate-700 transition-colors">
                      <div>
                        <span className="font-semibold text-slate-200 block">ProVision Direct</span>
                        <span className="text-xs text-blue-400">Flipkart • 4.6★</span>
                      </div>
                      <span className="font-mono font-bold text-white">₹4,199</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800/80 hover:border-slate-700 transition-colors">
                      <div>
                        <span className="font-semibold text-slate-200 block">GadgetWorld</span>
                        <span className="text-xs text-pink-400">Meesho • 3.9★</span>
                      </div>
                      <span className="font-mono font-bold text-white">₹3,349</span>
                    </div>
                  </div>
                </div>

                {/* Card 3: SHAP Explainer Snippet */}
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 hover:-translate-y-1 transition-all duration-300">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      SHAP Factor Influence
                    </span>
                    <span className="text-xs text-emerald-400 font-mono">92% Match</span>
                  </div>

                  <div className="space-y-3 mt-3 text-sm">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Competitor Undercut</span>
                        <span className="text-rose-400 font-mono">-7.8</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-rose-500 h-2 rounded-full transition-all duration-1000 ease-out"
                          style={{ width: cockpitVisible ? '75%' : '0%' }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Your 4.5★ Rating Advantage</span>
                        <span className="text-emerald-400 font-mono">+5.4</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-400 h-2 rounded-full transition-all duration-1000 delay-150 ease-out"
                          style={{ width: cockpitVisible ? '50%' : '0%' }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Seasonal Holiday Surge</span>
                        <span className="text-emerald-400 font-mono">+9.6</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-400 h-2 rounded-full transition-all duration-1000 delay-300 ease-out"
                          style={{ width: cockpitVisible ? '83%' : '0%' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
                    Calculated using additive TreeSHAP algorithm
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* The Problem vs Solution Section */}
      <section className="py-20 bg-slate-900/50 border-y border-slate-800/80 overflow-hidden">
        <div className="w-full px-6 md:px-12">
          <Reveal variant="fade-up">
            <div className="text-center max-w-4xl mx-auto mb-16">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-400 mb-2">
                The E-Commerce Dilemma
              </h2>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                Why Manual Pricing & Inventory Tracking Fails Online Sellers
              </h3>
              <p className="text-slate-400 text-base mt-3">
                Marketplaces move at lightspeed. Checking prices manually in spreadsheets causes delayed reactions, stockouts, or destroyed profit margins.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
            {/* The Old Way */}
            <Reveal variant="fade-right" delay={100}>
              <div className="h-full p-8 rounded-3xl bg-slate-950 border border-rose-500/20 shadow-lg relative overflow-hidden hover:-translate-y-1 transition-all duration-300">
                <div className="text-rose-400 font-bold text-base uppercase tracking-wider mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  The Old Manual Way
                </div>
                <ul className="space-y-4 text-sm text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 shrink-0" />
                    <span><strong>Pricing Guesswork:</strong> Dropping prices too low erodes margins; setting them too high kills conversions and loses the Buy-Box.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 shrink-0" />
                    <span><strong>Stockout Ruptures:</strong> Running out of inventory deranks your listing on Amazon & Flipkart, taking weeks to recover.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 shrink-0" />
                    <span><strong>Spreadsheet Fatigue:</strong> Spending hours copy-pasting rival prices instead of growing your product line.</span>
                  </li>
                </ul>
              </div>
            </Reveal>

            {/* The SellerSync Way */}
            <Reveal variant="fade-left" delay={200}>
              <div className="h-full p-8 rounded-3xl bg-slate-950 border border-emerald-500/30 shadow-lg relative overflow-hidden hover:-translate-y-1 transition-all duration-300">
                <div className="text-emerald-400 font-bold text-base uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  The SellerSync AI Way
                </div>
                <ul className="space-y-4 text-sm text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                    <span><strong>Dynamic Price Optimization:</strong> Optimal selling prices calibrated to competitor moves, ratings, and seasonality.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                    <span><strong>30-Day Demand Foresight:</strong> Machine-learning models predict upcoming sales velocity so you reorder before stockouts hit.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                    <span><strong>Explainable AI (SHAP):</strong> Understand exactly why every recommendation is made with transparent factor breakdowns.</span>
                  </li>
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4 Core Pillars Section */}
      <section id="features" className="py-20">
        <div className="w-full px-6 md:px-12">
          <Reveal variant="fade-up">
            <div className="text-center max-w-4xl mx-auto mb-16">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-400 mb-2">
                Engineered For Profit
              </h2>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                Everything an Online Seller Needs in One Platform
              </h3>
              <p className="text-slate-400 text-base mt-3">
                Designed from the ground up for small-to-medium marketplace sellers.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <Reveal variant="fade-up" delay={0}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500/40 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-brand-950/30 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <IndianRupee className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-lg text-white mb-2">Dynamic Pricing</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Generate profit-maximized prices balancing competitor parity, price elasticity, and live demand signals.
                </p>
              </div>
            </Reveal>

            {/* Feature 2 */}
            <Reveal variant="fade-up" delay={100}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-indigo-950/30 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-lg text-white mb-2">Demand Forecasting</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  XGBoost regressor models anticipate 7-day and 30-day unit demand based on historical velocity, reviews, and festive cycles.
                </p>
              </div>
            </Reveal>

            {/* Feature 3 */}
            <Reveal variant="fade-up" delay={200}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-emerald-950/30 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Users2 className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-lg text-white mb-2">Competitor Tracking</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Aggregates real-time price points, ratings, and delivery speeds from Amazon, Flipkart, and Meesho with Buy-Box evaluation.
                </p>
              </div>
            </Reveal>

            {/* Feature 4 */}
            <Reveal variant="fade-up" delay={300}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-purple-950/30 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Layers className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-lg text-white mb-2">Explainable AI (SHAP)</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Transparent attribution bars reveal exactly how each variable influenced the forecast so you make informed business decisions.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Real-Time Amazon Data Explorer */}
      <section id="amazon-explorer" className="py-20 border-t border-slate-800 bg-slate-950">
        <div className="w-full px-6 md:px-12">
          <Reveal variant="fade-up">
            <div className="text-center max-w-4xl mx-auto mb-10">
              <span className="text-sm font-bold uppercase tracking-wider text-amber-400 block mb-1">
                Live Market Intelligence
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                Explore Real-Time Amazon Market Data
              </h3>
              <p className="text-base text-slate-400 mt-2">
                Query live marketplace product listings, competitor buy-boxes, review ratings, and price points directly before launching the app.
              </p>
            </div>
          </Reveal>

          <Reveal variant="fade-up" delay={120}>
            <AmazonLiveExplorer isLandingPreview={true} />
          </Reveal>
        </div>
      </section>

      {/* Interactive Profit Calculator Section */}
      <section id="calculator" className="py-20 bg-slate-900/50 border-t border-slate-800">
        <div className="w-full px-6 md:px-12">
          <Reveal variant="zoom-in">
            <div className="w-full rounded-3xl bg-slate-950 border border-slate-800 p-8 md:p-12 shadow-2xl">
              <div className="text-center max-w-3xl mx-auto mb-10">
                <span className="text-sm font-bold uppercase tracking-wider text-brand-400 block mb-1">
                  ROI Calculator
                </span>
                <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                  Calculate Your Expected Profit Lift
                </h3>
                <p className="text-base text-slate-400 mt-2">
                  Estimate how much additional profit SellerSync can generate by eliminating pricing leakage and preventing stockouts.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                {/* Sliders */}
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-300 font-medium">Monthly Marketplace Revenue:</span>
                      <span className="font-bold text-white font-mono">₹{monthlyRevenue.toLocaleString('en-IN')}</span>
                    </div>
                    <input
                      type="range"
                      min="50000"
                      max="2000000"
                      step="50000"
                      value={monthlyRevenue}
                      onChange={(e) => setMonthlyRevenue(parseInt(e.target.value, 10))}
                      className="w-full accent-brand-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1 font-mono">
                      <span>₹50,000</span>
                      <span>₹10,00,000</span>
                      <span>₹20,00,000+</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-300 font-medium">Active Catalog Products (SKUs):</span>
                      <span className="font-bold text-white font-mono">{productCount} items</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="200"
                      step="5"
                      value={productCount}
                      onChange={(e) => setProductCount(parseInt(e.target.value, 10))}
                      className="w-full accent-brand-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1 font-mono">
                      <span>5 products</span>
                      <span>100 products</span>
                      <span>200+</span>
                    </div>
                  </div>
                </div>

                {/* Projected Gains Display */}
                <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-950/40 via-slate-900 to-slate-900 border border-brand-500/30 text-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-400 block mb-1">
                    Estimated Monthly Profit Gain
                  </span>
                  <div className="text-5xl font-extrabold font-mono my-2 text-emerald-400 transition-all duration-200">
                    +₹{additionalProfit.toLocaleString('en-IN')}
                    <span className="text-sm text-slate-400 font-sans font-normal block mt-1">/ month in extra net profit</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-slate-800 text-sm">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-xs text-slate-400 block">Stockout Prevention</span>
                      <span className="font-bold text-white font-mono">~{stockoutDaysSaved} Days Saved</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-xs text-slate-400 block">Avg Margin Lift</span>
                      <span className="font-bold text-white font-mono">+{estMarginIncreasePct}%</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleLaunchApp('dashboard')}
                    className="mt-6 w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-bold transition-all shadow-lg shadow-brand-600/30 hover:scale-[1.01]"
                  >
                    Start Maximizing My Margins &rarr;
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section id="how-it-works" className="py-20 border-t border-slate-800">
        <div className="w-full px-6 md:px-12">
          <Reveal variant="fade-up">
            <div className="text-center max-w-4xl mx-auto mb-16">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-400 mb-2">
                Effortless Setup
              </h2>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                How SellerSync Works in 3 Simple Steps
              </h3>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            {/* Step 1 */}
            <Reveal variant="fade-up" delay={0}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500/40 hover:-translate-y-1.5 transition-all duration-300 relative group">
                <span className="w-9 h-9 rounded-full bg-brand-600 text-white font-bold text-base flex items-center justify-center mb-4 shadow-md shadow-brand-600/30 group-hover:scale-110 transition-transform">
                  1
                </span>
                <h4 className="font-bold text-lg text-white mb-2">Enter Products & Stock</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Add your active catalog, buying costs (COGS), current prices, and stock threshold levels.
                </p>
              </div>
            </Reveal>

            {/* Step 2 */}
            <Reveal variant="fade-up" delay={150}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500/40 hover:-translate-y-1.5 transition-all duration-300 relative group">
                <span className="w-9 h-9 rounded-full bg-brand-600 text-white font-bold text-base flex items-center justify-center mb-4 shadow-md shadow-brand-600/30 group-hover:scale-110 transition-transform">
                  2
                </span>
                <h4 className="font-bold text-lg text-white mb-2">AI Analyzes Competitors</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  The system fetches live competitor prices on Amazon/Flipkart/Meesho and runs XGBoost to forecast customer demand.
                </p>
              </div>
            </Reveal>

            {/* Step 3 */}
            <Reveal variant="fade-up" delay={300}>
              <div className="h-full p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500/40 hover:-translate-y-1.5 transition-all duration-300 relative group">
                <span className="w-9 h-9 rounded-full bg-brand-600 text-white font-bold text-base flex items-center justify-center mb-4 shadow-md shadow-brand-600/30 group-hover:scale-110 transition-transform">
                  3
                </span>
                <h4 className="font-bold text-lg text-white mb-2">Review & Apply 1-Click</h4>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Inspect the transparent SHAP reasons, test price sliders, and click to update your store with the most profitable price.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-slate-900/40 border-t border-slate-800">
        <div className="w-full px-6 md:px-12">
          <Reveal variant="fade-up">
            <div className="text-center mb-14">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-400 mb-2">
                Got Questions?
              </h2>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                Frequently Asked Questions
              </h3>
            </div>
          </Reveal>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <Reveal key={index} variant="fade-up" delay={index * 70}>
                <div 
                  className="rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full p-5 text-left flex items-center justify-between text-base font-semibold text-slate-200 hover:text-white transition-colors"
                  >
                    <span>{faq.q}</span>
                    {openFaq === index ? (
                      <ChevronUp className="w-5 h-5 text-brand-400 shrink-0 transition-transform" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 transition-transform" />
                    )}
                  </button>
                  {openFaq === index && (
                    <div className="px-5 pb-5 text-sm text-slate-400 leading-relaxed border-t border-slate-900 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-20 border-t border-slate-800 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[300px] bg-brand-600/10 blur-[140px] rounded-full pointer-events-none animate-float-slow" />

        <Reveal variant="zoom-in">
          <div className="w-full px-6 md:px-12 relative z-10 text-center">
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Ready to Take Control of Your Marketplace Pricing?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto">
              Experience the dynamic pricing and demand forecasting dashboard with preloaded multi-channel e-commerce data.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => handleLaunchApp('dashboard')}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-base font-bold shadow-xl shadow-brand-600/30 flex items-center justify-center gap-2 transition-all hover:scale-105"
              >
                <span>Launch Live Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleLaunchApp('inventory')}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-base font-semibold border border-slate-800 transition-all hover:border-slate-700"
              >
                <span>Explore Product Inventory</span>
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-10 bg-slate-950 text-sm text-slate-400">
        <div className="w-full px-6 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-brand-600 flex items-center justify-center text-white">
              <Zap className="w-3.5 h-3.5 fill-white" />
            </div>
            <span className="font-bold text-slate-200">SellerSync</span>
            <span>— AI Dynamic Pricing & Demand Forecasting System</span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span>Tech: React • Node.js • MongoDB • XGBoost • SHAP</span>
            <span>•</span>
            <button 
              onClick={() => handleLaunchApp('dashboard')} 
              className="text-brand-400 hover:underline"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
