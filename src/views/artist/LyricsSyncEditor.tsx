// Lyrics & timing for an upload: the artist types or pastes the lyrics, plays their own audio file,
// and taps when each line starts. The result is LRC text ("[01:23.45] line"), which the player shows
// in time with the song. Lines without a time are kept as plain lyrics.
import React, { useEffect, useMemo, useRef, useState } from 'react';

const TIMED = /^\s*\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]\s*(.*)$/;

interface Line {
  /** Index of the line in the text (blank lines are skipped in the list but kept in the text). */
  row: number;
  time: number | null;
  text: string;
}

function parseLines(text: string): Line[] {
  return text.split('\n').flatMap((raw, row) => {
    const m = TIMED.exec(raw);
    const lyric = (m ? m[3] : raw).trim();
    if (!lyric) return [];
    return [{ row, time: m ? Number(m[1]) * 60 + Number(m[2]) : null, text: lyric }];
  });
}

const stamp = (t: number) => {
  const cs = Math.round(t * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Peaks for the waveform, read from the real file (null while loading, [] if the browser can't decode it). */
function useWaveform(file: File | null, bars = 120) {
  const [peaks, setPeaks] = useState<number[] | null>(null);
  useEffect(() => {
    setPeaks(null);
    if (!file) return;
    let cancelled = false;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx || file.size > 80 * 1024 * 1024) return setPeaks([]);
    const ctx = new Ctx();
    file
      .arrayBuffer()
      .then((buf) => ctx.decodeAudioData(buf))
      .then((audio) => {
        const data = audio.getChannelData(0);
        const size = Math.floor(data.length / bars) || 1;
        const out: number[] = [];
        for (let i = 0; i < bars; i++) {
          let max = 0;
          for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j += 16) max = Math.max(max, Math.abs(data[j]));
          out.push(max);
        }
        const top = Math.max(...out, 0.01);
        if (!cancelled) setPeaks(out.map((v) => v / top));
      })
      .catch(() => !cancelled && setPeaks([]))
      .finally(() => ctx.close().catch(() => {}));
    return () => {
      cancelled = true;
    };
  }, [file, bars]);
  return peaks;
}

export const LyricsSyncEditor: React.FC<{ audioFile: File | null; text: string; onChange: (text: string) => void }> = ({ audioFile, text, onChange }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);
  // A local address for the chosen file, made and released by the same effect (safe when React re-runs effects).
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!audioFile) return setAudioUrl(null);
    const url = URL.createObjectURL(audioFile);
    setAudioUrl(url);
    setAudioError(false);
    return () => URL.revokeObjectURL(url);
  }, [audioFile]);

  const peaks = useWaveform(audioFile);

  // Smooth clock while playing (timeupdate alone only fires about 4 times a second).
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      if (audioRef.current) setTime(audioRef.current.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const lines = useMemo(() => parseLines(text), [text]);
  const nextToSet = lines.findIndex((l) => l.time === null);
  const current = (() => {
    let idx = -1;
    lines.forEach((l, i) => {
      if (l.time !== null && l.time <= time + 0.05) idx = i;
    });
    return idx;
  })();

  /** Writes new times into the text (null removes the time), keeping every other line as typed. */
  const writeTimes = (changes: Map<number, number | null>) => {
    const rows = text.split('\n');
    for (const [row, t] of changes) {
      const m = TIMED.exec(rows[row]);
      const lyric = (m ? m[3] : rows[row]).trim();
      rows[row] = t === null ? lyric : `[${stamp(t)}] ${lyric}`;
    }
    onChange(rows.join('\n'));
  };

  const seek = (t: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(duration || t, t));
    setTime(a.currentTime);
  };
  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setAudioError(true));
    else a.pause();
  };
  const setLine = (i: number) => writeTimes(new Map([[lines[i].row, audioRef.current?.currentTime ?? time]]));
  const setNext = () => nextToSet >= 0 && setLine(nextToSet);

  /** Gives untimed lines evenly spaced times between the timed lines around them (or across the song). */
  const spreadEvenly = () => {
    const total = duration || audioRef.current?.duration || 0;
    if (!total) return;
    const changes = new Map<number, number | null>();
    let i = 0;
    while (i < lines.length) {
      if (lines[i].time !== null) {
        i++;
        continue;
      }
      let j = i;
      while (j < lines.length && lines[j].time === null) j++;
      const start = i > 0 ? (lines[i - 1].time as number) : Math.min(5, total * 0.05);
      const end = j < lines.length ? (lines[j].time as number) : total * 0.95;
      const gap = (end - start) / (j - i + (i > 0 ? 1 : 0));
      for (let k = i; k < j; k++) changes.set(lines[k].row, start + gap * (k - i + (i > 0 ? 1 : 0)));
      i = j;
    }
    writeTimes(changes);
  };
  const clearTimes = () => {
    if (window.confirm('Remove all line times?')) writeTimes(new Map(lines.map((l) => [l.row, null])));
  };

  // Keyboard: "S" sets the next line (when not typing in the lyrics box).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('textarea, input');
      if (!typing && (e.key === 's' || e.key === 'S')) setNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const timedCount = lines.filter((l) => l.time !== null).length;
  const progress = duration ? time / duration : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeIn">
      {/* Lyrics text */}
      <section className="flex flex-col min-h-[420px] lg:h-[560px] bg-[#201f22]/60 border border-[#3b494c]/30 rounded-2xl p-5">
        <h3 className="font-bold text-lg text-white">Lyrics</h3>
        <p className="text-xs text-[#bac9cd] mt-1 mb-3">
          Type or paste the lyrics, one line per line, in Amharic or any language. Lyrics are optional. Times are added on the right.
        </p>
        <label htmlFor="lyrics-text" className="sr-only">
          Lyrics
        </label>
        <textarea
          id="lyrics-text"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="w-full flex-1 min-h-[240px] bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-4 text-sm leading-7 text-white resize-none outline-none focus:border-[#00daf6]"
          placeholder={'የመጀመሪያው መስመር\nThe second line\n…'}
        />
        <p className="pt-3 text-xs text-[#bac9cd]">
          {lines.length} line{lines.length === 1 ? '' : 's'} · {timedCount} timed
        </p>
      </section>

      {/* Timing */}
      <section className="flex flex-col min-h-[420px] lg:h-[560px] bg-[#201f22]/60 border border-[#3b494c]/30 rounded-2xl p-5">
        <h3 className="font-bold text-lg text-white">Timing</h3>
        {!audioUrl ? (
          <p className="text-sm text-[#bac9cd] mt-3">Choose the audio file in step 1 to time the lyrics to your song.</p>
        ) : (
          <>
            <p className="text-xs text-[#bac9cd] mt-1 mb-3">
              Press play. When a line starts, tap <strong className="text-white">Set</strong> (or press S). Tap a time to hear that line again.
            </p>
            <audio
              ref={audioRef}
              src={audioUrl}
              preload="metadata"
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => !playing && setTime(e.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              onError={() => setAudioError(true)}
            />
            {audioError && (
              <p role="alert" className="text-xs text-amber-300 mb-2">
                This browser can't play this file here. You can still upload it; Zema converts it. To time the lyrics, try Chrome, or an MP3/M4A file.
              </p>
            )}

            {/* Waveform from the real audio: click to jump */}
            <button
              type="button"
              aria-label="Song position: click to jump"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seek(((e.clientX - r.left) / r.width) * duration);
              }}
              className="relative h-20 w-full bg-[#1c1b1d] border border-[#3b494c] rounded-xl px-2 flex items-center gap-[2px] cursor-pointer overflow-hidden"
            >
              {peaks === null ? (
                <span className="w-full text-center text-xs text-[#859397]">Reading the song…</span>
              ) : peaks.length === 0 ? (
                <span className="w-full h-1 rounded bg-[#353437] relative">
                  <span className="absolute inset-y-0 left-0 rounded bg-[#00daf6]" style={{ width: `${progress * 100}%` }} />
                </span>
              ) : (
                peaks.map((p, i) => (
                  <span
                    key={i}
                    className={`flex-1 rounded-full ${i / peaks.length <= progress ? 'bg-[#00daf6]' : 'bg-[#00daf6]/25'}`}
                    style={{ height: `${Math.max(6, p * 100)}%` }}
                  />
                ))
              )}
            </button>

            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? 'Pause' : 'Play'}
                className="w-11 h-11 shrink-0 rounded-full bg-[#00daf6] text-[#00363e] flex items-center justify-center cursor-pointer hover:brightness-110"
              >
                <span className="material-symbols-outlined">{playing ? 'pause' : 'play_arrow'}</span>
              </button>
              <button type="button" onClick={() => seek(time - 2.5)} className="px-2.5 py-2 bg-[#353437] text-white rounded-lg text-xs font-mono cursor-pointer">
                −2.5s
              </button>
              <button type="button" onClick={() => seek(time + 2.5)} className="px-2.5 py-2 bg-[#353437] text-white rounded-lg text-xs font-mono cursor-pointer">
                +2.5s
              </button>
              <span className="ml-auto font-mono text-sm text-white tabular-nums">
                {stamp(time)} <span className="text-[#859397]">/ {clock(duration)}</span>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.01}
              value={time}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Song position"
              className="w-full mt-2 accent-[#00daf6]"
            />

            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={setNext}
                disabled={nextToSet < 0}
                className="flex-1 min-w-[10rem] px-3 py-2.5 rounded-lg bg-[#00daf6] text-[#00363e] text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed truncate"
              >
                {nextToSet >= 0 ? `Set line ${nextToSet + 1} now (S)` : 'All lines are timed'}
              </button>
              <button
                type="button"
                onClick={spreadEvenly}
                disabled={!duration || lines.every((l) => l.time !== null)}
                title="Give lines without a time evenly spaced times, as a starting point"
                className="px-3 py-2.5 rounded-lg bg-[#353437] text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Spread evenly
              </button>
              <button
                type="button"
                onClick={clearTimes}
                disabled={timedCount === 0}
                className="px-3 py-2.5 rounded-lg bg-[#353437] text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Clear times
              </button>
            </div>
          </>
        )}

        <ol className="flex-1 mt-3 bg-[#1c1b1d] border border-[#3b494c] rounded-xl overflow-y-auto p-2 space-y-1.5 min-h-[120px]">
          {lines.length === 0 && <li className="text-xs text-[#859397] p-2">The lines you type on the left appear here.</li>}
          {lines.map((l, i) => (
            <li
              key={`${l.row}-${i}`}
              aria-current={i === current ? 'true' : undefined}
              className={`flex items-center gap-2 p-2 rounded-lg border ${
                i === current ? 'bg-[#00daf6]/10 border-[#00daf6]/60' : i === nextToSet ? 'bg-[#201f22] border-amber-300/40' : 'bg-[#201f22] border-transparent'
              }`}
            >
              {l.time !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    seek(l.time as number);
                    audioRef.current?.play().catch(() => {});
                  }}
                  title="Play from here"
                  className="font-mono text-[11px] text-[#00daf6] bg-[#00daf6]/10 px-2 py-1 rounded shrink-0 cursor-pointer hover:bg-[#00daf6]/20"
                >
                  {stamp(l.time)}
                </button>
              ) : (
                <span className="font-mono text-[11px] text-[#859397] bg-[#353437]/60 px-2 py-1 rounded shrink-0">--:--.--</span>
              )}
              <span className="text-sm text-white flex-1 min-w-0 truncate">{l.text}</span>
              {audioUrl && (
                <button
                  type="button"
                  onClick={() => setLine(i)}
                  aria-label={`Set the time of line ${i + 1} to now`}
                  className="px-2.5 py-1 bg-[#00daf6]/15 border border-[#00daf6]/30 text-[#00daf6] rounded text-[11px] font-bold cursor-pointer hover:bg-[#00daf6]/25 shrink-0"
                >
                  Set
                </button>
              )}
              {l.time !== null && (
                <button
                  type="button"
                  onClick={() => writeTimes(new Map([[l.row, null]]))}
                  aria-label={`Remove the time of line ${i + 1}`}
                  className="px-1.5 py-1 text-[#859397] hover:text-white text-xs cursor-pointer shrink-0"
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
