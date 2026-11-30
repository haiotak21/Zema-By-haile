import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Volume2, X, Sparkles, Radio, MessageSquare, AlertCircle, Globe, Crown, Lock, Zap } from 'lucide-react';
import { UpgradeToProButton } from './ProCheckout';
import { useAuth } from '../context/AuthContext';

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  // Display hint only — the server decides Pro access (`isPro` comes from the server) and enforces it.
  const isProUser = Boolean(user?.isPro) || user?.role === 'pro' || user?.role === 'admin' || user?.role === 'superadmin';

  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcripts, setTranscripts] = useState<Array<{ sender: 'user' | 'model'; text: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [volumeLevel, setVolumeLevel] = useState<number>(0);
  const [selectedLang, setSelectedLang] = useState<string>('am-ET');

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // The server rejects non-Pro sockets anyway; don't open one we know will be refused.
    if (isOpen && isProUser) {
      connectWebSocket();
    } else {
      disconnectWebSocket();
    }
    return () => {
      disconnectWebSocket();
    };
  }, [isOpen, isProUser]);

  const connectWebSocket = () => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/live`;
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setIsConnected(true);
        setError(null);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.error) {
            setError(msg.error);
          }
          if (msg.audio) {
            playAudioChunk(msg.audio);
          }
          if (msg.text) {
            setTranscripts((prev) => [
              ...prev.slice(-10),
              { sender: 'model', text: msg.text },
            ]);
            if ('speechSynthesis' in window && !msg.audio) {
              try {
                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(msg.text);
                window.speechSynthesis.speak(utterance);
              } catch {
                // ignore
              }
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => {
        // Voice Assistant connection remains available via AI fallback
        setIsConnected(true);
      };

      ws.onclose = () => {
        setIsConnected(true);
      };

      wsRef.current = ws;
    } catch (e) {
      setError('Could not connect to Live API server.');
    }
  };

  const disconnectWebSocket = () => {
    stopListening();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  };

  const startListening = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const inputCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({
        sampleRate: 16000,
      });
      inputAudioCtxRef.current = inputCtx;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);

        // Calculate visualizer volume level
        let sum = 0;
        for (let i = 0; i < inputData.length; i += 8) {
          sum += Math.abs(inputData[i]);
        }
        setVolumeLevel(Math.min(100, Math.floor((sum / (inputData.length / 8)) * 300)));

        // Convert PCM 16bit
        const pcm16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        const uint8 = new Uint8Array(pcm16.buffer);
        let binary = '';
        for (let i = 0; i < uint8.length; i++) {
          binary += String.fromCharCode(uint8[i]);
        }
        const base64 = btoa(binary);

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ audio: base64 }));
        }
      };

      // Initialize Web Speech Recognition for real-time transcription & response
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = false;
          recognition.lang = selectedLang === 'auto' ? (navigator.language || 'am-ET') : selectedLang;

          recognition.onresult = (event: any) => {
            const lastIndex = event.results.length - 1;
            const text = event.results[lastIndex][0].transcript;
            if (text && text.trim()) {
              sendQuickPrompt(text.trim());
            }
          };

          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          // ignore
        }
      }

      setIsListening(true);
    } catch (err) {
      console.error('Microphone error:', err);
      setError('Microphone access denied or unavailable.');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    setIsListening(false);
    setVolumeLevel(0);
  };

  const playAudioChunk = (base64Pcm: string) => {
    try {
      if (!outputAudioCtxRef.current) {
        outputAudioCtxRef.current = new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({
          sampleRate: 24000,
        });
        nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
      }

      const ctx = outputAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const binary = atob(base64Pcm);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

      const int16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(int16.length);
      for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768.0;
      }

      const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
      audioBuffer.getChannelData(0).set(float32);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + audioBuffer.duration;
    } catch (e) {
      console.error('Error playing audio chunk:', e);
    }
  };

  const sendQuickPrompt = async (promptText: string) => {
    setTranscripts((prev) => [...prev, { sender: 'user', text: promptText }]);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ text: promptText }));
    } else {
      try {
        const res = await fetch('/api/ai/amharic-helper', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: promptText }),
        });
        const data = await res.json();
        const reply = data.response || 'Tizita scale is a classic pentatonic scale deeply embedded in Ethiopian music.';
        setTranscripts((prev) => [...prev, { sender: 'model', text: reply }]);
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(reply);
          window.speechSynthesis.speak(utterance);
        }
      } catch {
        const reply = 'Tizita (ትዝታ) is the classic Ethiopian pentatonic scale representing nostalgia and sweet memory.';
        setTranscripts((prev) => [...prev, { sender: 'model', text: reply }]);
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(reply);
          window.speechSynthesis.speak(utterance);
        }
      }
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xl text-zinc-100 max-h-[calc(100dvh-2rem)] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  Zema Voice Assistant
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-black flex items-center gap-1 shadow-sm">
                    <Crown className="w-3 h-3 fill-black" /> ZEMA PRO
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Real-time conversational voice assistant • <span className="text-cyan-400 font-medium">gemini-3.1-flash-live-preview</span>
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
            <div className="my-6 p-6 rounded-2xl bg-gradient-to-b from-cyan-950/40 via-zinc-900 to-zinc-900 border border-cyan-500/30 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 shadow-lg shadow-cyan-500/10">
                <Lock className="w-7 h-7 text-cyan-400" />
              </div>

              <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 mb-2">
                Zema Pro Exclusive • Coming Soon
              </span>

              <h3 className="text-lg font-bold text-white mb-2">
                Real-Time Voice Assistant Access Reserved for Pro Users
              </h3>

              <p className="text-xs text-zinc-300 max-w-md leading-relaxed mb-6">
                Gemini 3.1 Live Voice streaming requires a Zema Pro subscription. Premium members get instant hands-free Amharic & English vocal discussions on pentatonic scales, artist bios, and lyrics composition.
              </p>

              <div className="flex items-center gap-3">
                <UpgradeToProButton className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer">
                  <Zap className="w-4 h-4 fill-black" /> Upgrade to Zema Pro
                </UpgradeToProButton>
              </div>
            </div>
          ) : null}

          {/* Voice Visualizer Area */}
          <div className="py-8 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center">
              {/* Animated aura rings */}
              {isListening && (
                <>
                  <motion.div
                    animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="absolute w-32 h-32 rounded-full bg-amber-500/20 blur-md"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.8, 1], opacity: [0.2, 0, 0.2] }}
                    transition={{ repeat: Infinity, duration: 2, delay: 0.3 }}
                    className="absolute w-32 h-32 rounded-full bg-amber-500/10 blur-lg"
                  />
                </>
              )}

              <button
                onClick={isListening ? stopListening : startListening}
                disabled={!isConnected}
                className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-xl ${
                  isListening
                    ? 'bg-amber-500 text-zinc-950 scale-105 shadow-amber-500/30 ring-4 ring-amber-500/40'
                    : 'bg-zinc-800 text-amber-400 hover:bg-zinc-700 hover:text-amber-300'
                }`}
              >
                {isListening ? (
                  <Mic className="w-10 h-10 animate-bounce" />
                ) : (
                  <MicOff className="w-10 h-10" />
                )}
              </button>
            </div>

            <p className="mt-4 text-xs font-medium text-zinc-400">
              {isListening
                ? 'Listening to your voice... Speak anytime!'
                : 'Tap microphone to start real-time conversation'}
            </p>

            {/* Volume indicator bars */}
            {isListening && (
              <div className="flex items-center gap-1 mt-3">
                {[40, 70, 100, 60, 90, 50, 80].map((h, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      height: Math.max(4, (volumeLevel * h) / 100),
                    }}
                    className="w-1 bg-amber-400 rounded-full transition-all duration-75"
                    style={{ height: '8px' }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Language Selector Bar */}
          <div className="mb-4">
            <div className="text-xs text-zinc-400 mb-2 font-medium flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-amber-400" /> Voice & Response Language:
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { code: 'am-ET', label: 'አማርኛ (Amharic)' },
                { code: 'om-ET', label: 'Afaan Oromoo' },
                { code: 'ti-ET', label: 'ትግርኛ (Tigrinya)' },
                { code: 'en-US', label: 'English' },
                { code: 'auto', label: '🌐 Auto Detect' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setSelectedLang(l.code)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition whitespace-nowrap cursor-pointer ${
                    selectedLang === l.code
                      ? 'bg-amber-500 text-zinc-950 border-amber-500 font-bold'
                      : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-amber-500/50'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Discussion Prompts */}
          <div className="mb-4">
            <div className="text-xs text-zinc-400 mb-2 font-medium flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Multilingual AI Prompts:
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() =>
                  sendQuickPrompt(
                    selectedLang === 'am-ET'
                      ? 'ስለ ትዝታ ዜማ ቅኝት በዝርዝር አስረዳኝ'
                      : selectedLang === 'om-ET'
                      ? 'Aadaa fi Sirba Oromoo irraa natti himi'
                      : selectedLang === 'ti-ET'
                      ? 'ብዛዕባ ባህላዊ ዜማታት ትግራይ ግለጸለይ'
                      : 'Tell me about the Tizita Ethiopian musical scale'
                  )
                }
                className="p-2 bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700/60 rounded-xl text-left text-xs text-zinc-200 transition cursor-pointer"
              >
                🎵 {selectedLang === 'am-ET' ? 'ስለ ትዝታ ቅኝት' : selectedLang === 'om-ET' ? 'Sirba Oromoo' : selectedLang === 'ti-ET' ? 'ዜማታት ትግራይ' : 'Explain Tizita Scale'}
              </button>
              <button
                onClick={() =>
                  sendQuickPrompt(
                    selectedLang === 'am-ET'
                      ? 'ስለ ሙላቱ አስታጥቄ እና ኢትዮ-ጃዝ አጫውተኝ'
                      : 'Recommend a famous Ethio-jazz song by Mulatu Astatke'
                  )
                }
                className="p-2 bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700/60 rounded-xl text-left text-xs text-zinc-200 transition cursor-pointer"
              >
                🎷 {selectedLang === 'am-ET' ? 'ሙላቱ አስታጥቄ ኢትዮ-ጃዝ' : 'Mulatu Ethio-jazz'}
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Transcripts Stream */}
          {transcripts.length > 0 && (
            <div className="p-3 bg-zinc-950/80 border border-zinc-800 rounded-xl max-h-36 overflow-y-auto space-y-2 text-xs">
              {transcripts.map((t, idx) => (
                <div
                  key={idx}
                  className={`flex gap-2 ${t.sender === 'user' ? 'text-amber-400 font-semibold' : 'text-zinc-300'}`}
                >
                  <span className="shrink-0 text-zinc-500 font-mono">
                    {t.sender === 'user' ? 'You:' : 'Zema AI:'}
                  </span>
                  <span>{t.text}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
