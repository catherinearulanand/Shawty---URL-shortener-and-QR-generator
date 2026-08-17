import React from 'react';
import { Link2, Activity, Zap, Volume2, VolumeX, ShieldCheck } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, audioEnabled, setAudioEnabled }) {
  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-gray-800/80 px-4 lg:px-8 py-3.5 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('shortener')}>
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Link2 className="h-6 w-6 text-black stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-200 to-emerald-400 bg-clip-text text-transparent">
                Shawty
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                Sub-5ms
              </span>
            </div>
            <p className="text-xs text-gray-400 font-medium hidden sm:block">Ultra-Fast Link Engine</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex items-center space-x-1 sm:space-x-2 bg-gray-900/80 p-1 rounded-xl border border-gray-800">
          <button
            onClick={() => setActiveTab('shortener')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'shortener'
                ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20 font-semibold'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>Shorten</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'analytics'
                ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20 font-semibold'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('benchmark')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'benchmark'
                ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20 font-semibold'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Benchmark</span>
          </button>
        </nav>

        {/* Audio Toggle & Status */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            title={audioEnabled ? 'UI Sound FX Enabled' : 'UI Sound FX Muted'}
            className="p-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-all"
          >
            {audioEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-gray-500" />}
          </button>

          <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-gray-900/60 border border-gray-800 text-xs text-gray-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span className="font-mono text-emerald-400 font-medium">Async Worker Active</span>
          </div>
        </div>

      </div>
    </header>
  );
}
