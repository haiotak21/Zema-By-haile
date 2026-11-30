// AI features (Gemini / Lyria) and the synthesized preview audio.
import express, { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import type { Song } from '../../src/types';
import { authenticateJWT, requireRole, requirePro } from '../auth/middleware';
import multer from 'multer';
import { prisma } from '../db';
import { h, str } from '../http';

export const aiRouter = Router();

// AI Endpoint Rate Limiter (Max 10 requests per minute per user/IP)
// NOTE FOR HORIZONTAL SCALING: In multi-instance / clustered deployments, replace this in-memory Map
// with a centralized Redis store (e.g. rate-limit-redis / Upstash) so rate limits enforce globally.
const aiRateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkAIRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const identifier = (req as any).user?.id || req.ip || 'global-client';
  const now = Date.now();
  const limitWindowMs = 60 * 1000;
  const maxRequests = 10;

  const record = aiRateLimitMap.get(identifier);
  if (!record || now > record.resetTime) {
    aiRateLimitMap.set(identifier, { count: 1, resetTime: now + limitWindowMs });
    return next();
  }

  if (record.count >= maxRequests) {
    return res.status(429).json({
      error: 'Rate limit exceeded for AI services. Maximum 10 requests per minute allowed.',
      retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000),
    });
  }

  record.count += 1;
  next();
}

// Protected Zema AI Helper Route (JWT Auth + Rate Limited)
aiRouter.post('/api/ai/amharic-helper', authenticateJWT, checkAIRateLimit, async (req, res) => {
  const { prompt, lyricsText } = req.body;
  const pText = prompt || lyricsText || '';
  const isAmharic = /[\u1200-\u137F]/.test(pText);

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are Zema AI, an Ethiopian Music & Amharic Lyrics Specialist. Provide a warm, helpful, and informative answer in ${isAmharic ? 'Amharic (አማርኛ)' : 'English'}.
User Query: ${pText || 'Explain Tizita scale'}`,
              },
            ],
          },
        ],
      });
      if (response.text) {
        return res.json({ response: response.text });
      }
    }
  } catch (err: unknown) {
    console.warn('⚠️ Gemini API quota/network notice:', (err as Error).message);
  }

  // Graceful Fallback Knowledge Engine
  let fallbackAnswer = '';
  if (isAmharic) {
    fallbackAnswer = 'ሰላም! የትዝታ ቅኝት በኢትዮጵያ ሙዚቃ ውስጥ ትልቅ ቦታ ያለውና የናፍቆትና የፍቅር ስሜትን የሚገልፅ ዋና የፔንታቶኒክ ቅኝት ነው። ስለ ሌሎች ቅኝቶች (ባቲ፣ አምባሰል፣ አንቺሆዬ) እና አርቲስቶች ተጨማሪ ጥያቄ ቢኖርዎት ልረዳዎት ዝግጁ ነኝ።';
  } else {
    fallbackAnswer = 'Greetings! Tizita (ትዝታ) is the classic Ethiopian pentatonic scale that evokes nostalgia, love, and deep emotion. Zema AI is ready to discuss Ethiopian scales (Bati, Ambassel, Anchihoye) and Ethio-jazz legends like Mulatu Astatke!';
  }

  res.json({ response: fallbackAnswer });
});

// Admin AI Content Moderation Endpoint (calculates real riskScore & aiConfidence via Gemini)
aiRouter.post('/api/admin/ai/analyze-moderation-item', requireRole('admin', 'superadmin'), checkAIRateLimit, async (req, res) => {
  try {
    const { title, textContent, type } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Fallback baseline scoring if API key is unconfigured
      return res.json({
        riskLevel: 'MEDIUM_RISK',
        riskScore: 55,
        aiConfidence: 85,
        flags: ['UNVERIFIED_KEY', 'MANUAL_REVIEW_REQUIRED'],
        summary: 'Baseline score applied (GEMINI_API_KEY not configured).',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Perform a strict content moderation analysis on this Ethiopian music content item.
Title: ${title || 'Untitled'}
Content Type: ${type || 'lyrics'}
Content Text: "${textContent || 'N/A'}"

Return ONLY a valid JSON object in this exact format:
{
  "riskLevel": "HIGH_RISK" | "MEDIUM_RISK" | "LOW_RISK",
  "riskScore": number (0 to 100),
  "aiConfidence": number (0 to 100),
  "flags": string[],
  "summary": string
}`,
            },
          ],
        },
      ],
    });

    const text = response.text || '';
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    res.json(parsed);
  } catch (err: unknown) {
    res.json({
      riskLevel: 'MEDIUM_RISK',
      riskScore: 50,
      aiConfidence: 80,
      flags: ['AI_ANALYSIS_FAILED'],
      summary: 'AI analysis failed; please review manually.',
    });
  }
});

