import React, { useState, useEffect } from 'react';
import { Link2, QrCode, BarChart3, ExternalLink, Copy, Check } from 'lucide-react';

export default function LinkList({ onSelectAnalytics, onSelectQr, refreshTrigger }) {
  const [links, setLinks] = useState([]);
  const [copiedCode, setCopiedCode] = useState(null);

  const fetchLinks = () => {
    fetch('/api/links')
      .then((res) => res.json())
      .then((data) => setLinks(data.links || []))
      .catch(console.error);
  };

  useEffect(() => {
    fetchLinks();
  }, [refreshTrigger]);

  const handleCopy = (shortUrl, code) => {
    navigator.clipboard.writeText(shortUrl);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (links.length === 0) return null;

  return (
    <div className="w-full max-w-4xl mx-auto glass-panel rounded-2xl p-6 border border-gray-800 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white flex items-center space-x-2">
          <Link2 className="h-5 w-5 text-emerald-400" />
          <span>Active Short Links ({links.length})</span>
        </h3>
        <span className="text-xs text-gray-400 font-mono">In-Memory Cache Active</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-gray-300">
          <thead className="bg-gray-900/90 uppercase font-semibold text-gray-400 border-b border-gray-800">
            <tr>
              <th className="px-4 py-3">Short Link</th>
              <th className="px-4 py-3">Destination</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Clicks</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/60">
            {links.map((link) => (
              <tr key={link.short_code} className="hover:bg-gray-800/40 transition-colors">
                <td className="px-4 py-3 font-mono font-bold text-emerald-400">
                  <a
                    href={link.short_url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline flex items-center space-x-1"
                  >
                    <span>/{link.short_code}</span>
                    <ExternalLink className="h-3 w-3 text-gray-500" />
                  </a>
                </td>

                <td className="px-4 py-3 text-gray-300 max-w-xs truncate font-mono">
                  {link.long_url}
                </td>

                <td className="px-4 py-3">
                  {link.is_custom_alias ? (
                    <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded text-[10px] font-semibold">
                      Custom Alias
                    </span>
                  ) : (
                    <span className="bg-gray-800 text-gray-400 px-2 py-0.5 rounded text-[10px] font-semibold">
                      Base62
                    </span>
                  )}
                </td>

                <td className="px-4 py-3 font-mono font-bold text-white">
                  {link.clicks || 0}
                </td>

                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end space-x-2">
                    <button
                      onClick={() => handleCopy(link.short_url, link.short_code)}
                      className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-all"
                      title="Copy Short Link"
                    >
                      {copiedCode === link.short_code ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      onClick={() => onSelectQr(link.short_code)}
                      className="p-1.5 rounded-lg bg-gray-800 hover:bg-emerald-500/20 hover:text-emerald-400 text-gray-300 transition-all"
                      title="Generate QR Code"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => onSelectAnalytics(link.short_code)}
                      className="p-1.5 rounded-lg bg-gray-800 hover:bg-cyan-500/20 hover:text-cyan-400 text-gray-300 transition-all"
                      title="View Link Analytics"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
