import React, { useState } from 'react';
import Navbar from './components/Navbar.jsx';
import ShortenerForm from './components/ShortenerForm.jsx';
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx';
import LatencyBenchmark from './components/LatencyBenchmark.jsx';
import LinkList from './components/LinkList.jsx';
import QrModal from './components/QrModal.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('shortener'); // 'shortener' | 'analytics' | 'benchmark'
  const [selectedAnalyticsCode, setSelectedAnalyticsCode] = useState('shawty-demo');
  const [qrModalCode, setQrModalCode] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleShortened = (newLink) => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleSelectAnalytics = (code) => {
    setSelectedAnalyticsCode(code);
    setActiveTab('analytics');
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] bg-gradient-mesh text-gray-100 flex flex-col selection:bg-emerald-500 selection:text-black">
      
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        audioEnabled={audioEnabled}
        setAudioEnabled={setAudioEnabled}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        
        {activeTab === 'shortener' && (
          <div className="space-y-12 animate-fadeIn">
            <ShortenerForm
              onShortened={handleShortened}
              onSelectQr={(code) => setQrModalCode(code)}
              audioEnabled={audioEnabled}
            />
            <LinkList
              onSelectAnalytics={handleSelectAnalytics}
              onSelectQr={(code) => setQrModalCode(code)}
              refreshTrigger={refreshTrigger}
            />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="animate-fadeIn">
            <AnalyticsDashboard
              selectedCode={selectedAnalyticsCode}
              setSelectedCode={setSelectedAnalyticsCode}
            />
          </div>
        )}

        {activeTab === 'benchmark' && (
          <div className="animate-fadeIn">
            <LatencyBenchmark />
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800/80 py-6 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Shawty Architecture — Postgres, Redis, NSQ, ClickHouse &amp; Go / Node Engine</span>
          <span className="text-emerald-400 font-mono">Redirect SLA: &lt; 5.0ms Target</span>
        </div>
      </footer>

      {/* QR Modal */}
      {qrModalCode && (
        <QrModal
          code={qrModalCode}
          onClose={() => setQrModalCode(null)}
        />
      )}

    </div>
  );
}
