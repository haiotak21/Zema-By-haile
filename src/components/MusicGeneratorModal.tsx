import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Music, Play, Pause, Plus, Check, X, Wand2, Disc, Clock, AlertCircle, Crown, Lock, Zap } from 'lucide-react';
import { Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { UpgradeToProButton } from './ProCheckout';
import { useAuth } from '../context/AuthContext';

interface MusicGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackCreated?: (track: Song) => void;
}

export const MusicGeneratorModal: React.FC<MusicGeneratorModalProps> = ({
  isOpen,
  onClose,
  onTrackCreated,
}) => {
  const { user } = useAuth();
  // Display hint only — the server decides Pro access (`isPro` comes from the server) and enforces it.
  const isProUser = Boolean(user?.isPro) || user?.role === 'pro' || user?.role === 'admin' || user?.role === 'superadmin';

  const [prompt, setPrompt] = useState<string>('');
  const [model, setModel] = useState<'lyria-3-clip-preview' | 'lyria-3-pro-preview'>('lyria-3-clip-preview');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedTrack, setGeneratedTrack] = useState<Song | null>(null);
  const [lyrics, setLyrics] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { currentSong, isPlaying, playSong, pauseSong } = usePlayer();

  const presets = [
    { title: 'Ethio-Jazz Groove', prompt: 'Smooth Ethio-jazz with saxophone solo, Kirar rhythm, organ, and warm acoustic bass' },
    { title: 'Addis Ethio-Pop', prompt: 'Modern upbeat Addis Ababa Ethio-pop with synth brass, catchy lead vocals, and electronic drums' },
    { title: 'Soulful Tizita Ballad', prompt: 'Melancholic Tizita pentatonic scale ballad with saxophone, traditional accordion and soft percussion' },
    { title: 'Guragigna Dance Beat', prompt: 'Energetic traditional Guragigna rhythm with Kebero drums and lively Kirar strumming' },
  ];

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);
    setGeneratedTrack(null);
    setSaved(false);
    setSaveError(null);

    try {
      // Session cookie is sent automatically.
      const response = await fetch('/api/ai/generate-music', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          model,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Music generation failed.');
      }

      if (data.track) {
        setGeneratedTrack(data.track);
        if (data.lyrics) setLyrics(data.lyrics);
        if (onTrackCreated) onTrackCreated(data.track);
      } else {
        throw new Error('No track returned from server.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  /** Saves the generated audio to the user's private Library on the Zema server. */
  const handleSave = async () => {
    if (!generatedTrack || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const src = generatedTrack.fileUrls['128k'] || generatedTrack.fileUrls['64k'] || generatedTrack.fileUrls['32k'];
      if (!src) throw new Error('This track has no audio to save.');
      const blob = await (await fetch(src)).blob();
      const form = new FormData();
      form.append('audio', blob, 'zema-ai-track');
      form.append('title', generatedTrack.title);
      form.append('prompt', prompt);
      form.append('model', model);
      form.append('lyrics', lyrics || '');
      const res = await fetch('/api/ai/my-tracks', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Could not save (${res.status})`);
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const isCurrentPlaying = generatedTrack && currentSong?.id === generatedTrack.id && isPlaying;

  const handlePlayToggle = () => {
    if (!generatedTrack) return;
    if (isCurrentPlaying) {
      pauseSong();
    } else {
      playSong(generatedTrack);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xl text-zinc-100 max-h-[calc(100dvh-2rem)] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Wand2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  Lyria AI Music Studio
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-black flex items-center gap-1 shadow-sm">
                    <Crown className="w-3 h-3 fill-black" /> ZEMA PRO
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Generate authentic Ethiopian tracks using Google Lyria 3
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white rounded-full hover:bg-zinc-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!isProUser ? (
            /* ZEMA PRO COMING SOON BANNER FOR FREE USERS */
            <div className="mb-6 p-6 rounded-2xl bg-gradient-to-b from-amber-950/40 via-zinc-900 to-zinc-900 border border-amber-500/30 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4 shadow-lg shadow-amber-500/10">
                <Lock className="w-7 h-7 text-amber-400" />
              </div>

              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 mb-2">
                Zema Pro Exclusive • Coming Soon
              </span>

              <h3 className="text-lg font-bold text-white mb-2">
                Google Lyria 3 AI Music Studio Reserved for Pro Members
              </h3>

              <p className="text-xs text-zinc-300 max-w-md leading-relaxed mb-6">
                Creating high-fidelity full audio compositions with Google Lyria 3 (Clip & Pro tracks) requires a Zema Pro account. Premium artists and listeners enjoy unlimited pentatonic generations.
              </p>

              <div className="flex items-center gap-3">
                <UpgradeToProButton className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer">
                  <Zap className="w-4 h-4 fill-black" /> Upgrade to Zema Pro
                </UpgradeToProButton>
              </div>
            </div>
          ) : null}

          {/* Model Selector */}
          <div className="mb-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Select Lyria 3 Model Version
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setModel('lyria-3-clip-preview')}
                className={`p-3 rounded-xl border text-left transition flex items-start gap-3 ${
                  model === 'lyria-3-clip-preview'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                    : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Clock className="w-5 h-5 mt-0.5 text-amber-400 shrink-0" />
                <div>
                  <div className="font-semibold text-sm">Lyria 3 Clip</div>
                  <div className="text-xs opacity-75">Short high-fidelity clip (Up to 30s)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setModel('lyria-3-pro-preview')}
                className={`p-3 rounded-xl border text-left transition flex items-start gap-3 ${
                  model === 'lyria-3-pro-preview'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                    : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Disc className="w-5 h-5 mt-0.5 text-amber-400 shrink-0" />
                <div>
                  <div className="font-semibold text-sm">Lyria 3 Pro</div>
                  <div className="text-xs opacity-75">Full-length arranged song track</div>
                </div>
              </button>
            </div>
          </div>

          {/* Prompt Input */}
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Describe the Ethiopian track to generate
              </label>
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. Upbeat Ethio-jazz groove featuring brass horns, Kirar riff, and authentic traditional percussion..."
                  rows={3}
                  className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 resize-none"
                />
              </div>
            </div>

            {/* Quick Presets */}
            <div>
              <div className="text-xs text-zinc-400 mb-2 font-medium">Quick Presets:</div>
              <div className="flex flex-wrap gap-2">
                {presets.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPrompt(p.prompt)}
                    className="px-2.5 py-1 text-xs rounded-lg bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 transition"
                  >
                    + {p.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-zinc-950 font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
            >
              {isGenerating ? (
                <>
                  <Sparkles className="w-5 h-5 animate-spin text-zinc-950" />
                  Generating with {model === 'lyria-3-pro-preview' ? 'Lyria 3 Pro' : 'Lyria 3 Clip'}...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Track
                </>
              )}
            </button>
          </form>

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Generated Result Preview */}
          {generatedTrack && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 p-4 bg-zinc-950 border border-amber-500/30 rounded-xl flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handlePlayToggle}
                    className="w-12 h-12 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center transition shadow-md shrink-0"
                  >
                    {isCurrentPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                  <div>
                    <h3 className="font-bold text-white text-base">{generatedTrack.title}</h3>
                    <p className="text-xs text-amber-400">{generatedTrack.artistName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSave}
                    disabled={saved || saving}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition flex items-center gap-1.5 cursor-pointer ${
                      saved
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                        : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-200'
                    }`}
                  >
                    {saved ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Saved to your Library
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        {saving ? 'Saving…' : 'Save to Library'}
                      </>
                    )}
                  </button>
                  {saveError && <span role="alert" className="text-xs text-red-300">{saveError}</span>}
                </div>
              </div>

              {lyrics && (
                <div className="p-3 bg-zinc-900/90 rounded-lg text-xs text-zinc-300 font-mono leading-relaxed max-h-24 overflow-y-auto border border-zinc-800">
                  <div className="text-[10px] uppercase font-sans text-amber-400 font-semibold mb-1">
                    AI Generated Amharic / Ethio Lyrics:
                  </div>
                  {lyrics}
                </div>
              )}
            </motion.div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
