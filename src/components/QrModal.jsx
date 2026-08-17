import React, { useState } from 'react';
import { X, Download, QrCode, Sparkles, Check } from 'lucide-react';

export default function QrModal({ code, onClose }) {
  const [color, setColor] = useState('#10B981');
  const [downloaded, setDownloaded] = useState(false);

  if (!code) return null;

  const qrImageUrl = `/api/${code}/qr?color=${encodeURIComponent(color)}&bg=%230B0F19`;
  const shortUrl = `${window.location.origin}/${code}`;

  const handleDownload = async () => {
    try {
      const res = await fetch(qrImageUrl);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shawty-qr-${code}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2000);
    } catch (err) {
      console.error('Download error', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="glass-panel w-full max-w-md rounded-2xl border border-gray-800 p-6 space-y-6 relative shadow-2xl">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 hover:text-white transition-all"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
            <QrCode className="h-4 w-4" />
            <span>On-Demand PNG Generator</span>
          </div>
          <h3 className="text-xl font-extrabold text-white">QR Code for /{code}</h3>
          <p className="text-xs text-gray-400 font-mono truncate">{shortUrl}</p>
        </div>

        {/* QR Display Frame */}
        <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-[#0B0F19] border border-gray-800 space-y-4">
          <img
            src={qrImageUrl}
            alt={`QR Code for ${code}`}
            className="w-56 h-56 rounded-xl border border-emerald-500/20 shadow-xl"
          />

          {/* Color Palette Selector */}
          <div className="flex items-center space-x-3 pt-2">
            <span className="text-xs text-gray-400 font-medium">Foreground Accent:</span>
            {['#10B981', '#06B6D4', '#6366F1', '#EC4899', '#FFFFFF'].map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`h-6 w-6 rounded-full transition-all border ${
                  color === c ? 'ring-2 ring-emerald-400 scale-110 border-white' : 'border-transparent opacity-80'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleDownload}
            className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-bold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
          >
            {downloaded ? (
              <>
                <Check className="h-5 w-5 stroke-[3]" />
                <span>Downloaded PNG!</span>
              </>
            ) : (
              <>
                <Download className="h-5 w-5" />
                <span>Download High-Res PNG</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