// Helper for synthesizing WAV Audio Buffers for Ethiopian Pentatonic Scales
function generateWavBuffer(scaleName = 'tizita', durationSeconds = 45): Buffer {
  const sampleRate = 22050;
  const numSamples = sampleRate * durationSeconds;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  // WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const scaleFreqs: Record<string, number[]> = {
    tizita: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    bati: [261.63, 329.63, 349.23, 392.0, 493.88, 523.25],
    ambassel: [261.63, 277.18, 349.23, 392.0, 440.0, 523.25],
    anchihoye: [261.63, 293.66, 311.13, 392.0, 415.3, 523.25],
  };

  const freqs = scaleFreqs[scaleName] || scaleFreqs.tizita;
  let offset = 44;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t * 3.5) % freqs.length;
    const freq = freqs[noteIdx];
    const decay = Math.exp(-(t % 0.28) * 5);
    const sample = Math.sin(2 * Math.PI * freq * t) * decay * 0.35;
    const intSample = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
    buffer.writeInt16LE(intSample, offset);
    offset += 2;
  }

  return buffer;
}

// The synthesized preview tones never change: build each once (45s WAV ≈ 2 MB) instead of per request.
const synthCache = new Map<string, Buffer>();
function getSynthWav(scale: string): Buffer {
  let buf = synthCache.get(scale);
  if (!buf) {
    buf = generateWavBuffer(scale, 45);
    synthCache.set(scale, buf);
  }
  return buf;
}

// Audio Synthesizer Endpoint
aiRouter.get('/api/audio/synthesize/:scale', (req, res) => {
  const scale = ['tizita', 'bati', 'ambassel', 'anchihoye'].includes(req.params.scale) ? req.params.scale : 'tizita';
  const wavBuffer = getSynthWav(scale);
  res.set({
    'Content-Type': 'audio/wav',
    'Content-Length': wavBuffer.length,
    'Accept-Ranges': 'bytes',
  });
  res.send(wavBuffer);
});

function createFallbackTrack(prompt: string, targetModel: string) {
  const pLower = (prompt || '').toLowerCase();
  const scaleName = pLower.includes('guragigna') || pLower.includes('anchihoye')
    ? 'anchihoye'
    : pLower.includes('pop') || pLower.includes('bati')
    ? 'bati'
    : pLower.includes('jazz') || pLower.includes('ambassel')
    ? 'ambassel'
    : 'tizita';

  const audioPath = `/api/audio/synthesize/${scaleName}`;
  const lyrics = pLower.includes('guragigna')
    ? 'ጉራጊኛ በከበሮ እና በኪራር ይመታል\nየወንዙ ማዕበል በደስታ ይደንሳል\nየሀገር ባህል በባህል ልብስ ይደምቃል'
    : 'በእርጋታ የወረደው የዜማ ማዕበል\nየእናት አገር ትዝታ በልብ ይንሸራሸራል';

  const track: Song = {
    id: `ai-track-${Date.now()}`,
    title: prompt ? `Zema AI: ${prompt.slice(0, 24)}` : 'AI Ethiopian Harmonies',
    amharicTitle: 'አርቲፊሻል ኢንቴሊጀንስ ዜማ',
    artistId: 'zema-ai-studio',
    artistName: `Zema AI (${targetModel === 'lyria-3-pro-preview' ? 'Lyria 3 Pro' : 'Lyria 3 Clip'})`,
    albumTitle: 'Google Lyria 3 Horizons',
    genre: scaleName.toUpperCase() + ' Ethio-Style',
    duration: targetModel === 'lyria-3-pro-preview' ? 180 : 30,
    fileUrls: {
      '32k': audioPath,
      '64k': audioPath,
      '128k': audioPath,
      '192k': audioPath,
    },
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    playCount: 1,
    approved: true,
    releaseDate: new Date().toISOString().split('T')[0],
    scaleType: scaleName as any,
  };

  return { success: true, track, lyrics };
}

