/**
 * J.A.R.V.I.S 2.0 Speech Recognition & Gemini Flash TTS (Kore Female Voice) Engine
 * - Bulletproof SpeechRecognition session lifecycle (prevents InvalidStateError & stale onend races)
 * - Unlocked Web Audio API + Persistent HTMLAudioElement for Android/Chrome autoplay compliance
 * - Seamless multi-chunk neural TTS playback + Indian Female SpeechSynthesis fallback
 */

export interface SpeechRecognitionHandlers {
  onResult: (text: string, isFinal: boolean) => void;
  onError: (error: string) => void;
  onEnd: () => void;
  onStart: () => void;
}

export interface GeneratedTtsMetadata {
  audioUrl: string;
  audioChunkUrls?: string[];
  text: string;
  voiceName: string;
  language: string;
  modelUsed: string;
  latencyMs: number;
  cached: boolean;
  timestamp: string;
}

function sanitizeTextForClientSpeech(rawText: string): string {
  const cleaned = String(rawText || '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\bJ\.?\s*A\.?\s*R\.?\s*V\.?\s*I\.?\s*S\.?\b/gi, 'Jarvis')
    .replace(/[*#_~`\[\]>|•●↳⚡]/g, ' ')
    .replace(/\r?\n+/g, '. ')
    .replace(/\s*\.\s*\.\s*/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= 520) return cleaned;
  const truncated = cleaned.slice(0, 520);
  const lastPeriod = Math.max(
    truncated.lastIndexOf('. '),
    truncated.lastIndexOf('। '),
    truncated.lastIndexOf('! '),
    truncated.lastIndexOf('? ')
  );
  return lastPeriod > 160 ? truncated.slice(0, lastPeriod + 1).trim() : truncated.trim();
}

class JarvisSpeechEngine {
  private SpeechRecognitionCtor: any = null;
  private recognition: any = null;
  private isListening: boolean = false;
  private recognitionSessionId: number = 0;

  private synth: SpeechSynthesis | null = null;
  private femaleVoice: SpeechSynthesisVoice | null = null;
  private currentLanguage: 'Hinglish' | 'Hindi' | 'English' = 'Hinglish';

  // Unlocked Web Audio API & Persistent HTMLAudioElement for Android/Mobile Autoplay
  private audioContext: AudioContext | null = null;
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private sharedAudio: HTMLAudioElement | null = null;
  private audioUnlocked: boolean = false;

  // Gemini TTS Audio Playback State
  private currentAudio: HTMLAudioElement | null = null;
  private abortController: AbortController | null = null;
  private playbackSessionId: number = 0;
  private speakingState: boolean = false;
  private clientAudioCache: Map<string, GeneratedTtsMetadata> = new Map();
  private lastGeneratedAudio: GeneratedTtsMetadata | null = null;
  private listeners: Set<(meta: GeneratedTtsMetadata | null) => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      this.SpeechRecognitionCtor =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;

      if ('speechSynthesis' in window) {
        this.synth = window.speechSynthesis;
        this.loadFemaleVoice();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
          window.speechSynthesis.onvoiceschanged = () => this.loadFemaleVoice();
        }
      }

      // Create persistent audio element and unlock audio playback on first user interaction
      try {
        this.sharedAudio = new Audio();
        this.sharedAudio.preload = 'auto';
      } catch (_e) {
        // ignore
      }

      const unlockHandler = () => {
        this.unlockAudio();
      };

      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('touchstart', unlockHandler, { passive: true });
      window.addEventListener('click', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });
    }
  }

  public unlockAudio() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx && !this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext && this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
      }

      if (!this.audioUnlocked && this.sharedAudio) {
        // Play a tiny silent WAV once during user gesture to permanently unlock HTMLAudioElement on Android/iOS
        this.sharedAudio.src =
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        this.sharedAudio.volume = 0.01;
        const p = this.sharedAudio.play();
        if (p !== undefined) {
          p.then(() => {
            if (this.sharedAudio) {
              this.sharedAudio.pause();
              this.sharedAudio.currentTime = 0;
              this.sharedAudio.volume = 1.0;
            }
            this.audioUnlocked = true;
          }).catch(() => {});
        }
      }
    } catch (_e) {
      // ignore
    }
  }

  private loadFemaleVoice() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    if (!voices || voices.length === 0) return;

    const preferredVoices = voices.filter(
      (v) =>
        (v.lang.includes('hi') ||
          v.lang.includes('IN') ||
          v.lang.includes('en-IN') ||
          v.lang.includes('en-GB') ||
          v.lang.includes('en-US')) &&
        (v.name.toLowerCase().includes('female') ||
          v.name.toLowerCase().includes('swara') ||
          v.name.toLowerCase().includes('neerja') ||
          v.name.toLowerCase().includes('heera') ||
          v.name.toLowerCase().includes('veena') ||
          v.name.toLowerCase().includes('lekha') ||
          v.name.toLowerCase().includes('kalpana') ||
          v.name.toLowerCase().includes('google हिन्दी') ||
          v.name.toLowerCase().includes('google hindi'))
    );

    if (preferredVoices.length > 0) {
      // Prefer hi-IN or en-IN voices first
      const indianFemale = preferredVoices.find(
        (v) => v.lang.includes('hi') || v.lang.includes('IN')
      );
      this.femaleVoice = indianFemale || preferredVoices[0];
    } else {
      const hiOrInVoice = voices.find((v) => v.lang.includes('hi') || v.lang.includes('IN'));
      this.femaleVoice = hiOrInVoice || voices[0] || null;
    }
  }

  public subscribeAudioUpdates(cb: (meta: GeneratedTtsMetadata | null) => void): () => void {
    this.listeners.add(cb);
    if (this.lastGeneratedAudio) {
      cb(this.lastGeneratedAudio);
    }
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notifyListeners(meta: GeneratedTtsMetadata | null) {
    this.lastGeneratedAudio = meta;
    this.listeners.forEach((cb) => cb(meta));
  }

  public getLastGeneratedAudio(): GeneratedTtsMetadata | null {
    return this.lastGeneratedAudio;
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    return this.synth.getVoices();
  }

  public setVoice(voice: SpeechSynthesisVoice) {
    this.femaleVoice = voice;
  }

  public setLanguage(lang: 'Hinglish' | 'Hindi' | 'English') {
    this.currentLanguage = lang;
  }

  private detachAndStopCurrentRecognition() {
    if (this.recognition) {
      const oldRec = this.recognition;
      this.recognition = null;
      try {
        oldRec.onstart = null;
        oldRec.onresult = null;
        oldRec.onerror = null;
        oldRec.onend = null;
        oldRec.abort();
      } catch (_e) {
        try {
          oldRec.stop();
        } catch (_e2) {
          // ignore
        }
      }
    }
    this.isListening = false;
  }

  public startListening(handlers: SpeechRecognitionHandlers) {
    this.unlockAudio();

    if (!this.SpeechRecognitionCtor) {
      handlers.onError(
        'Speech recognition is not supported in this browser. Please use text typing.'
      );
      return;
    }

    // Increment session ID and cleanly dispose any previous recognition instance
    const sessionId = ++this.recognitionSessionId;
    this.detachAndStopCurrentRecognition();

    const rec = new this.SpeechRecognitionCtor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.lang = this.currentLanguage === 'English' ? 'en-IN' : 'hi-IN';

    this.recognition = rec;

    rec.onstart = () => {
      if (sessionId !== this.recognitionSessionId) return;
      this.isListening = true;
      handlers.onStart();
    };

    rec.onresult = (event: any) => {
      if (sessionId !== this.recognitionSessionId) return;
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      const text = (final || interim).trim();
      if (text) {
        handlers.onResult(text, Boolean(final));
      }
    };

    rec.onerror = (event: any) => {
      if (sessionId !== this.recognitionSessionId) return;
      const errCode = String(event?.error || 'Recognition error');
      this.isListening = false;

      // Ignore harmless 'aborted' or 'no-speech' errors so they trigger normal onEnd recovery
      if (errCode === 'aborted' || errCode === 'no-speech') {
        handlers.onEnd();
        return;
      }

      handlers.onError(errCode);
    };

    rec.onend = () => {
      if (sessionId !== this.recognitionSessionId) return;
      this.isListening = false;
      handlers.onEnd();
    };

    try {
      rec.start();
    } catch (err: any) {
      if (sessionId !== this.recognitionSessionId) return;
      this.isListening = false;
      handlers.onError(err?.message || 'Could not start microphone');
    }
  }

  public stopListening() {
    this.recognitionSessionId++;
    this.detachAndStopCurrentRecognition();
  }

  private base64ToUint8Array(base64Audio: string): Uint8Array {
    const binaryString = window.atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  private base64ToAudioBlobUrl(base64Audio: string, mimeType = 'audio/wav'): string {
    const bytes = this.base64ToUint8Array(base64Audio);
    const blob = new Blob([bytes as unknown as BlobPart], { type: mimeType });
    return URL.createObjectURL(blob);
  }

  /**
   * Plays one or more audio chunks seamlessly via Web Audio API (AudioContext),
   * or falls back to sequential HTMLAudioElement playback.
   */
  private async playChunksSeamlessly(
    chunkUrls: string[],
    playbackRate: number,
    playId: number,
    options: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: () => void;
    }
  ): Promise<boolean> {
    if (chunkUrls.length === 0) return false;

    // Strategy A: Try Web Audio API (AudioContext) for gapless multi-chunk playback that bypasses mobile autoplay restrictions
    try {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx && !this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext) {
        if (this.audioContext.state === 'suspended') {
          await this.audioContext.resume();
        }

        const decodedBuffers: AudioBuffer[] = [];
        for (const url of chunkUrls) {
          if (playId !== this.playbackSessionId) return true;
          const resp = await fetch(url);
          const arrBuf = await resp.arrayBuffer();
          const audioBuf = await this.audioContext.decodeAudioData(arrBuf.slice(0));
          decodedBuffers.push(audioBuf);
        }

        if (playId !== this.playbackSessionId) return true;

        if (decodedBuffers.length > 0) {
          const sampleRate = decodedBuffers[0].sampleRate;
          const numChannels = decodedBuffers[0].numberOfChannels;
          const totalLength = decodedBuffers.reduce((acc, b) => acc + b.length, 0);

          const combinedBuffer = this.audioContext.createBuffer(
            numChannels,
            totalLength,
            sampleRate
          );

          for (let ch = 0; ch < numChannels; ch++) {
            const channelData = combinedBuffer.getChannelData(ch);
            let offset = 0;
            for (const b of decodedBuffers) {
              const srcCh = ch < b.numberOfChannels ? ch : 0;
              channelData.set(b.getChannelData(srcCh), offset);
              offset += b.length;
            }
          }

          return await new Promise<boolean>((resolve) => {
            if (!this.audioContext || playId !== this.playbackSessionId) {
              resolve(true);
              return;
            }

            const source = this.audioContext.createBufferSource();
            source.buffer = combinedBuffer;
            source.playbackRate.value = playbackRate;
            source.connect(this.audioContext.destination);
            this.activeBufferSource = source;

            this.speakingState = true;
            options.onStart?.();

            source.onended = () => {
              if (this.activeBufferSource === source) {
                this.activeBufferSource = null;
              }
              if (playId === this.playbackSessionId) {
                this.speakingState = false;
                options.onEnd?.();
              }
              resolve(true);
            };

            source.start(0);
          });
        }
      }
    } catch (_webAudioErr) {
      // Fall through to Strategy B (Sequential HTMLAudioElement)
    }

    // Strategy B: Sequential HTMLAudioElement playback using persistent unlocked sharedAudio
    try {
      const audio = this.sharedAudio || new Audio();
      this.currentAudio = audio;
      audio.volume = 1.0;

      let started = false;
      for (let i = 0; i < chunkUrls.length; i++) {
        if (playId !== this.playbackSessionId) return true;
        const url = chunkUrls[i];

        const chunkPlayed = await new Promise<boolean>((resolve) => {
          if (playId !== this.playbackSessionId) {
            resolve(true);
            return;
          }

          audio.src = url;
          audio.playbackRate = playbackRate;
          (audio as any).preservesPitch = true;

          audio.onplay = () => {
            if (!started) {
              started = true;
              this.speakingState = true;
              options.onStart?.();
            }
          };

          audio.onended = () => {
            resolve(true);
          };

          audio.onerror = () => {
            resolve(false);
          };

          audio.play().catch(() => {
            resolve(false);
          });
        });

        if (!chunkPlayed) {
          return false;
        }
      }

      if (playId === this.playbackSessionId) {
        this.currentAudio = null;
        this.speakingState = false;
        options.onEnd?.();
      }
      return true;
    } catch (_htmlAudioErr) {
      return false;
    }
  }

  /**
   * Speaks text using Google Gemini Flash TTS with the natural "Kore" female voice.
   * Falls back to browser SpeechSynthesis only if network/API is unreachable.
   */
  public async speak(
    text: string,
    options: {
      pitch?: number;
      rate?: number;
      language?: 'Hinglish' | 'Hindi' | 'English';
      onStart?: () => void;
      onEnd?: () => void;
      onError?: () => void;
    } = {}
  ): Promise<GeneratedTtsMetadata | null> {
    this.unlockAudio();
    this.stopSpeaking();

    const cleanText = sanitizeTextForClientSpeech(text);
    if (!cleanText) {
      options.onEnd?.();
      return null;
    }

    const lang = options.language || this.currentLanguage || 'Hinglish';
    const cacheKey = `Kore:${cleanText}`;
    const playId = ++this.playbackSessionId;

    this.speakingState = true;
    const abortController = new AbortController();
    this.abortController = abortController;

    const startTime = performance.now();

    try {
      let metadata: GeneratedTtsMetadata;

      if (this.clientAudioCache.has(cacheKey)) {
        const cached = this.clientAudioCache.get(cacheKey)!;
        metadata = {
          ...cached,
          cached: true,
          latencyMs: Math.round(performance.now() - startTime),
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
      } else {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            language: lang,
            voiceName: 'Kore',
          }),
          signal: abortController.signal,
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.audioBase64 || data.useBrowserFallback) {
          this.fallbackBrowserSpeak(cleanText, lang, options);
          return null;
        }

        const mimeType = data.mimeType || 'audio/wav';
        const audioUrl = this.base64ToAudioBlobUrl(data.audioBase64, mimeType);
        const rawChunks: string[] =
          Array.isArray(data.audioChunks) && data.audioChunks.length > 0
            ? data.audioChunks
            : [data.audioBase64];
        const audioChunkUrls = rawChunks.map((chunkB64) =>
          this.base64ToAudioBlobUrl(chunkB64, mimeType)
        );
        const latencyMs = Math.round(performance.now() - startTime);

        metadata = {
          audioUrl,
          audioChunkUrls,
          text: cleanText,
          voiceName: data.voiceName || 'Kore',
          language: lang,
          modelUsed: data.modelUsed || 'gemini-2.5-flash-preview-tts',
          latencyMs,
          cached: Boolean(data.cached),
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };

        if (metadata.modelUsed.startsWith('gemini-')) {
          this.clientAudioCache.set(cacheKey, metadata);
        }
      }

      if (abortController.signal.aborted || playId !== this.playbackSessionId) {
        this.speakingState = false;
        return metadata;
      }

      this.notifyListeners(metadata);

      const playbackRate = options.rate ? Math.max(0.85, Math.min(1.25, options.rate)) : 1.0;
      const chunkUrls =
        metadata.audioChunkUrls && metadata.audioChunkUrls.length > 0
          ? metadata.audioChunkUrls
          : [metadata.audioUrl];

      const played = await this.playChunksSeamlessly(
        chunkUrls,
        playbackRate,
        playId,
        options
      );

      if (!played && playId === this.playbackSessionId) {
        this.fallbackBrowserSpeak(cleanText, lang, options);
      }

      return metadata;
    } catch (err: any) {
      if (err?.name === 'AbortError' || playId !== this.playbackSessionId) {
        this.speakingState = false;
        return null;
      }

      this.fallbackBrowserSpeak(cleanText, lang, options);
      return null;
    }
  }

  private fallbackBrowserSpeak(
    cleanText: string,
    lang: 'Hinglish' | 'Hindi' | 'English',
    options: {
      pitch?: number;
      rate?: number;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: () => void;
    }
  ) {
    if (!this.synth) {
      this.speakingState = false;
      options.onEnd?.();
      return;
    }

    this.loadFemaleVoice();

    try {
      if (this.synth.speaking || this.synth.pending) {
        this.synth.cancel();
      }
      this.synth.resume();
    } catch (_e) {
      // ignore
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang === 'English' ? 'en-IN' : 'hi-IN';
    if (this.femaleVoice) {
      utterance.voice = this.femaleVoice;
    }
    utterance.pitch = options.pitch ?? 1.05;
    utterance.rate = options.rate ?? 1.0;

    utterance.onstart = () => {
      this.speakingState = true;
      options.onStart?.();
    };
    utterance.onend = () => {
      this.speakingState = false;
      options.onEnd?.();
    };
    utterance.onerror = () => {
      this.speakingState = false;
      options.onEnd?.();
    };

    try {
      this.synth.speak(utterance);
    } catch (_e) {
      this.speakingState = false;
      options.onEnd?.();
    }
  }

  public stopSpeaking() {
    this.playbackSessionId++;

    if (this.abortController) {
      try {
        this.abortController.abort();
      } catch (_e) {
        // ignore
      }
      this.abortController = null;
    }

    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.onended = null;
        this.activeBufferSource.stop(0);
        this.activeBufferSource.disconnect();
      } catch (_e) {
        // ignore
      }
      this.activeBufferSource = null;
    }

    if (this.currentAudio) {
      try {
        this.currentAudio.onended = null;
        this.currentAudio.onerror = null;
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (_e) {
        // ignore
      }
      this.currentAudio = null;
    }

    if (this.sharedAudio) {
      try {
        this.sharedAudio.onended = null;
        this.sharedAudio.onerror = null;
        this.sharedAudio.pause();
      } catch (_e) {
        // ignore
      }
    }

    if (this.synth) {
      try {
        if (this.synth.speaking || this.synth.pending) {
          this.synth.cancel();
        }
      } catch (_e) {
        // ignore
      }
    }

    this.speakingState = false;
  }

  public isSpeaking(): boolean {
    return this.speakingState || Boolean(this.synth && this.synth.speaking);
  }
}

export const speechEngine = new JarvisSpeechEngine();
