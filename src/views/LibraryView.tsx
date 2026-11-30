import React, { useState, useEffect } from 'react';
import { Heart, Play, Plus, MoreHorizontal, Sparkles, Disc, User, Wand2 } from 'lucide-react';
import { Playlist, Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { db, collection, query, onSnapshot, orderBy, where } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

const DEFAULT_FOLLOWED_ARTISTS = [
  {
    id: 'a1',
    name: 'Aster Aweke',
    type: 'Artist',
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
  },
  {
    id: 'a2',
    name: 'Teddy Afro',
    type: 'Artist',
    imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
  },
  {
    id: 'a3',
    name: 'Mulatu Astatke',
    type: 'Artist',
    imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
  },
  {
    id: 'a4',
    name: 'Gigi',
    type: 'Artist',
    imageUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400',
  },
  {
    id: 'a5',
    name: 'Rophnan',
    type: 'Artist',
    imageUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=400',
  },
];

export const LibraryView: React.FC = () => {
  const { playSong } = usePlayer();
  const { t } = useLanguage();
  const { user } = useAuth();

  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [firestoreGeneratedTracks, setFirestoreGeneratedTracks] = useState<Song[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'playlists' | 'ai' | 'artists'>('all');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Listen to Firestore AI Generated Tracks
    try {
      const q = query(collection(db, 'generatedMusic'));
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const tracks: Song[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            tracks.push({
              id: docSnap.id,
              title: data.title || 'Lyria Generated Track',
              amharicTitle: 'የአርቲፊሻል ኢንቴሊጀንስ ዜማ',
              artistId: 'zema-ai',
              artistName: data.artistName || `Zema AI (${data.model || 'Lyria 3'})`,
              albumTitle: 'Firestore AI Creations',
              genre: 'Ethio-Jazz AI',
              duration: 180,
              fileUrls: {
                '32k': data.audioUrl,
                '64k': data.audioUrl,
                '128k': data.audioUrl,
                '192k': data.audioUrl,
              },
              coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
              playCount: 1,
              approved: true,
              releaseDate: data.createdAt ? new Date(data.createdAt).toISOString().split('T')[0] : '2026-07-24',
              scaleType: 'tizita',
            });
          });
          setFirestoreGeneratedTracks(tracks);
        },
        (err) => {
          console.error('Firestore listener notice:', err);
        }
      );
      return () => unsubscribe();
    } catch (e) {
      console.error('Firestore init query error:', e);
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [plRes, songsRes] = await Promise.all([
        fetch('/api/playlists'),
        fetch('/api/songs'),
      ]);
      const plData = await plRes.json();
      const songsData = await songsRes.json();
      // Guests get a 401 object, not a list.
      setPlaylists(Array.isArray(plData) ? plData : []);
      setSongs(Array.isArray(songsData) ? songsData : []);
    } catch {
      // fallback
    }
  };

  const createPlaylist = async () => {
    if (!newTitle.trim()) return;
    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
      const newPl = await res.json();
      if (!res.ok) {
        window.alert(res.status === 401 ? 'Please sign in to create playlists.' : newPl.error || 'Could not create playlist');
        return;
      }
      setPlaylists((prev) => [...prev, newPl]);
      setNewTitle('');
      setShowCreateModal(false);
    } catch {
      // fallback
    }
  };

  const handlePlayLiked = () => {
    if (songs.length > 0) {
      playSong(songs[0], songs);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-16">
      {/* Header with Title & Filter Pills */}
      <header className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-extrabold text-[#00daf6] tracking-tight">
            {t('library')}
          </h1>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-[#00ddfa] text-[#001f25] px-5 py-2.5 rounded-xl font-bold text-xs hover:opacity-90 transition-all cursor-pointer shadow-lg active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>{t('createPlaylist')}</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[#00daf6] text-[#001f25]'
                : 'bg-[#201f22] border border-white/10 text-[#bac9cd] hover:bg-[#2a2a2c]'
            }`}
          >
            {t('all')}
          </button>
          <button
            onClick={() => setActiveFilter('playlists')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeFilter === 'playlists'
                ? 'bg-[#00daf6] text-[#001f25]'
                : 'bg-[#201f22] border border-white/10 text-[#bac9cd] hover:bg-[#2a2a2c]'
            }`}
          >
            {t('playlists')}
          </button>
          <button
            onClick={() => setActiveFilter('ai')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'ai'
                ? 'bg-amber-400 text-zinc-950 font-bold'
                : 'bg-[#201f22] border border-amber-500/30 text-amber-300 hover:bg-[#2a2a2c]'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Lyria AI Tracks ({firestoreGeneratedTracks.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter('artists')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeFilter === 'artists'
                ? 'bg-[#00daf6] text-[#001f25]'
                : 'bg-[#201f22] border border-white/10 text-[#bac9cd] hover:bg-[#2a2a2c]'
            }`}
          >
            {t('artists')}
          </button>
        </div>
      </header>

      {/* Firestore AI Generated Tracks Section */}
      {(activeFilter === 'all' || activeFilter === 'ai') && firestoreGeneratedTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-amber-400" />
              <span>Saved Lyria AI Tracks (Synced via Firestore)</span>
            </h2>
            <span className="text-xs text-amber-400 font-semibold bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
              {firestoreGeneratedTracks.length} Saved in Cloud
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {firestoreGeneratedTracks.map((track) => (
              <div
                key={track.id}
                onClick={() => playSong(track, firestoreGeneratedTracks)}
                className="bg-zinc-900/90 border border-amber-500/20 hover:border-amber-500/50 rounded-2xl p-4 flex flex-col justify-between group cursor-pointer transition-all hover:bg-zinc-800 shadow-lg"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                    <Wand2 className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-white truncate group-hover:text-amber-300">
                      {track.title}
                    </h3>
                    <p className="text-xs text-amber-400/80 truncate mt-0.5">{track.artistName}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-zinc-500">{track.releaseDate}</span>
                  <button className="p-2 rounded-full bg-amber-500 text-zinc-950 hover:bg-amber-400 transition shadow">
                    <Play className="w-4 h-4 ml-0.5 fill-current" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bento Style Playlists Grid */}
      {(activeFilter === 'all' || activeFilter === 'playlists') && (
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Liked Songs Large Card */}
          <div
            onClick={handlePlayLiked}
            className="md:col-span-2 md:row-span-2 bg-gradient-to-br from-[#00ddfa] to-[#006877] rounded-2xl p-8 flex flex-col justify-end relative overflow-hidden group cursor-pointer shadow-xl transition-transform hover:scale-[1.01]"
          >
            <div className="absolute top-6 right-6 text-white/20 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
              <Heart className="w-24 h-24 fill-current" />
            </div>

            <div className="z-10">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-6 shadow-inner">
                <Heart className="w-8 h-8 text-white fill-current" />
              </div>
              <h2 className="text-3xl font-extrabold text-white mb-1">{t('likedSongs')}</h2>
              <p className="text-white/80 text-sm font-medium">
                {songs.length > 0 ? `${songs.length} songs` : '1,248 songs'}
              </p>
            </div>

            <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
              <button className="w-14 h-14 bg-[#aef0ff] rounded-full flex items-center justify-center shadow-2xl text-[#00363e] hover:scale-105 transition-transform">
                <Play className="w-7 h-7 fill-current ml-1" />
              </button>
            </div>
          </div>

          {/* Regular Playlists Cards */}
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="bg-[#201f22]/60 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex gap-4 items-center group cursor-pointer hover:bg-[#2a2a2c] transition-all shadow-md"
            >
              <img
                src={pl.coverUrl}
                alt={pl.title}
                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10 group-hover:scale-105 transition-transform"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-white truncate group-hover:text-[#00daf6] transition-colors">
                  {pl.title}
                </h3>
                <p className="text-xs text-[#bac9cd]/70 truncate mt-0.5">
                  Playlist • Zema
                </p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Artists You Follow Section */}
      {(activeFilter === 'all' || activeFilter === 'artists') && (
        <section className="space-y-6">
          <div className="flex justify-between items-end">
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <User className="w-5 h-5 text-[#00daf6]" />
              <span>Artists You Follow</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6">
            {DEFAULT_FOLLOWED_ARTISTS.map((artist) => (
              <div
                key={artist.id}
                className="flex flex-col items-center group cursor-pointer p-3 rounded-2xl hover:bg-[#201f22] transition-colors"
              >
                <div className="w-full aspect-square rounded-full border-2 border-transparent group-hover:border-[#00daf6] transition-all mb-3 relative overflow-hidden shadow-lg">
                  <img
                    src={artist.imageUrl}
                    alt={artist.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-[#00ddfa]/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Play className="w-10 h-10 text-white fill-white" />
                  </div>
                </div>
                <span className="text-sm font-bold text-white text-center truncate w-full group-hover:text-[#00daf6] transition-colors">
                  {artist.name}
                </span>
                <span className="text-xs text-[#bac9cd]/60 mt-0.5">{artist.type}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm bg-[#1c1b1d] border border-white/10 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <h3 className="text-sm font-bold text-white">Create New Ethiopian Playlist</h3>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Traditional Guragigna & Tizita"
              className="w-full px-4 py-2.5 bg-[#131315] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#00ddfa]"
            />
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={createPlaylist}
                className="flex-1 py-2.5 bg-[#00ddfa] hover:bg-[#00daf6] text-[#001f25] text-xs font-bold rounded-xl cursor-pointer"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