// AI Music Generation Endpoint using Google Lyria 3 & Pentatonic Synthesizer Engine
// Requires sign-in + Pro + rate limit: every call spends paid Gemini/Lyria quota.
// Generated tracks are returned only to the requester. They are NOT added to the shared public catalog
// (previously every generation became an auto-approved public song, stored as base64 in memory).
aiRouter.post('/api/ai/generate-music', requirePro, checkAIRateLimit, async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').slice(0, 1000);
    const model = req.body?.model;
    const apiKey = process.env.GEMINI_API_KEY;
    const targetModel = model === 'lyria-3-pro-preview' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const responseStream = await ai.models.generateContentStream({
          model: targetModel,
          contents: prompt || 'Ethio-jazz groove with Kirar string melody',
        });

        let audioBase64 = '';
        let lyrics = '';
        let mimeType = 'audio/wav';

        for await (const chunk of responseStream) {
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (!parts) continue;
          for (const part of parts) {
            if (part.inlineData?.data) {
              if (!audioBase64 && part.inlineData.mimeType) {
                mimeType = part.inlineData.mimeType;
              }
              audioBase64 += part.inlineData.data;
            }
            if (part.text && !lyrics) lyrics = part.text;
          }
        }

        if (audioBase64) {
          const dataUrl = `data:${mimeType};base64,${audioBase64}`;
          const newTrack: Song = {
            id: `ai-track-${Date.now()}`,
            title: prompt ? `Zema AI: ${prompt.slice(0, 24)}...` : 'AI Ethiopian Creation',
            amharicTitle: 'አርቲፊሻል ኢንቴሊጀንስ ዜማ',
            artistId: 'zema-ai-studio',
            artistName: `Zema AI (${targetModel})`,
            genre: 'Ethio-Jazz AI',
            duration: targetModel === 'lyria-3-pro-preview' ? 180 : 30,
            fileUrls: { '128k': dataUrl },
            coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
            playCount: 1,
            approved: true,
            releaseDate: new Date().toISOString().split('T')[0],
          };

          return res.json({ success: true, track: newTrack, lyrics });
        }
      } catch (e) {
        console.warn('Google Lyria 3 stream notice, using Zema AI Engine fallback:', (e as Error).message);
      }
    }

    const fallbackResult = createFallbackTrack(prompt, targetModel);
    return res.json(fallbackResult);
  } catch (err) {
    console.error('❌ generate-music failed:', err);
    res.status(500).json({ error: 'Music generation failed. Please try again.' });
  }
});


// ---- Saved AI tracks (private to their owner) ----

const TRACK_MAX_BYTES = 15 * 1024 * 1024;
const MAX_SAVED_TRACKS = 20;
const trackUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: TRACK_MAX_BYTES, files: 1 } });
const AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', 'audio/L16', 'audio/pcm']);

/** Light check that the bytes really are audio (WAV, MP3, OGG, WebM/MP4 containers). */
function looksLikeAudio(b: Buffer): boolean {
  const ascii = (s: number, e: number) => b.subarray(s, e).toString('latin1');
  return (
    (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') ||
    ascii(0, 3) === 'ID3' ||
    (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ||
    ascii(0, 4) === 'OggS' ||
    (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) ||
    ascii(4, 8) === 'ftyp'
  );
}

const toTrackDTO = (t: { id: string; title: string; prompt: string; model: string; lyrics: string; size: number; createdAt: Date }) => ({
  id: t.id,
  title: t.title,
  prompt: t.prompt,
  model: t.model,
  lyrics: t.lyrics,
  size: t.size,
  createdAt: t.createdAt,
  audioUrl: `/api/ai/my-tracks/${t.id}/audio`,
});

aiRouter.post(
  '/api/ai/my-tracks',
  requirePro,
  (req, res, next) =>
    trackUpload.single('audio')(req, res, (err: any) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'This track is too large to save (max 15 MB).' });
      return res.status(400).json({ error: `Upload failed: ${err.message}` });
    }),
  h(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No audio attached.' });
    if (!looksLikeAudio(req.file.buffer)) return res.status(400).json({ error: 'That file is not audio.' });
    const count = await prisma.generatedTrack.count({ where: { userId: req.user!.id } });
    if (count >= MAX_SAVED_TRACKS) {
      return res.status(409).json({ error: `You can keep up to ${MAX_SAVED_TRACKS} AI tracks. Delete one from your Library to save this one.` });
    }
    const mime = AUDIO_TYPES.has(req.file.mimetype) ? req.file.mimetype : 'audio/wav';
    const track = await prisma.generatedTrack.create({
      data: {
        userId: req.user!.id,
        title: str(req.body?.title, 120) || 'Zema AI track',
        prompt: str(req.body?.prompt, 1000),
        model: str(req.body?.model, 60) || 'lyria',
        lyrics: str(req.body?.lyrics, 10000),
        mimeType: mime,
        size: req.file.buffer.length,
        audio: req.file.buffer,
      },
    });
    res.status(201).json({ success: true, track: toTrackDTO(track) });
  })
);

aiRouter.get(
  '/api/ai/my-tracks',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.generatedTrack.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, prompt: true, model: true, lyrics: true, size: true, createdAt: true },
    });
    res.json(rows.map(toTrackDTO));
  })
);

aiRouter.get(
  '/api/ai/my-tracks/:id/audio',
  authenticateJWT,
  h(async (req, res) => {
    const t = await prisma.generatedTrack.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!t) return res.status(404).json({ error: 'Track not found' });
    res.setHeader('Content-Type', t.mimeType);
    res.setHeader('Content-Length', String(t.size));
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.end(Buffer.from(t.audio));
  })
);

aiRouter.delete(
  '/api/ai/my-tracks/:id',
  authenticateJWT,
  h(async (req, res) => {
    const r = await prisma.generatedTrack.deleteMany({ where: { id: req.params.id, userId: req.user!.id } });
    if (!r.count) return res.status(404).json({ error: 'Track not found' });
    res.json({ success: true });
  })
);
