import React from 'react';
import { X, Zap, Check } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { Bitrate } from '../types';

interface AudioQualityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AudioQualityModal: React.FC<AudioQualityModalProps> = ({ isOpen, onClose }) => {
  const { bitrate, setBitrate, dataSaver, setDataSaver, network, setNetwork } = usePlayer();

  if (!isOpen) return null;

  const bitrates: { id: Bitrate; label: string; desc: string }[] = [
    { id: 'auto', label: 'Auto (Adaptive HLS)', desc: 'Automatically adjusts between 32k - 192k based on connection' },
    { id: '32k', label: '32 kbps (Ultra Data Saver)', desc: 'For 2G / EDGE connections in rural Ethiopia' },
    { id: '64k', label: '64 kbps (Standard Low)', desc: 'For slow 3G network conditions' },
    { id: '96k', label: '96 kbps (Medium)', desc: 'Balanced quality and data savings' },
    { id: '128k', label: '128 kbps (High Quality)', desc: 'Standard Wi-Fi / 4G streaming' },
    { id: '192k', label: '192 kbps (Ultra HD)', desc: 'Uncompressed audio experience' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            <h3 className="text-base font-bold text-white">Audio Stream & Data Saver Settings</h3>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Data Saver Toggle */}
        <div className="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-yellow-500 text-sm">
              <Zap className="w-4 h-4 fill-yellow-500" />
              <span>Data Saver Mode</span>
            </div>
            <p className="text-[11px] text-white/50 mt-1">
              Forces ≤32-64kbps stream, disables prefetching, and compresses artwork to save data on 2G/3G networks.
            </p>
          </div>
          <button
            onClick={() => setDataSaver(!dataSaver)}
            className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
              dataSaver ? 'bg-yellow-500' : 'bg-white/10'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-black absolute top-0.5 transition-transform ${
                dataSaver ? 'right-0.5' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {/* Network Conditions Simulator */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-white/40 uppercase tracking-wider block">
            Simulate Connection Speed
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setNetwork('good')}
              className={`p-2.5 rounded-xl border text-center text-xs font-semibold cursor-pointer ${
                network === 'good'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-[#121212] border-white/10 text-white/50 hover:bg-white/5 hover:text-white'
              }`}
            >
              4G / Wi-Fi
            </button>
            <button
              onClick={() => setNetwork('slow')}
              className={`p-2.5 rounded-xl border text-center text-xs font-semibold cursor-pointer ${
                network === 'slow'
                  ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500'
                  : 'bg-[#121212] border-white/10 text-white/50 hover:bg-white/5 hover:text-white'
              }`}
            >
              Slow 2G/3G
            </button>
            <button
              onClick={() => setNetwork('offline')}
              className={`p-2.5 rounded-xl border text-center text-xs font-semibold cursor-pointer ${
                network === 'offline'
                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                  : 'bg-[#121212] border-white/10 text-white/50 hover:bg-white/5 hover:text-white'
              }`}
            >
              Offline Mode
            </button>
          </div>
        </div>

        {/* Bitrate Manual Selector */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-white/40 uppercase tracking-wider block">
            Manual Stream Quality
          </label>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {bitrates.map((b) => {
              const isSelected = bitrate === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setBitrate(b.id)}
                  disabled={dataSaver && b.id !== '32k' && b.id !== 'auto'}
                  className={`w-full p-3 rounded-xl border text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500 font-bold'
                      : 'bg-[#121212] border-white/10 text-white/70 hover:bg-white/5 hover:text-white'
                  } ${dataSaver && b.id !== '32k' && b.id !== 'auto' ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <div>
                    <div>{b.label}</div>
                    <div className="text-[10px] text-white/40 font-normal">{b.desc}</div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-yellow-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

