import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { DemandForecast } from './pages/DemandForecast';
import { CompetitorsAnalysis } from './pages/CompetitorsAnalysis';
import { PredictionHistory } from './pages/PredictionHistory';

const MainLayout = () => {
  const { activeTab } = useApp();

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
      <Navbar />
      
      <div className="flex flex-1">
        <Sidebar />
        
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'inventory' && <Inventory />}
          {activeTab === 'forecast' && <DemandForecast />}
          {activeTab === 'competitors' && <CompetitorsAnalysis />}
          {activeTab === 'history' && <PredictionHistory />}
        </main>
      </div>
    </div>
  );
};

const RootView = () => {
  const { viewMode } = useApp();

  return (
    <>
      <AuthModal />
      {viewMode === 'landing' ? <LandingPage /> : <MainLayout />}
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <RootView />
      </AppProvider>
    </AuthProvider>
  );
}
