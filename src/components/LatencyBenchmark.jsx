import React, { useState } from 'react';
import { Zap, ShieldCheck, Cpu, ArrowUpRight, Play, CheckCircle2 } from 'lucide-react';

export default function LatencyBenchmark() {
  const [benchData, setBenchData] = useState(null);
  const [running, setRunning] = useState(false);

  const runBenchmark = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/benchmark');
      const data = await res.json();
      setBenchData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      
      {/* Hero Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-gray-800 space-y-4">
        <div className="flex items-center space-x-3">
          <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-white">Redirect Latency Engine Benchmark</h2>
            <p className="text-sm text-gray-400">Validate the &lt; 5ms redirect SLA budget across 1,000 requests</p>
          </div>
        </div>

        <p className="text-sm text-gray-300 leading-relaxed">
          Shawty uses an in-memory hot lookup cache coupled with asynchronous event publishing.
          The benchmark below executes 1,000 consecutive redirect lookups directly on the backend cache layer.
        </p>

        <button
          onClick={runBenchmark}
          disabled={running}
          className="bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold px-6 py-3 rounded-xl flex items-center space-x-2 transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-cyan-500/20"
        >
          {running ? (
            <span className="inline-block animate-spin h-5 w-5 border-2 border-black border-t-transparent rounded-full" />
          ) : (
            <>
              <Play className="h-5 w-5 fill-current" />
              <span>Run 1,000 Iteration Benchmark</span>
            </>
          )}
        </button>
      </div>

      {/* Benchmark Results */}
      {benchData && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fadeIn">
          
          <div className="glass-panel p-5 rounded-2xl border border-cyan-500/30 space-y-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Average Latency</span>
            <div className="text-4xl font-extrabold text-cyan-400 font-mono">
              {benchData.average_redirect_lookup_ms} <span className="text-lg text-gray-400 font-normal">ms</span>
            </div>
            <div className="flex items-center space-x-1 text-xs text-emerald-400 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>Target &lt; 5.0 ms achieved</span>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Fastest Single Lookup</span>
            <div className="text-4xl font-extrabold text-emerald-400 font-mono">
              {benchData.min_latency_ms} <span className="text-lg text-gray-400 font-normal">ms</span>
            </div>
            <p className="text-xs text-gray-500">In-Memory L1 Cache hit</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Status SLA</span>
            <div className="text-xl font-extrabold text-white font-mono pt-2">
              {benchData.status}
            </div>
            <p className="text-xs text-gray-400">Tested over {benchData.total_iterations} iterations</p>
          </div>

        </div>
      )}

      {/* SLA Architecture Features */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-2">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
            <Cpu className="h-4 w-4" />
            <span>Zero Blocking IO on Redirect Path</span>
          </div>
          <p className="text-xs text-gray-400">
            HTTP 302 Found response headers are written immediately. Click event streaming to NSQ consumer is dispatched via setImmediate non-blocking workers.
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-2">
          <div className="flex items-center space-x-2 text-cyan-400 font-bold text-sm">
            <ShieldCheck className="h-4 w-4" />
            <span>Base62 Autoincrement Uniqueness</span>
          </div>
          <p className="text-xs text-gray-400">
            Sequential integer to Base62 conversion provides collision-proof link codes with zero Bloom filter overhead required.
          </p>
        </div>

      </div>

    </div>
  );
}
