import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { Activity, Globe, Monitor, Smartphone, Tablet, ExternalLink, RefreshCw, Radio } from 'lucide-react';

const COLORS = ['#10B981', '#06B6D4', '#6366F1', '#EC4899', '#F59E0B'];

export default function AnalyticsDashboard({ selectedCode, setSelectedCode }) {
  const [data, setData] = useState(null);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch available links
  useEffect(() => {
    fetch('/api/links')
      .then(res => res.json())
      .then(resData => {
        setLinks(resData.links || []);
        if (!selectedCode && resData.links && resData.links.length > 0) {
          setSelectedCode(resData.links[0].short_code);
        }
      })
      .catch(console.error);
  }, []);

  // Fetch Analytics for selected code
  const fetchAnalytics = () => {
    if (!selectedCode) return;
    setLoading(true);
    fetch(`/api/${selectedCode}/analytics`)
      .then(res => res.json())
      .then(resData => {
        setData(resData);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAnalytics();
  }, [selectedCode]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      
      {/* Header & Link Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl border border-gray-800">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">Link Analytics</h2>
            <span className="flex items-center space-x-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              <Radio className="h-3 w-3 animate-pulse" />
              <span>Live Async Queue</span>
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Real-time click tracking aggregated by ClickHouse engine</p>
        </div>

        {/* Link Dropdown & Refresh */}
        <div className="flex items-center space-x-3">
          <select
            value={selectedCode || ''}
            onChange={(e) => setSelectedCode(e.target.value)}
            className="bg-gray-900 border border-gray-700 text-emerald-400 text-sm font-mono font-semibold rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            {links.map(link => (
              <option key={link.short_code} value={link.short_code}>
                /{link.short_code} ({link.clicks || 0} clicks)
              </option>
            ))}
          </select>

          <button
            onClick={fetchAnalytics}
            title="Refresh analytics data"
            className="p-2.5 rounded-xl bg-gray-900 border border-gray-700 text-gray-300 hover:text-emerald-400 hover:border-emerald-500 transition-all active:scale-95"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-gray-400 space-y-3">
          <div className="inline-block animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
          <p className="text-sm font-medium">Aggregating time-series click events...</p>
        </div>
      ) : !data ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-gray-400">
          No analytics data found.
        </div>
      ) : (
        <div className="space-y-6">

          {/* Metric Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Clicks</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-extrabold text-white">{data.total_clicks}</span>
                <span className="text-xs text-emerald-400 font-semibold">+100% tracked</span>
              </div>
              <p className="text-[11px] text-gray-500">Non-blocking background events</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Unique IPs</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-extrabold text-cyan-400">{data.unique_visitors}</span>
                <span className="text-xs text-cyan-300 font-semibold">Unique visitors</span>
              </div>
              <p className="text-[11px] text-gray-500">Deduplicated client endpoints</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-gray-800 space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Destination</span>
              <div className="text-sm font-mono text-gray-200 truncate pt-1">
                {data.long_url}
              </div>
              <a
                href={data.long_url}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-emerald-400 hover:underline inline-flex items-center space-x-1"
              >
                <span>Visit target URL</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

          </div>

          {/* Time Series Area Chart */}
          <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Click Volume Over Time</h3>
                <p className="text-xs text-gray-400">Aggregated daily engagement curve</p>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                Range: Last 30 Days
              </span>
            </div>

            <div className="h-64 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.time_series}>
                  <defs>
                    <linearGradient id="clickGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#6B7280" fontSize={12} tickLine={false} />
                  <YAxis stroke="#6B7280" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="clicks" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#clickGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Breakdowns Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Device Breakdown Pie Chart */}
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Monitor className="h-5 w-5 text-cyan-400" />
                <span>Device Split</span>
              </h3>

              <div className="h-52 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.devices}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={5}
                      dataKey="count"
                    >
                      {data.devices.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex justify-center space-x-6 text-xs">
                {data.devices.map((dev, i) => (
                  <div key={dev.name} className="flex items-center space-x-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-gray-300 font-medium">{dev.name} ({dev.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Countries List */}
            <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Globe className="h-5 w-5 text-emerald-400" />
                <span>Geographic Heatmap</span>
              </h3>

              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {data.countries.map((c) => (
                  <div key={c.country} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-900/60 border border-gray-800 text-xs">
                    <span className="font-semibold text-gray-200">{c.country}</span>
                    <div className="flex items-center space-x-3">
                      <div className="w-24 bg-gray-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-400 h-full rounded-full"
                          style={{ width: `${Math.min(100, (c.clicks / (data.total_clicks || 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-emerald-400 font-bold text-xs">{c.clicks} clicks</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Real-time Recent Click Stream */}
          <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Activity className="h-5 w-5 text-cyan-400" />
                <span>Recent Live Click Stream</span>
              </h3>
              <span className="text-xs text-gray-400">Streamed from NSQ consumer worker</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-gray-900/90 uppercase font-semibold text-gray-400 border-b border-gray-800">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Device</th>
                    <th className="px-4 py-3">Browser</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">Referrer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {(data.recent_clicks || []).map((click, idx) => (
                    <tr key={idx} className="hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-gray-400">
                        {new Date(click.clicked_at).toLocaleTimeString()}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{click.device}</td>
                      <td className="px-4 py-2.5 text-cyan-400">{click.browser}</td>
                      <td className="px-4 py-2.5">{click.country}</td>
                      <td className="px-4 py-2.5 text-gray-500 font-mono text-[11px] truncate max-w-xs">{click.referrer}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
