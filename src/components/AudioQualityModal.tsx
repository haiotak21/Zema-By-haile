import { tr } from '../utils/tr';
import React from 'react';
import { X, Zap, Check } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { Bitrate } from '../types';

interface AudioQualityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AudioQualityModal: React.FC<AudioQualityModalProps> = ({ isOpen, onClose }) => {
  const { bitrate, setBitrate, dataSaver, setDataSaver, network, effectiveQuality } = usePlayer();

  if (!isOpen) return null;

  // Data use ≈ kbps × 3600 / 8 / 1024 MB per hour.
  const bitrates: { id: Bitrate; label: string; desc: string }[] = [
    { id: 'auto', label: tr('Auto (recommended)'), desc: tr('Very high quality on Wi-Fi and 4G, 64 kbps on 3G, 32 kbps on 2G. Drops a level if music keeps stopping to load.') },
    { id: '32k', label: tr('32 kbps · about 14 MB per hour'), desc: tr('Lowest data use; fine for slow 2G connections') },
    { id: '64k', label: tr('64 kbps · about 28 MB per hour'), desc: tr('Good for 3G') },
    { id: '128k', label: tr('128 kbps · about 56 MB per hour'), desc: tr('Clear sound on 4G / Wi-Fi') },
    { id: '192k', label: tr('192 kbps · about 84 MB per hour'), desc: tr('High quality') },
    { id: '320k', label: tr('320 kbps · about 140 MB per hour'), desc: tr('Very high quality, for Wi-Fi') },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            <h3 className="text-base font-bold text-white">{tr('Audio Stream & Data Saver Settings')}</h3>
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
              <span>{tr('Data Saver Mode')}</span>
            </div>
            <p className="text-[11px] text-white/50 mt-1">
              {tr('Always streams and downloads at 32 kbps (about 14 MB per hour), whatever your connection.')}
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

        {/* The real connection, detected by the browser */}
        <div className="p-3 rounded-xl border border-white/10 bg-[#121212] text-xs flex items-center justify-between gap-3" role="status">
          <span className="text-white/60">
            {tr('Your connection:')}{' '}
            <strong className={network === 'good' ? 'text-emerald-400' : network === 'slow' ? 'text-yellow-500' : 'text-red-400'}>
              {network === 'good' ? 'good' : network === 'slow' ? 'slow' : 'offline'}
            </strong>
          </span>
          <span className="text-white/60">
            {tr('Streaming now:')} <strong className="text-white">{network === 'offline' ? 'downloads only' : effectiveQuality.replace('k', ' kbps')}</strong>
          </span>
        </div>

        {/* Bitrate Manual Selector */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-white/40 uppercase tracking-wider block">
            {tr('Manual Stream Quality')}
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
          {tr('Done')}
        </button>
      </div>
    </div>
  );
};

