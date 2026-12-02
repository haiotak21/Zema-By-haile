import { OccasionPicker } from '../components/OccasionPicker';
import React, { useState, useRef } from 'react';
import { Song, LRCLine } from '../types';
import { parseLRC } from '../utils/lrcParser';

interface ArtistUploadViewProps {
  onCancel: () => void;
  onSuccess: (newTrack: Song) => void;
}

export const ArtistUploadView: React.FC<ArtistUploadViewProps> = ({ onCancel, onSuccess }) => {
  // Current Step: 1 = Audio File, 2 = Metadata, 3 = Lyrics & Sync
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1: Audio File & Cover Art State
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioFileName, setAudioFileName] = useState<string>('');
  const [coverArtUrl, setCoverArtUrl] = useState<string>(
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80'
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setCoverError('Use a JPG, PNG or WebP image.');
    if (file.size > 25 * 1024 * 1024) return setCoverError('The image is too large (max 25 MB).');
    setCoverError(null);
    setCoverFile(file);
    setCoverArtUrl(URL.createObjectURL(file));
  };

  // Step 2: Metadata State
  const [trackTitle, setTrackTitle] = useState<string>('');
  const [amharicTitle, setAmharicTitle] = useState<string>('');
  const [albumTitle, setAlbumTitle] = useState<string>('');
  const [primaryGenre, setPrimaryGenre] = useState<string>('Ethio-Pop');
  const [scaleType, setScaleType] = useState<'tizita' | 'bati' | 'ambassel' | 'anchihoye' | 'modern'>('modern');
  const [occasions, setOccasions] = useState<string[]>([]);
  const [releaseDate, setReleaseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [labelPublisher, setLabelPublisher] = useState<string>('Zema Music Records');
  const [isrcCode, setIsrcCode] = useState<string>('ET-ZMA-24-00189');
  const [upcCode, setUpcCode] = useState<string>('880912345678');
  const [copyrightOwner, setCopyrightOwner] = useState<string>('© 2026 Zephyr Music');
  const [copyrightYear, setCopyrightYear] = useState<number>(2026);
  const [isExplicit, setIsExplicit] = useState<boolean>(false);

  // Contributors State
  const [contributors, setContributors] = useState<Array<{ name: string; role: string }>>([
    { name: 'Zephyr Vox (You)', role: 'Primary Artist, Producer' },
    { name: 'Kirar Master Henok', role: 'Kirar Instrumentalist' },
  ]);
  const [newContributorName, setNewContributorName] = useState<string>('');
  const [newContributorRole, setNewContributorRole] = useState<string>('Songwriter');

  // Step 3: Lyrics & Sync State
  const [rawLyricsText, setRawLyricsText] = useState<string>(
    `[00:12.40] በእርጋታ የወረደው የዜማ ማዕበል\n[00:18.10] የእናት አገር ትዝታ በልብ ይንሸራሸራል\n[00:24.50] የኪራሩ ድምፅ የነፍስ ጸሎት ይሆናል\n[00:30.20] በአዲስ አበባ ምሽት ብርሃን ያበራል`
  );
  const [syncedLines, setSyncedLines] = useState<LRCLine[]>([
    { time: 12.4, text: 'በእርጋታ የወረደው የዜማ ማዕበል' },
    { time: 18.1, text: 'የእናት አገር ትዝታ በልብ ይንሸራሸራል' },
    { time: 24.5, text: 'የኪራሩ ድምፅ የነፍስ ጸሎት ይሆናል' },
    { time: 30.2, text: 'በአዲስ አበባ ምሽት ብርሃን ያበራል' },
  ]);

  // Audio Player Sync Simulation State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(14.5);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [autoSaveToast, setAutoSaveToast] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddContributor = () => {
    if (!newContributorName.trim()) return;
    setContributors([...contributors, { name: newContributorName.trim(), role: newContributorRole }]);
    setNewContributorName('');
  };

  const handleRemoveContributor = (index: number) => {
    setContributors(contributors.filter((_, i) => i !== index));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAudioFile(file);
      setAudioFileName(file.name);
      if (!trackTitle) {
        setTrackTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleAutoFillLyrics = () => {
    setRawLyricsText(
      `[00:05.00] የትዝታ ዜማ በልብ ይሞላል\n[00:12.00] የኪራር ድምፅ የነፍስ ጸሎት ይሆናል\n[00:20.00] በአዲስ አበባ ሰማይ ኮከቦች ያበራሉ`
    );
    setSyncedLines([
      { time: 5.0, text: 'የትዝታ ዜማ በልብ ይሞላል' },
      { time: 12.0, text: 'የኪራር ድምፅ የነፍስ ጸሎት ይሆናል' },
      { time: 20.0, text: 'በአዲስ አበባ ሰማይ ኮከቦች ያበራሉ' },
    ]);
  };

  const handleSyncCurrentLine = (index: number) => {
    const updated = [...syncedLines];
    updated[index].time = Number(currentTime.toFixed(2));
    setSyncedLines(updated.sort((a, b) => a.time - b.time));
  };

  const handleFinalSubmit = async () => {
    if (!audioFile) {
      window.alert('Please choose an audio file to upload.');
      return;
    }
    setIsSubmitting(true);
    try {
      // multipart/form-data so the real audio file reaches the server (it used to send JSON with no file).
      // The artist is taken from the signed-in account on the server — never from the request.
      const form = new FormData();
      form.append('audioFile', audioFile);
      form.append('title', trackTitle || 'Untitled Ethiopian Harmony');
      if (amharicTitle.trim()) form.append('amharicTitle', amharicTitle.trim());
      if (coverFile) form.append('coverArt', coverFile, coverFile.name);
      form.append('genre', primaryGenre);
      form.append('scaleType', scaleType);
      form.append('occasions', JSON.stringify(occasions));
      form.append('albumTitle', albumTitle || 'Single');
      form.append('lyricsText', rawLyricsText);

      const res = await fetch('/api/artist/upload-song', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.song) {
        onSuccess(data.song);
        return;
      }
      const reason =
        res.status === 401
          ? 'Your session has expired. Please sign in again.'
          : res.status === 403
            ? 'Only approved artists can upload. If you applied, please wait for an admin to approve your application.'
            : data.error || `Upload failed (${res.status}).`;
      // Keep the form open so the artist doesn't lose their work.
      window.alert(reason);
    } catch {
      window.alert('Upload failed — please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#131315] text-[#e5e1e4] font-sans antialiased min-h-screen relative overflow-x-hidden selection:bg-[#00daf6] selection:text-black">
      {/* Auto-save Toast Notification */}
      {autoSaveToast && (
        <div className="fixed top-8 right-8 bg-[#2a2a2c] border border-[#00daf6]/30 p-4 rounded-xl flex items-center gap-3 z-[100] shadow-2xl backdrop-blur-xl">
          <div className="w-8 h-8 bg-[#00daf6]/20 rounded-full flex items-center justify-center text-[#00daf6]">
            <span className="material-symbols-outlined text-sm">cloud_done</span>
          </div>
          <div>
            <p className="text-sm font-medium text-white">Progress Auto-saved</p>
            <p className="text-[10px] text-[#bac9cd]">Just now</p>
          </div>
        </div>
      )}

      {/* Top Header & Progress Stepper */}
      <header className="w-full max-w-5xl mx-auto px-6 pt-10 pb-6 border-b border-[#3b494c]/30">
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-2 text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer text-xs font-mono uppercase tracking-wider"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to Artist Dashboard
          </button>
          <span className="text-xs font-mono uppercase tracking-widest text-[#bac9cd]/50">
            Artist Portal • Track Wizard
          </span>
        </div>

        <div className="mb-6">
          <h1 className="text-4xl font-bold text-white tracking-tight">Upload New Track</h1>
          <p className="text-sm text-[#bac9cd] mt-1">
            Prepare your latest Ethiopian masterpiece for global distribution on Zema Network.
          </p>
        </div>

        {/* 3-Step Multi-step Progress Bar */}
        <div className="relative w-full flex justify-between items-center px-4">
          <div className="absolute top-1/2 left-0 w-full h-[1px] bg-[#3b494c] -z-10 -translate-y-1/2" />
          <div
            className="absolute top-1/2 left-0 h-[1px] bg-[#00daf6] -z-10 -translate-y-1/2 transition-all duration-500 ease-in-out"
            style={{ width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%' }}
          />

          {/* Step 1 Indicator */}
          <div className="flex flex-col items-center gap-1 bg-[#131315] px-4 cursor-pointer" onClick={() => setCurrentStep(1)}>
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                currentStep === 1
                  ? 'bg-[#00daf6] text-[#00363e] shadow-[0_0_15px_rgba(0,218,246,0.3)] ring-4 ring-[#00daf6]/20'
                  : currentStep > 1
                  ? 'bg-[#00daf6] text-[#00363e]'
                  : 'bg-[#353437] text-[#859397] border border-[#3b494c]'
              }`}
            >
              {currentStep > 1 ? <span className="material-symbols-outlined text-sm">check</span> : '1'}
            </div>
            <span className={`text-xs font-mono ${currentStep === 1 ? 'text-[#00daf6] font-bold' : 'text-[#859397]'}`}>
              1. Audio File
            </span>
          </div>

          {/* Step 2 Indicator */}
          <div className="flex flex-col items-center gap-1 bg-[#131315] px-4 cursor-pointer" onClick={() => setCurrentStep(2)}>
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                currentStep === 2
                  ? 'bg-[#00daf6] text-[#00363e] shadow-[0_0_15px_rgba(0,218,246,0.3)] ring-4 ring-[#00daf6]/20'
                  : currentStep > 2
                  ? 'bg-[#00daf6] text-[#00363e]'
                  : 'bg-[#353437] text-[#859397] border border-[#3b494c]'
              }`}
            >
              {currentStep > 2 ? <span className="material-symbols-outlined text-sm">check</span> : '2'}
            </div>
            <span className={`text-xs font-mono ${currentStep === 2 ? 'text-[#00daf6] font-bold' : 'text-[#859397]'}`}>
              2. Metadata
            </span>
          </div>

          {/* Step 3 Indicator */}
          <div className="flex flex-col items-center gap-1 bg-[#131315] px-4 cursor-pointer" onClick={() => setCurrentStep(3)}>
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                currentStep === 3
                  ? 'bg-[#00daf6] text-[#00363e] shadow-[0_0_15px_rgba(0,218,246,0.3)] ring-4 ring-[#00daf6]/20'
                  : 'bg-[#353437] text-[#859397] border border-[#3b494c]'
              }`}
            >
              3
            </div>
            <span className={`text-xs font-mono ${currentStep === 3 ? 'text-[#00daf6] font-bold' : 'text-[#859397]'}`}>
              3. Lyrics &amp; Sync
            </span>
          </div>
        </div>
      </header>

      {/* Main Canvas Content Area */}
      <main className="w-full max-w-5xl mx-auto px-6 py-8 pb-32">
        {/* =========================================================================
            STEP 1: AUDIO FILE & INITIAL PREVIEW
           ========================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-8 animate-fadeIn">
            <section className="bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 p-8 rounded-2xl space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6]">audiotrack</span>
                Primary Audio File
              </h3>

              {/* Drag and Drop Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#3b494c] rounded-2xl p-12 text-center hover:border-[#00daf6] transition-all group cursor-pointer bg-[#1c1b1d]/50 relative overflow-hidden"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-[#353437] rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform text-[#00daf6]">
                    <span className="material-symbols-outlined text-3xl">upload</span>
                  </div>
                  <h4 className="text-xl font-bold text-white mb-2">
                    {audioFileName ? audioFileName : 'Drag and drop your audio file'}
                  </h4>
                  <p className="text-xs text-[#bac9cd] mb-6 max-w-sm mx-auto">
                    High-fidelity master formats preferred: WAV, FLAC, or high-bitrate MP3.
                  </p>
                  <button
                    type="button"
                    className="bg-[#00daf6] text-[#00363e] px-8 py-3 rounded-full font-mono text-xs font-bold shadow-lg hover:brightness-110 transition-all cursor-pointer"
                  >
                    {audioFileName ? 'Change Audio File' : 'Select Audio File'}
                  </button>
                </div>
              </div>

              {/* Audio Requirement Checklist */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-[#353437]/30 border border-[#3b494c]">
                <div className="w-10 h-10 rounded-lg bg-[#00daf6]/10 flex items-center justify-center text-[#00daf6]">
                  <span className="material-symbols-outlined">info</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Audio Quality Checklist</p>
                  <p className="text-xs text-[#bac9cd]">
                    MP3, WAV, M4A or FLAC, up to 25 MB. For long songs, export as MP3 (320 kbps is fine).
                  </p>
                </div>
              </div>
            </section>

            {/* Artwork & Initial Details Bento */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Artwork Upload */}
              <div className="md:col-span-1 bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6 rounded-2xl space-y-4">
                <h4 className="font-bold text-lg text-white">Cover Art</h4>
                <label className="aspect-square w-full bg-[#353437] rounded-xl flex flex-col items-center justify-center border border-[#3b494c] overflow-hidden group cursor-pointer relative">
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleCoverSelect} />
                  <img
                    src={coverArtUrl}
                    alt="Cover Art"
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity ${coverFile ? 'opacity-100' : 'opacity-60 group-hover:opacity-80'}`}
                  />
                  <div className={`relative z-10 flex flex-col items-center bg-black/50 p-4 rounded-xl backdrop-blur-sm text-center ${coverFile ? 'opacity-0 group-hover:opacity-100' : ''}`}>
                    <span className="material-symbols-outlined text-[#00daf6] mb-1">add_a_photo</span>
                    <span className="text-xs font-mono text-white">{coverFile ? 'Change cover' : 'Upload cover (square image)'}</span>
                  </div>
                </label>
                {coverError && <p role="alert" className="text-xs text-red-300">{coverError}</p>}
                {!coverFile && <p className="text-xs text-[#859397]">Optional. Without a cover, Zema uses a default image.</p>}
                <p className="text-xs text-[#bac9cd]">
                  No social media tags or explicit text allowed on official album artwork.
                </p>
              </div>

              {/* Quick Details Fields */}
              <div className="md:col-span-2 bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 p-6 rounded-2xl space-y-6">
                <h4 className="font-bold text-lg text-white">Initial Track Details</h4>
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Track Title (English)</label>
                    <input
                      type="text"
                      value={trackTitle}
                      onChange={(e) => setTrackTitle(e.target.value)}
                      placeholder="e.g. Addis Ababan Echoes"
                      className="w-full bg-transparent border-b border-[#3b494c] py-2 text-lg text-white focus:border-[#00daf6] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Amharic Title (አማርኛ)</label>
                    <input
                      type="text"
                      value={amharicTitle}
                      onChange={(e) => setAmharicTitle(e.target.value)}
                      placeholder="e.g. የአዲስ አበባ ትዝታ"
                      className="w-full bg-transparent border-b border-[#3b494c] py-2 text-sm text-white focus:border-[#00daf6] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Pentatonic Scale</label>
                    <select
                      value={scaleType}
                      onChange={(e) => setScaleType(e.target.value as any)}
                      className="w-full bg-transparent border-b border-[#3b494c] py-2 text-sm text-white focus:border-[#00daf6] outline-none"
                    >
                      <option value="modern" className="bg-[#201f22]">Modern / not sure</option>
                      <option value="tizita" className="bg-[#201f22]">Tizita (ትዝታ)</option>
                      <option value="bati" className="bg-[#201f22]">Bati (ባቲ)</option>
                      <option value="ambassel" className="bg-[#201f22]">Ambassel (አምባሰል)</option>
                      <option value="anchihoye" className="bg-[#201f22]">Anchihoye (አንቺሆዬ)</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4">
                  <p className="text-xs text-[#bac9cd] mb-2">Good for (optional). Listeners find the song in these collections.</p>
                  <OccasionPicker value={occasions} onChange={setOccasions} />
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =========================================================================
            STEP 2: METADATA & CONTRIBUTORS & RIGHTS
           ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-8 animate-fadeIn">
            {/* Section 1: Release Information */}
            <section className="bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 p-8 rounded-2xl space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#00daf6]/10 rounded-lg flex items-center justify-center text-[#00daf6]">
                  <span className="material-symbols-outlined">album</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Release Information</h2>
                  <p className="text-xs text-[#bac9cd]">General identifying information for streaming platforms.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Album / Single Title</label>
                  <input
                    type="text"
                    value={albumTitle}
                    onChange={(e) => setAlbumTitle(e.target.value)}
                    placeholder="e.g. Neon Horizon EP"
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white focus:border-[#00daf6] outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Primary Genre</label>
                  <select
                    value={primaryGenre}
                    onChange={(e) => setPrimaryGenre(e.target.value)}
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white focus:border-[#00daf6] outline-none rounded-lg"
                  >
                    <option value="Ethio-Pop" className="bg-[#201f22]">Ethio-Pop</option>
                    <option value="Ethio-Jazz" className="bg-[#201f22]">Ethio-Jazz</option>
                    <option value="Tizita Ballad" className="bg-[#201f22]">Tizita Ballad</option>
                    <option value="Guragigna" className="bg-[#201f22]">Guragigna</option>
                    <option value="Gonder Traditional" className="bg-[#201f22]">Gonder Traditional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Release Date</label>
                  <input
                    type="date"
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white focus:border-[#00daf6] outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Label / Publisher</label>
                  <input
                    type="text"
                    value={labelPublisher}
                    onChange={(e) => setLabelPublisher(e.target.value)}
                    placeholder="Independent or Record Label"
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white focus:border-[#00daf6] outline-none rounded-lg"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Contributors & Credits */}
            <section className="bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 p-8 rounded-2xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#00daf6]/10 rounded-lg flex items-center justify-center text-[#00daf6]">
                    <span className="material-symbols-outlined">groups</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Contributors &amp; Credits</h2>
                    <p className="text-xs text-[#bac9cd]">Acknowledge musicians and producers who created this track.</p>
                  </div>
                </div>
              </div>

              {/* Contributors List */}
              <div className="space-y-3">
                {contributors.map((c, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-4 bg-[#1c1b1d] rounded-xl border border-[#3b494c]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#00daf6]/20 flex items-center justify-center text-[#00daf6] font-bold">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{c.name}</p>
                        <p className="text-xs text-[#bac9cd]">{c.role}</p>
                      </div>
                    </div>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContributor(idx)}
                        className="text-red-400 hover:text-red-300 p-2 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    )}
                  </div>
                ))}

                {/* Add New Contributor Input */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 border border-dashed border-[#3b494c] rounded-xl">
                  <input
                    type="text"
                    value={newContributorName}
                    onChange={(e) => setNewContributorName(e.target.value)}
                    placeholder="Artist / Contributor Name"
                    className="bg-transparent border-b border-[#3b494c] p-2 text-sm text-white focus:border-[#00daf6] outline-none"
                  />
                  <select
                    value={newContributorRole}
                    onChange={(e) => setNewContributorRole(e.target.value)}
                    className="bg-transparent border-b border-[#3b494c] p-2 text-sm text-white focus:border-[#00daf6] outline-none"
                  >
                    <option value="Songwriter" className="bg-[#201f22]">Songwriter</option>
                    <option value="Lyricist" className="bg-[#201f22]">Lyricist</option>
                    <option value="Composer" className="bg-[#201f22]">Composer</option>
                    <option value="Mixer" className="bg-[#201f22]">Mixer</option>
                    <option value="Mastering Engineer" className="bg-[#201f22]">Mastering Engineer</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddContributor}
                    className="bg-[#00daf6]/20 border border-[#00daf6]/40 text-[#00daf6] px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#00daf6]/30 transition-all cursor-pointer flex items-center justify-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">person_add</span>
                    Add Contributor
                  </button>
                </div>
              </div>
            </section>

            {/* Section 3: Rights & Licensing */}
            <section className="bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 p-8 rounded-2xl space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#00daf6]/10 rounded-lg flex items-center justify-center text-[#00daf6]">
                  <span className="material-symbols-outlined">gavel</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Rights &amp; Licensing</h2>
                  <p className="text-xs text-[#bac9cd]">Essential copyright metadata for streaming royalties.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">ISRC Code</label>
                  <input
                    type="text"
                    value={isrcCode}
                    onChange={(e) => setIsrcCode(e.target.value)}
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white font-mono focus:border-[#00daf6] outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">UPC / EAN Code</label>
                  <input
                    type="text"
                    value={upcCode}
                    onChange={(e) => setUpcCode(e.target.value)}
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white font-mono focus:border-[#00daf6] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Copyright Owner</label>
                  <input
                    type="text"
                    value={copyrightOwner}
                    onChange={(e) => setCopyrightOwner(e.target.value)}
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white focus:border-[#00daf6] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#bac9cd] mb-1 uppercase">Copyright Year</label>
                  <input
                    type="number"
                    value={copyrightYear}
                    onChange={(e) => setCopyrightYear(Number(e.target.value))}
                    className="w-full bg-[#1c1b1d]/50 border-b border-[#3b494c] p-3 text-sm text-white focus:border-[#00daf6] outline-none"
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =========================================================================
            STEP 3: LYRICS & INTERACTIVE LRC SYNC
           ========================================================================= */}
        {currentStep === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fadeIn">
            {/* Left: Lyrics Input */}
            <div className="flex flex-col h-[520px] bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00daf6]">description</span>
                  Amharic / English Lyrics Input
                </h3>
                <button
                  type="button"
                  onClick={handleAutoFillLyrics}
                  className="bg-[#00daf6]/10 border border-[#00daf6] text-[#00daf6] px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 hover:bg-[#00daf6]/20 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  AI AUTO-FILL
                </button>
              </div>

              <textarea
                value={rawLyricsText}
                onChange={(e) => {
                  setRawLyricsText(e.target.value);
                  setSyncedLines(parseLRC(e.target.value));
                }}
                className="w-full flex-1 bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-4 text-sm font-mono text-white resize-none outline-none focus:border-[#00daf6]"
                placeholder="Type or paste Amharic lyrics or LRC lines..."
              />

              <div className="pt-3 flex justify-between text-xs text-[#bac9cd]">
                <span>Lines: {syncedLines.length}</span>
                <span>Language: Amharic / Ge'ez</span>
              </div>
            </div>

            {/* Right: Interactive Sync Tool */}
            <div className="flex flex-col h-[520px] bg-[#201f22]/60 backdrop-blur-xl border border-[#3b494c]/30 rounded-2xl p-6">
              <h3 className="font-bold text-lg text-white flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#00daf6]">timer</span>
                LRC Sync Tool &amp; Waveform
              </h3>

              {/* Waveform Visualizer simulation */}
              <div className="bg-[#1c1b1d] border border-[#3b494c] p-4 rounded-xl flex items-end justify-between gap-1 h-24 mb-4">
                {[40, 70, 90, 60, 80, 100, 50, 70, 85, 95, 65, 80, 45, 90, 75, 60, 80, 100, 50].map((h, i) => (
                  <div
                    key={i}
                    className="w-full bg-[#00daf6]/40 rounded-full transition-all duration-200"
                    style={{ height: `${isPlaying ? Math.max(15, Math.floor(h * Math.random())) : h}%` }}
                  />
                ))}
              </div>

              {/* Time Controls */}
              <div className="flex items-center justify-between bg-[#1c1b1d] p-3 rounded-xl border border-[#3b494c] mb-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-10 h-10 rounded-full bg-[#00daf6] text-[#00363e] flex items-center justify-center font-bold cursor-pointer hover:brightness-110"
                  >
                    <span className="material-symbols-outlined">{isPlaying ? 'pause' : 'play_arrow'}</span>
                  </button>
                  <span className="font-mono text-sm text-white ml-2">
                    00:{(currentTime).toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentTime((prev) => prev + 2.5)}
                  className="px-3 py-1.5 bg-[#353437] text-white rounded-lg text-xs font-mono hover:bg-[#3b494c] cursor-pointer"
                >
                  +2.5s Seek
                </button>
              </div>

              {/* Synced Lines Preview Table */}
              <div className="flex-1 bg-[#1c1b1d] border border-[#3b494c] rounded-xl overflow-y-auto p-3 space-y-2">
                {syncedLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 bg-[#201f22] rounded-lg border border-[#3b494c]/40 hover:border-[#00daf6]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-[#00daf6] bg-[#00daf6]/10 px-2 py-0.5 rounded">
                        [{line.time.toFixed(2)}s]
                      </span>
                      <span className="text-xs text-white font-medium">{line.text}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSyncCurrentLine(idx)}
                      className="px-2.5 py-1 bg-[#00daf6]/20 border border-[#00daf6]/30 text-[#00daf6] rounded text-[10px] font-mono hover:bg-[#00daf6]/30 cursor-pointer"
                    >
                      SYNC NOW
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Footer Navigation */}
      <footer className="fixed bottom-0 left-0 right-0 bg-[#131315]/95 backdrop-blur-xl border-t border-[#3b494c] py-4 px-8 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={currentStep === 1 ? onCancel : () => setCurrentStep((prev) => prev - 1)}
            className="flex items-center gap-2 text-[#bac9cd] hover:text-white transition-colors cursor-pointer text-xs font-mono font-bold"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            {currentStep === 1 ? 'CANCEL' : 'PREVIOUS STEP'}
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setAutoSaveToast(true);
                setTimeout(() => setAutoSaveToast(false), 2500);
              }}
              className="px-6 py-2.5 rounded-full text-[#bac9cd] hover:bg-[#353437] transition-all text-xs font-mono font-bold cursor-pointer"
            >
              SAVE AS DRAFT
            </button>

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => prev + 1)}
                className="bg-[#00daf6] text-[#00363e] px-8 py-3 rounded-full font-bold text-xs font-mono flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-[#00daf6]/20"
              >
                NEXT: {currentStep === 1 ? 'METADATA' : 'LYRICS & SYNC'}
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="bg-[#00daf6] text-[#00363e] px-10 py-3 rounded-full font-bold text-xs font-mono flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-[#00daf6]/30"
              >
                {isSubmitting ? 'SUBMITTING...' : 'SAVE & SUBMIT TRACK'}
                <span className="material-symbols-outlined">cloud_done</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
