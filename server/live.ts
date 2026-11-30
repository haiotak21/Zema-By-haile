import type http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { readAccessToken } from './auth/tokens';
import { findUserById, hasProAccess, type StoredUser } from './users';

// WebSocket Server for Gemini 3.1 Live API Voice Assistant (gemini-3.1-flash-live-preview)
export function setupWebSocket(httpServer: http.Server) {
  const wss = new WebSocketServer({ server: httpServer, path: '/live', maxPayload: 1024 * 1024 });

  wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const reject = (message: string, code: string) => {
      clientWs.send(JSON.stringify({ error: message, code }));
      clientWs.close(1008, code);
    };

    // Browsers attach cookies to WebSocket handshakes, so block other sites from opening
    // a socket with the user's session (cross-site WebSocket hijacking).
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        // invalid origin header
      }
      if (originHost !== req.headers.host) return reject('Origin not allowed', 'BAD_ORIGIN');
    }

    // Each connection opens a paid Gemini Live session: require a signed-in Pro user.
    const session = readAccessToken(req);
    if (!session) return reject('Please sign in to use Live Voice.', 'UNAUTHORIZED');
    let wsUser: StoredUser | null = null;
    try {
      wsUser = await findUserById(session.id);
    } catch {
      // treated as unauthorized below
    }
    if (!wsUser || wsUser.status !== 'active' || wsUser.tokenVersion !== session.tv) {
      return reject('Please sign in to use Live Voice.', 'UNAUTHORIZED');
    }
    if (!hasProAccess(wsUser)) return reject('Live Voice requires Zema Pro.', 'PRO_REQUIRED');

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      clientWs.send(JSON.stringify({ error: 'GEMINI_API_KEY is missing' }));
      return;
    }

    let liveSession: any = null;
    try {
      const ai = new GoogleGenAI({ apiKey });
      liveSession = await ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction:
            'You are Zema Live Voice Assistant, an authentic and enthusiastic AI music companion specializing in Ethiopian music, Ethio-jazz, Amharic lyrics, Kirar, Masinko, and Washint instruments.',
        },
        callbacks: {
          onmessage: (message) => {
            const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audio) clientWs.send(JSON.stringify({ audio }));
            const text = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (text) clientWs.send(JSON.stringify({ text }));
          },
        },
      });
    } catch (err) {
      console.warn('Gemini 3.1 Live session connect notice:', (err as Error).message);
    }

    clientWs.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());
        if (liveSession && msg.audio) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (liveSession && msg.text) {
          liveSession.sendRealtimeInput({
            text: msg.text,
          });
        } else if (typeof msg.text === 'string' && msg.text.length <= 2000) {
          let answer = '';
          if (apiKey) {
            try {
              const ai = new GoogleGenAI({ apiKey });
              const aiRes = await ai.models.generateContent({
                model: 'gemini-2.0-flash',
                contents: `You are Zema AI Voice Assistant, a master of Ethiopian music and global music culture.
User Query: "${msg.text}"`,
              });
              if (aiRes.text) answer = aiRes.text;
            } catch (err) {
              console.error('Gemini response error:', err);
            }
          }

          if (!answer) {
            answer = /[\u1200-\u137F]/.test(msg.text)
              ? 'ሰላም! ስለ ኢትዮጵያ ሙዚቃ፣ ትዝታ፣ ባቲ እና እንችሆዬ ዜማዎች ወይም ስለ አርቲስቶች የተጠየቁትን ማብራሪያ ለመስጠት ዝግጁ ነኝ።'
              : 'Greetings! I am Zema AI Voice Assistant, ready to discuss Ethiopian pentatonic scales!';
          }

          clientWs.send(JSON.stringify({ text: answer }));
        }
      } catch (err) {
        console.error('Error handling WS frame:', err);
      }
    });

    clientWs.on('close', () => {
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
      }
    });
  });
}

