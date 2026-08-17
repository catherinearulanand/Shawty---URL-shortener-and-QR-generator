import React, { useState } from 'react';
import { ArrowRight, Copy, Check, QrCode, Sparkles, AlertCircle, Clock, ShieldAlert, BarChart3 } from 'lucide-react';

export default function ShortenerForm({ onShortened, onSelectQr, audioEnabled }) {
  const [longUrl, setLongUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [showAliasInput, setShowAliasInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const playClickSound = () => {
    if (!audioEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {
      // Audio fallback silent
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!longUrl) return;

    playClickSound();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          long_url: longUrl,
          custom_alias: showAliasInput ? customAlias : undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to shorten URL');
      }

      setResult(data);
      if (onShortened) onShortened(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    playClickSound();
    navigator.clipboard.writeText(result.short_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      
      {/* Hero Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Postgres Base62 + Redis Hot Path</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-100 to-emerald-400 bg-clip-text text-transparent">
          Shorten Links in <span className="text-emerald-400 underline decoration-emerald-500/40 underline-offset-8">Sub-5ms</span>
        </h1>
        <p className="text-gray-400 text-base sm:text-lg max-w-xl mx-auto font-normal">
          Non-blocking asynchronous analytics worker pipeline ensures zero redirect latency. Guaranteed unique custom aliases.
        </p>
      </div>

      {/* Main Shortener Card */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6 border border-gray-800 shadow-2xl relative overflow-hidden">
        
        {/* Glow accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-cyan-500 to-emerald-400" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Destination Long URL
            </label>
            <div className="relative">
              <input
                type="url"
                required
                placeholder="https://example.com/very/long/destination/url"
                value={longUrl}
                onChange={(e) => setLongUrl(e.target.value)}
                className="w-full bg-gray-900/90 border border-gray-700/80 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-white placeholder-gray-500 text-base rounded-xl px-4 py-3.5 transition-all outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-2 top-2 bottom-2 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-bold px-5 rounded-lg flex items-center space-x-2 transition-all transform active:scale-95 disabled:opacity-50"
              >
                {loading ? (
                  <span className="inline-block animate-spin h-5 w-5 border-2 border-black border-t-transparent rounded-full" />
                ) : (
                  <>
                    <span>Shorten</span>
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Toggle Custom Alias option */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setShowAliasInput(!showAliasInput)}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center space-x-1.5 transition-all"
            >
              <span>{showAliasInput ? '- Hide Custom Alias' : '+ Add Custom Alias (Guaranteed Unique)'}</span>
            </button>

            <span className="text-xs text-gray-500 flex items-center space-x-1">
              <Clock className="h-3.5 w-3.5" />
              <span>302 Found Cacheable</span>
            </span>
          </div>

          {/* Custom Alias Drawer */}
          {showAliasInput && (
            <div className="pt-2 animate-fadeIn transition-all">
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">
                Custom Back-Half Code
              </label>
              <div className="flex items-center rounded-xl bg-gray-900 border border-gray-700/80 px-3 py-2">
                <span className="text-gray-500 text-sm font-mono mr-1">sho.rt/</span>
                <input
                  type="text"
                  placeholder="my-custom-code"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  className="bg-transparent border-none text-emerald-400 font-mono text-sm focus:outline-none w-full placeholder-gray-600"
                />
              </div>
            </div>
          )}
        </form>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start space-x-3 text-red-400 text-sm animate-fadeIn">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Shorten Error</p>
              <p className="text-red-300 text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Shortened Result Card */}
        {result && (
          <div className="p-5 rounded-xl bg-gradient-to-r from-gray-900/90 to-gray-900/40 border border-emerald-500/40 space-y-4 animate-fadeIn shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                <Sparkles className="h-4 w-4" />
                <span>Link Generated Successfully!</span>
              </span>
              <span className="text-xs text-gray-400 font-mono">Code: {result.short_code}</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-950 p-3.5 rounded-lg border border-gray-800">
              <span className="text-lg font-mono font-bold text-white tracking-wide truncate">
                {result.short_url}
              </span>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={handleCopy}
                  className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    copied
                      ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700'
                  }`}
                >
                  {copied ? <Check className="h-4 w-4 stroke-[3]" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                </button>

                <button
                  onClick={() => onSelectQr(result.short_code)}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-emerald-500/20 hover:text-emerald-400 text-gray-300 border border-gray-700 text-xs font-semibold transition-all"
                  title="View QR Code"
                >
                  <QrCode className="h-4 w-4" />
                  <span>QR</span>
                </button>
              </div>
            </div>

            <div className="text-xs text-gray-400 flex items-center justify-between pt-1 font-mono">
              <span className="truncate max-w-xs">Destination: {result.long_url}</span>
              <a
                href={result.short_url}
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:underline flex items-center space-x-1 font-sans"
              >
                <span>Test Link Redirect</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
