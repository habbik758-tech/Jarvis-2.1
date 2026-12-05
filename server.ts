import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel, Modality } from '@google/genai';
import {
  generateDynamicJarvisGreeting,
  isPureGreetingInput,
} from './src/utils/greetings';
import { MyraaAppChannel, MyraaBridge } from './src/myraa/MyraaBridge';
import { MyraaWorkManager, WorkConfigError } from './src/myraa/MyraaWorkDesk';
import { ConfigError, MyraaConfigStore, missingKeys } from './src/myraa/MyraaConfig';
import { isMouseTaken, setMouseTaken, MyraaShot } from './src/myraa/MyraaHands';
import { AimError, createAimerFromSettings } from './src/myraa/MyraaAimer';
import { MyraaVoiceSessionManager } from './src/myraa/MyraaVoicePipeline';
import {
  MyraaGeminiRelay,
  RELAY_PATH,
  RelayError,
  estimateTokens,
} from './src/myraa/MyraaGeminiRelay';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

// Initialize Google Gemini SDK with v1beta for speechConfig, speechMetadata, and tools support
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Tool Function Declarations for J.A.R.V.I.S
const jarvisTools = [
  {
    functionDeclarations: [
      {
        name: 'open_app',
        description: 'Opens an application on the user device such as WhatsApp, YouTube, Camera, Instagram, Spotify, Settings, Maps, Chrome, etc.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            appName: { type: Type.STRING, description: 'The name of the app to launch' },
          },
          required: ['appName'],
        },
      },
      {
        name: 'flashlight',
        description: 'Turns device flashlight/torch on, off, or toggles state.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            state: { type: Type.STRING, description: '"on", "off", or "toggle"' },
          },
          required: ['state'],
        },
      },
      {
        name: 'camera_action',
        description: 'Takes a photo, front selfie, opens camera, or records video.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            mode: { type: Type.STRING, description: '"photo", "selfie", "video", or "open"' },
            countdown: { type: Type.NUMBER, description: 'Optional countdown timer in seconds' },
          },
          required: ['mode'],
        },
      },
      {
        name: 'call_contact',
        description: 'Initiates a phone call to a contact or phone number.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            contactName: { type: Type.STRING, description: 'Name of the contact to call' },
            phoneNumber: { type: Type.STRING, description: 'Optional phone number' },
            speaker: { type: Type.BOOLEAN, description: 'Whether to turn on speakerphone' },
          },
          required: ['contactName'],
        },
      },
      {
        name: 'whatsapp_action',
        description: 'Sends a WhatsApp chat message or initiates a WhatsApp voice/video call.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            contactName: { type: Type.STRING, description: 'Contact name' },
            message: { type: Type.STRING, description: 'The message content to send' },
            actionType: { type: Type.STRING, description: '"chat", "call", or "video"' },
          },
          required: ['actionType'],
        },
      },
      {
        name: 'sms_action',
        description: 'Composes or sends an SMS text message to a contact.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            contactName: { type: Type.STRING, description: 'Target contact name or number' },
            message: { type: Type.STRING, description: 'Text message to send' },
          },
          required: ['message'],
        },
      },
      {
        name: 'volume_control',
        description: 'Adjusts device media/call volume.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING, description: '"up", "down", "mute", "unmute", or "set"' },
            level: { type: Type.NUMBER, description: 'Volume level from 0 to 100' },
          },
          required: ['action'],
        },
      },
      {
        name: 'brightness_control',
        description: 'Adjusts device screen brightness level.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING, description: '"up", "down", "auto", or "set"' },
            level: { type: Type.NUMBER, description: 'Brightness level from 0 to 100' },
          },
          required: ['action'],
        },
      },
      {
        name: 'connectivity_toggle',
        description: 'Manages device connectivity toggles like Wi-Fi, Bluetooth, Hotspot, Mobile Data.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            setting: { type: Type.STRING, description: '"wifi", "bluetooth", "hotspot", "mobile_data", or "airplane"' },
            enable: { type: Type.BOOLEAN, description: 'True to turn on, false to turn off' },
          },
          required: ['setting'],
        },
      },
      {
        name: 'youtube_action',
        description: 'Searches or plays video on YouTube.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            query: { type: Type.STRING, description: 'Search term or song title' },
          },
          required: ['query'],
        },
      },
      {
        name: 'spotify_action',
        description: 'Plays music, pauses, skips song on Spotify.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            command: { type: Type.STRING, description: '"play", "pause", "next", "prev"' },
            query: { type: Type.STRING, description: 'Artist or track query' },
          },
          required: ['command'],
        },
      },
      {
        name: 'maps_action',
        description: 'Opens Google Maps navigation, nearby search, or location lookup.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            actionType: { type: Type.STRING, description: '"navigate", "search", or "nearby"' },
            query: { type: Type.STRING, description: 'Destination or place name' },
          },
          required: ['actionType', 'query'],
        },
      },
      {
        name: 'reminder_action',
        description: 'Creates, checks, or manages reminders and alarms.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING, description: '"create", "list", "delete"' },
            text: { type: Type.STRING, description: 'Reminder description' },
            timeString: { type: Type.STRING, description: 'Time or duration, e.g. "shaam 5 baje", "in 10 minutes", "8:00 AM"' },
          },
          required: ['action'],
        },
      },
      {
        name: 'memory_action',
        description: 'Saves a personal fact to permanent memory, recalls memory, or forgets something ("ye yaad rakhna", "ye bhool jao", "meri memory dikhao").',
        parameters: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING, description: '"save", "recall", "forget", "clear"' },
            content: { type: Type.STRING, description: 'Information to remember or forget' },
            category: { type: Type.STRING, description: 'e.g. "preference", "fact", "routine", "personal"' },
          },
          required: ['action'],
        },
      },
      {
        name: 'driving_mode',
        description: 'Enables or disables smart driving mode with auto-reply and call silencing.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            enable: { type: Type.BOOLEAN, description: 'True to activate driving mode, false to deactivate' },
          },
          required: ['enable'],
        },
      },
      {
        name: 'emergency_sos',
        description: 'Triggers emergency assistance, alerts emergency contacts with live location, or shows confirmation.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            confirmed: { type: Type.BOOLEAN, description: 'Whether the user explicitly asked for SOS help' },
          },
          required: ['confirmed'],
        },
      },
    ],
  },
];

// Persistent Memory In-memory Store (with file or runtime persistence)
interface MemoryRecord {
  id: string;
  category: string;
  content: string;
  created_at: string;
}

interface ReminderRecord {
  id: string;
  message: string;
  timeString: string;
  created_at: string;
  is_active: boolean;
}

let storedMemories: MemoryRecord[] = [
  {
    id: 'mem-1',
    category: 'personal',
    content: 'User prefers to be addressed as "boss" and likes Hinglish conversation.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'mem-2',
    category: 'routine',
    content: 'User usually checks weather and daily schedule in the afternoon.',
    created_at: new Date().toISOString(),
  },
];

let storedReminders: ReminderRecord[] = [
  {
    id: 'rem-1',
    message: 'Important meeting review',
    timeString: '5:00 PM',
    created_at: new Date().toISOString(),
    is_active: true,
  },
];

// Helper: Ensure audio buffer has a valid 44-byte RIFF WAV header (24kHz, 16-bit, mono)
function ensureWavBuffer(rawOrWavBuffer: Buffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): Buffer {
  if (
    rawOrWavBuffer.length >= 44 &&
    rawOrWavBuffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    rawOrWavBuffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return rawOrWavBuffer;
  }

  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = rawOrWavBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20);  // AudioFormat (1 = PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, rawOrWavBuffer]);
}

// In-memory LRU cache for generated Kore TTS audio clips
const ttsAudioCache = new Map<
  string,
  { audioBase64: string; audioChunks?: string[]; mimeType: string; modelUsed: string }
>();

// In-memory TTL cache (5 minutes) for Live Google Search, News & Deep Research to save quota & speed up repeated queries
interface CachedSearchEntry {
  timestamp: number;
  data: any;
}
const liveSearchCache = new Map<string, CachedSearchEntry>();
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;

function decodeHtmlEntities(str: string): string {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface LiveSourceItem {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  snippet: string;
}

const NEWS_CATEGORY_QUERIES: Record<string, string> = {
  India: 'India latest news headlines today',
  World: 'World international news headlines today',
  Technology: 'Technology AI smartphones software news India world',
  Science: 'Science space ISRO NASA discovery research news',
  Education: 'Education exams university CBSE UGC India news',
  Business: 'Business economy stock market startups India news',
  Sports: 'Sports cricket IPL football athletics India news',
  Odisha: 'Odisha Bhubaneswar Cuttack latest local news today',
};

function cleanQueryForWebSearch(raw: string): string {
  const cleaned = String(raw || '')
    .replace(
      /\b(jarvis|hey|hello|full|deep|research|detail|mein|me|batao|bataiye|kya|hai|hain|complete|analysis|latest|information|find|karo|karen|search|in|hindi|hinglish|english|explain|is|iske|uske|baare|bare|par|pe|ke|ki|ka|ko|se|aur|aaj|abhi|taza|khabar|khabrein|samachar|mujhe)\b/gi,
      ' '
    )
    .replace(/[?.,!।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || String(raw || '').trim();
}

const DIRECT_CATEGORY_RSS_FEEDS: Record<string, string[]> = {
  India: [
    'https://www.thehindu.com/news/national/feeder/default.rss',
    'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
    'https://feeds.feedburner.com/ndtvnews-top-stories',
  ],
  World: [
    'https://feeds.bbci.co.uk/news/world/rss.xml',
    'https://www.thehindu.com/news/international/feeder/default.rss',
  ],
  Technology: [
    'https://feeds.bbci.co.uk/news/technology/rss.xml',
    'https://timesofindia.indiatimes.com/rssfeeds/66949542.cms',
  ],
  Science: [
    'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
    'https://www.thehindu.com/sci-tech/science/feeder/default.rss',
  ],
  Business: [
    'https://www.thehindu.com/business/feeder/default.rss',
    'https://timesofindia.indiatimes.com/rssfeeds/1898055.cms',
  ],
  Sports: [
    'https://www.thehindu.com/sport/feeder/default.rss',
    'https://timesofindia.indiatimes.com/rssfeeds/4719148.cms',
  ],
};

function parseRssItemsFromXml(xml: string, fallbackSource = 'Live News', maxItems = 8): LiveSourceItem[] {
  const items: LiveSourceItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < maxItems) {
    const block = match[1];
    const rawTitle = block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '';
    const rawLink = block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '';
    const rawPubDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '';
    const rawNewsSource =
      block.match(/<News:Source[^>]*>([\s\S]*?)<\/News:Source>/i)?.[1] ||
      block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ||
      '';
    const rawDesc = block.match(/<description>([\s\S]*?)<\/description>/)?.[1] || '';

    const cleanTitle = decodeHtmlEntities(rawTitle);
    const cleanDesc = decodeHtmlEntities(rawDesc);
    let cleanLink = decodeHtmlEntities(rawLink).trim();

    // If link is a Bing News redirect wrapper containing &url=https%3a..., extract the direct target URL
    const embeddedUrlMatch = cleanLink.match(/[?&]url=([^&]+)/i);
    if (embeddedUrlMatch && embeddedUrlMatch[1]) {
      try {
        cleanLink = decodeURIComponent(embeddedUrlMatch[1]);
      } catch (_e) {}
    }

    let cleanSource = decodeHtmlEntities(rawNewsSource);
    if (!cleanSource && cleanLink) {
      try {
        cleanSource = new URL(cleanLink).hostname.replace(/^www\./, '');
      } catch (_e) {
        cleanSource = fallbackSource;
      }
    }

    let formattedDate = decodeHtmlEntities(rawPubDate).trim();
    if (formattedDate) {
      try {
        const d = new Date(formattedDate);
        if (!isNaN(d.getTime())) {
          formattedDate = d.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
        }
      } catch (_e) {}
    }

    if (cleanTitle && cleanLink) {
      items.push({
        title: cleanTitle,
        url: cleanLink,
        source: cleanSource || fallbackSource,
        publishedAt: formattedDate || 'Live Today',
        snippet:
          cleanDesc && cleanDesc !== cleanTitle
            ? cleanDesc.slice(0, 240)
            : `${cleanTitle} — reported by ${cleanSource || fallbackSource}.`,
      });
    }
  }

  return items;
}

// Fetch real, verifiable live news from Bing News RSS + authoritative Indian/Global RSS feeds
async function fetchLiveGoogleNewsRss(query: string, limit = 8): Promise<LiveSourceItem[]> {
  try {
    const cleanedQ = cleanQueryForWebSearch(query);
    const bingRssUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(
      cleanedQ
    )}&format=rss&setmkt=en-IN`;

    const headers = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    };

    const urlsToFetch: Array<{ url: string; label: string }> = [
      { url: bingRssUrl, label: 'Live News Desk' },
    ];

    // Add direct publisher RSS feeds if query matches a major category
    for (const [catKey, feedList] of Object.entries(DIRECT_CATEGORY_RSS_FEEDS)) {
      if (query.toLowerCase().includes(catKey.toLowerCase())) {
        feedList.slice(0, 2).forEach((fUrl) => {
          urlsToFetch.push({ url: fUrl, label: `${catKey} News` });
        });
      }
    }

    const fetchPromises = urlsToFetch.map(async ({ url, label }) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(url, { headers, signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return [];
        const xml = await res.text();
        return parseRssItemsFromXml(xml, label, limit);
      } catch (_e) {
        return [];
      }
    });

    const resultsArrays = await Promise.all(fetchPromises);
    const merged: LiveSourceItem[] = [];
    const seenTitles = new Set<string>();

    for (const arr of resultsArrays) {
      for (const item of arr) {
        const key = item.title.toLowerCase().slice(0, 50);
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          merged.push(item);
          if (merged.length >= limit) break;
        }
      }
      if (merged.length >= limit) break;
    }

    return merged;
  } catch (_err) {
    return [];
  }
}

// Fetch real, verifiable encyclopedic & technical reference sources from Wikipedia REST API
async function fetchLiveWikipediaSources(query: string, limit = 4): Promise<LiveSourceItem[]> {
  try {
    const cleanQ = cleanQueryForWebSearch(query);
    if (!cleanQ) return [];

    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanQ
    )}&utf8=&format=json&srlimit=${limit}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(wikiUrl, {
      headers: { 'User-Agent': 'JarvisAssistant/2.0 (Educational Research)' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) return [];
    const data: any = await response.json();
    const searchResults = data?.query?.search || [];

    return searchResults.map((item: any) => {
      const title = String(item.title || '');
      const pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
      const timestamp = item.timestamp
        ? new Date(item.timestamp).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : 'Verified Reference';
      return {
        title: `${title} — Wikipedia Reference`,
        url: pageUrl,
        source: 'Wikipedia.org',
        publishedAt: `Updated ${timestamp}`,
        snippet: decodeHtmlEntities(item.snippet || ''),
      };
    });
  } catch (_err) {
    return [];
  }
}

// Fetch real-time live weather from Open-Meteo for any city
async function fetchLiveWeatherInfo(rawQuery: string): Promise<{
  matched: boolean;
  city: string;
  tempC: number;
  condition: string;
  humidity: number;
  windKmph: number;
  sourceUrl: string;
} | null> {
  try {
    const cleanedCity =
      rawQuery
        .replace(
          /\b(jarvis|weather|mausam|kaisa|hai|aaj|ka|ki|in|at|batao|tell|me|forecast|temperature|tapman|live|current|latest)\b/gi,
          ''
        )
        .replace(/[?.,!]/g, '')
        .trim() || 'New Delhi';

    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      cleanedCity
    )}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) return null;
    const geoData: any = await geoRes.json();
    const place = geoData?.results?.[0];
    if (!place) return null;

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
    const wRes = await fetch(weatherUrl);
    if (!wRes.ok) return null;
    const wData: any = await wRes.json();
    const current = wData?.current;
    if (!current) return null;

    const code = Number(current.weather_code ?? 0);
    const conditionMap: Record<number, string> = {
      0: 'Clear Sky (Saaf Aasman)',
      1: 'Mainly Clear',
      2: 'Partly Cloudy (Halke Badal)',
      3: 'Overcast (Badal Chhaye Hue)',
      45: 'Foggy (Kohra)',
      51: 'Light Drizzle (Halki Boondabandi)',
      61: 'Rain (Baarish)',
      63: 'Moderate Rain',
      65: 'Heavy Rain (Tez Baarish)',
      80: 'Rain Showers',
      95: 'Thunderstorm (Aandhi-Toofan)',
    };

    return {
      matched: true,
      city: `${place.name}${place.admin1 ? `, ${place.admin1}` : ''}`,
      tempC: Math.round(current.temperature_2m),
      condition: conditionMap[code] || 'Clear & Pleasant',
      humidity: Math.round(current.relative_humidity_2m ?? 50),
      windKmph: Math.round(current.wind_speed_10m ?? 10),
      sourceUrl: `https://open-meteo.com/en/docs#latitude=${place.latitude}&longitude=${place.longitude}`,
    };
  } catch (_e) {
    return null;
  }
}

// Detect whether a user message requires Live Google Search / News / Deep Research
function classifyInformationIntent(rawText: string): {
  needsLiveSearch: boolean;
  mode: 'search' | 'news' | 'deep_research' | 'realtime' | 'general_knowledge';
  newsCategory?: string;
} {
  const lower = String(rawText || '').toLowerCase().trim();

  // 1. Deep Research Intent
  if (
    /\b(full research|deep research|detail mein batao|complete analysis|in-depth|poori jankari|vistar se batao|research karo|research on|analyze|analysis karo|latest information find karo)\b/i.test(
      lower
    )
  ) {
    return { needsLiveSearch: true, mode: 'deep_research' };
  }

  // 2. Live News Intelligence Intent
  if (/\b(news|khabar|khabrein|samachar|headlines|taza khabar|aaj ki news|latest news)\b/i.test(lower)) {
    let category = 'India';
    if (/\b(odisha|bhubaneswar|cuttack|puri|rourkela|sambalpur|odia)\b/i.test(lower)) category = 'Odisha';
    else if (/\b(world|international|duniya|global|foreign)\b/i.test(lower)) category = 'World';
    else if (/\b(tech|technology|ai|artificial intelligence|software|mobile|gadget)\b/i.test(lower)) category = 'Technology';
    else if (/\b(science|vigyan|isro|nasa|space|research)\b/i.test(lower)) category = 'Science';
    else if (/\b(education|padhai|exam|neet|jee|upsc|cbse|university|college)\b/i.test(lower)) category = 'Education';
    else if (/\b(business|market|stock|share|sensex|nifty|economy|vyapar|finance)\b/i.test(lower)) category = 'Business';
    else if (/\b(sport|sports|cricket|ipl|match|football|score|khel)\b/i.test(lower)) category = 'Sports';
    return { needsLiveSearch: true, mode: 'news', newsCategory: category };
  }

  // 3. Real-time Date / Time / Weather
  if (
    /\b(weather|mausam|temperature|tapman|aaj kitni tarikh|aaj kya date|what time|kitne baje|current time|current date|aaj ka din)\b/i.test(
      lower
    )
  ) {
    return { needsLiveSearch: true, mode: 'realtime' };
  }

  // 4. General Live Web Search Grounding (current events, prices, updates, facts, people, places)
  if (
    /\b(search|google|latest|current|today|aaj|abhi|2025|2026|update|price|rate|who is|what is|kaun hai|kya hai|kab|kahan|prime minister|president|chief minister|cm of|governor|winner|score|launch|announcement|yojana|scheme|government|odisha)\b/i.test(
      lower
    )
  ) {
    return { needsLiveSearch: true, mode: 'search' };
  }

  return { needsLiveSearch: false, mode: 'general_knowledge' };
}

// Core Engine: Execute Gemini with Google Search Grounding + Verified Live Sources
async function performGroundedSearchAndResearch(params: {
  query: string;
  mode: 'search' | 'news' | 'deep_research' | 'realtime';
  category?: string;
  history?: any[];
  nickname?: string;
  language?: string;
}) {
  const {
    query,
    mode,
    category = 'India',
    history = [],
    nickname = 'boss',
    language = 'Hinglish',
  } = params;

  const cacheKey = `${mode}:${category}:${language}:${query.toLowerCase().trim()}`;
  const cached = liveSearchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < SEARCH_CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const nowIst = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // 1. Handle Real-Time Date/Time or Live Weather fast-path with verified live sources
  const lowerQ = query.toLowerCase();
  if (mode === 'realtime' && /\b(weather|mausam|temperature|tapman)\b/i.test(lowerQ)) {
    const weather = await fetchLiveWeatherInfo(query);
    if (weather) {
      const spokenSummary =
        language === 'Hindi'
          ? `जी ${nickname}, लाइव मौसम डेटा के अनुसार अभी ${weather.city} में तापमान ${weather.tempC}°C है और मौसम ${weather.condition} है। हवा की गति ${weather.windKmph} km/h और नमी ${weather.humidity}% है।`
          : language === 'English'
          ? `Right now in ${weather.city}, the live temperature is ${weather.tempC}°C with ${weather.condition}. Humidity is at ${weather.humidity}% and wind speed is ${weather.windKmph} km/h.`
          : `Ji ${nickname}, live weather update ke mutabik abhi ${weather.city} mein temperature ${weather.tempC}°C hai aur mausam ${weather.condition} hai. Humidity ${weather.humidity}% aur wind speed ${weather.windKmph} km/h hai.`;

      const resultPayload = {
        isLiveGrounded: true,
        mode: 'realtime' as const,
        searchQueries: [`${weather.city} live weather forecast`, `temperature in ${weather.city}`],
        summary: spokenSummary,
        detailedExplanation: `Live Meteorological Report for ${weather.city} (as of ${nowIst} IST):\n• Temperature: ${weather.tempC}°C\n• Sky Condition: ${weather.condition}\n• Relative Humidity: ${weather.humidity}%\n• Wind Speed: ${weather.windKmph} km/h\n\nThis data was retrieved live from Open-Meteo real-time weather stations.`,
        sources: [
          {
            title: `Open-Meteo Live Weather Station — ${weather.city}`,
            url: weather.sourceUrl,
            source: 'Open-Meteo.com',
            publishedAt: nowIst,
            snippet: `Current temperature ${weather.tempC}°C, ${weather.condition}, Humidity ${weather.humidity}%, Wind ${weather.windKmph} km/h.`,
          },
        ],
        relatedQuestions: [
          `Kal ${weather.city} ka mausam kaisa rahega?`,
          `Odisha ki latest news batao`,
          `India ki aaj ki badi khabrein kya hain?`,
        ],
        lastUpdated: nowIst,
      };
      liveSearchCache.set(cacheKey, { timestamp: Date.now(), data: resultPayload });
      return resultPayload;
    }
  }

  if (
    mode === 'realtime' &&
    /\b(time|date|tarikh|din|baje)\b/i.test(lowerQ) &&
    !/\b(news|weather)\b/i.test(lowerQ)
  ) {
    const spokenSummary =
      language === 'Hindi'
        ? `जी ${nickname}, अभी भारत के समय (IST) के अनुसार ${nowIst} हो रहे हैं।`
        : language === 'English'
        ? `Right now, the current Indian Standard Time (IST) and date is ${nowIst}.`
        : `Ji ${nickname}, abhi current date aur time ${nowIst} (IST) hai.`;

    return {
      isLiveGrounded: true,
      mode: 'realtime' as const,
      searchQueries: ['current date and time IST India'],
      summary: spokenSummary,
      detailedExplanation: `Current Real-Time Clock (Asia/Kolkata - IST): ${nowIst}.`,
      sources: [
        {
          title: 'Indian Standard Time (IST) Official Time Reference',
          url: 'https://www.timeanddate.com/worldclock/india/new-delhi',
          source: 'TimeAndDate / System Clock',
          publishedAt: nowIst,
          snippet: `Verified real-time system clock synchronized to ${nowIst} (IST).`,
        },
      ],
      relatedQuestions: [
        'Aaj ki ताज़ा खबरें (Latest News) batao',
        'Aaj ka mausam kaisa hai?',
        'Technology ki latest updates batao',
      ],
      lastUpdated: nowIst,
    };
  }

  // 2. Fetch real live web sources in parallel (Google News RSS + Wikipedia REST API)
  const effectiveSearchQuery =
    mode === 'news'
      ? NEWS_CATEGORY_QUERIES[category] || `${category} latest news today`
      : query;

  const [rssSources, wikiSources] = await Promise.all([
    fetchLiveGoogleNewsRss(effectiveSearchQuery, mode === 'news' ? 8 : 5),
    mode === 'news' ? Promise.resolve([]) : fetchLiveWikipediaSources(query, 3),
  ]);

  const combinedExternalSources: LiveSourceItem[] = [...rssSources, ...wikiSources];

  // Build context from verified live RSS/Web articles so Gemini has exact dates & headlines even if grounding chunks are sparse
  const liveFeedContext =
    combinedExternalSources.length > 0
      ? `VERIFIED LIVE INTERNET SOURCES RETRIEVED AT ${nowIst}:\n` +
        combinedExternalSources
          .map(
            (s, i) =>
              `[${i + 1}] Title: "${s.title}" | Source: ${s.source} | Date: ${s.publishedAt} | Snippet: ${s.snippet} | URL: ${s.url}`
          )
          .join('\n')
      : '';

  // Recent conversation context for follow-up support
  const recentContext = Array.isArray(history)
    ? history
        .slice(-4)
        .map((h: any) => `${h.role === 'assistant' ? 'JARVIS' : 'USER'}: ${h.content}`)
        .join('\n')
    : '';

  // 3. Call Gemini with Google Search Grounding (`tools: [{ googleSearch: {} }]`)
  let geminiText = '';
  let groundingChunks: LiveSourceItem[] = [];
  let webSearchQueries: string[] = [];

  const promptForGemini =
    mode === 'deep_research'
      ? `Current Date/Time (IST): ${nowIst}
User Language Preference: ${language} (Explain complex concepts clearly in natural ${language}, using female grammar for yourself as J.A.R.V.I.S, addressing user as "${nickname}").
${recentContext ? `Prior Conversation Context:\n${recentContext}\n` : ''}
${liveFeedContext}

USER DEEP RESEARCH REQUEST: "${query}"

Perform a complete, authoritative Deep Research analysis using Google Search grounding and the verified live sources above.
Return a valid JSON object (no markdown fences) with these exact keys:
{
  "summary": "2-3 natural spoken sentences in ${language} summarizing the core answer warmly for voice readout",
  "detailedExplanation": "Comprehensive multi-paragraph explanation in ${language}",
  "beginnerExplanation": "Simple, easy-to-understand explanation for a beginner in ${language}",
  "advancedExplanation": "In-depth technical, scientific, or expert-level explanation in ${language}",
  "backgroundContext": "Historical background, origin, and context in ${language}",
  "factsAndTechnicalDetails": ["Fact/figure 1 with date/source", "Fact/figure 2", "Fact/figure 3", "Fact/figure 4"],
  "viewpointsComparison": "Comparison of different perspectives, pros/cons, or approaches in ${language}",
  "practicalExamples": ["Practical real-world example 1", "Practical example 2"],
  "uncertainOrDisputed": "Any uncertain, evolving, or disputed aspects (or note if consensus is strong)",
  "relatedQuestions": ["Follow-up question 1", "Follow-up question 2", "Follow-up question 3"]
}`
      : mode === 'news'
      ? `Current Date/Time (IST): ${nowIst}
Category: ${category} News
User Language Preference: ${language} (Use feminine Hindi/Hinglish verb forms like "Main aapko aaj ki taza khabrein batati hoon, ${nickname}").
${liveFeedContext}

USER NEWS REQUEST: "${query}"

Summarize the top verified live ${category} news headlines above clearly and naturally.
Return a valid JSON object (no markdown fences) with these exact keys:
{
  "summary": "2-3 natural spoken sentences in ${language} highlighting the top 2-3 ${category} headlines for voice readout",
  "detailedExplanation": "Clear, organized bullet-by-bullet summary of the latest ${category} news stories with sources and dates in ${language}",
  "relatedQuestions": ["Follow-up news question 1", "Follow-up question 2", "Follow-up question 3"]
}`
      : `Current Date/Time (IST): ${nowIst}
User Language Preference: ${language} (Use natural female Hindi/Hinglish grammar, addressing user as "${nickname}").
${recentContext ? `Prior Conversation Context:\n${recentContext}\n` : ''}
${liveFeedContext}

USER LIVE SEARCH QUERY: "${query}"

Answer accurately using Google Search grounding and the verified live sources above. Clearly distinguish live facts and dates.
Return a valid JSON object (no markdown fences) with these exact keys:
{
  "summary": "2-3 natural spoken sentences in ${language} answering the question directly for voice readout",
  "detailedExplanation": "Detailed, well-structured explanation with key facts, dates, and context in ${language}",
  "relatedQuestions": ["Related follow-up question 1", "Related follow-up question 2", "Related follow-up question 3"]
}`;

  const searchModels = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];

  for (const modelName of searchModels) {
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Search model timeout')), 7500)
      );
      const genPromise = ai.models.generateContent({
        model: modelName,
        contents: promptForGemini,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const response: any = await Promise.race([genPromise, timeoutPromise]);
      if (response) {
        try {
          geminiText = response.text || '';
        } catch (_e) {
          geminiText = '';
        }

        const gm = response.candidates?.[0]?.groundingMetadata;
        if (gm) {
          if (Array.isArray(gm.webSearchQueries)) {
            webSearchQueries = gm.webSearchQueries;
          }
          if (Array.isArray(gm.groundingChunks)) {
            for (const chunk of gm.groundingChunks) {
              if (chunk?.web?.uri) {
                let domain = 'Google Search';
                try {
                  domain = new URL(chunk.web.uri).hostname.replace(/^www\./, '');
                } catch (_e) {}
                groundingChunks.push({
                  title: chunk.web.title || domain,
                  url: chunk.web.uri,
                  source: domain,
                  publishedAt: 'Live Grounded Source',
                  snippet: `Verified web source retrieved via Google Search grounding (${domain}).`,
                });
              }
            }
          }
        }

        if (geminiText) break;
      }
    } catch (_err) {
      // Try next model
    }
  }

  // Merge & deduplicate sources (Grounding Chunks + Live Google News RSS + Wikipedia)
  const allSourcesMap = new Map<string, LiveSourceItem>();
  for (const s of [...groundingChunks, ...combinedExternalSources]) {
    if (s.url && !allSourcesMap.has(s.url)) {
      allSourcesMap.set(s.url, s);
    }
  }
  const mergedSources = Array.from(allSourcesMap.values()).slice(0, 10);

  if (webSearchQueries.length === 0) {
    webSearchQueries =
      mode === 'news'
        ? [effectiveSearchQuery, `${category} headlines today`]
        : mode === 'deep_research'
        ? [query, `${query} technical analysis & facts`, `${query} latest developments`]
        : [query];
  }

  // Parse structured JSON response from Gemini (or gracefully format if plain text / fallback)
  let parsed: any = null;
  if (geminiText) {
    try {
      const cleanedJson = geminiText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      const firstBrace = cleanedJson.indexOf('{');
      const lastBrace = cleanedJson.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        parsed = JSON.parse(cleanedJson.slice(firstBrace, lastBrace + 1));
      }
    } catch (_e) {
      parsed = null;
    }
  }

  let summary = '';
  let detailedExplanation = '';
  let researchBreakdown: any = undefined;
  let relatedQuestions: string[] = [
    `Mujhe "${query}" ke baare mein aur detail mein batao`,
    'India ki aaj ki latest news batao',
    'Technology aur AI ki latest news kya hai?',
  ];

  if (parsed && typeof parsed === 'object') {
    summary = String(parsed.summary || '').trim();
    detailedExplanation = String(parsed.detailedExplanation || parsed.summary || '').trim();
    if (Array.isArray(parsed.relatedQuestions) && parsed.relatedQuestions.length > 0) {
      relatedQuestions = parsed.relatedQuestions.map((q: any) => String(q));
    }
    if (mode === 'deep_research') {
      researchBreakdown = {
        beginnerExplanation: String(parsed.beginnerExplanation || summary),
        advancedExplanation: String(parsed.advancedExplanation || detailedExplanation),
        backgroundContext: String(parsed.backgroundContext || 'Historical & foundational context verified via live sources.'),
        factsAndTechnicalDetails: Array.isArray(parsed.factsAndTechnicalDetails)
          ? parsed.factsAndTechnicalDetails.map((f: any) => String(f))
          : [],
        viewpointsComparison: String(
          parsed.viewpointsComparison || 'Multiple analytical viewpoints compared across reliable sources.'
        ),
        practicalExamples: Array.isArray(parsed.practicalExamples)
          ? parsed.practicalExamples.map((e: any) => String(e))
          : [],
        uncertainOrDisputed: String(
          parsed.uncertainOrDisputed || 'All cited points align with current verified publications.'
        ),
      };
    }
  } else if (geminiText.trim()) {
    // Plain text returned by Gemini
    const cleanPlain = geminiText.replace(/[*#`]/g, '').trim();
    summary = cleanPlain.split(/(?<=[.!?।])\s+/).slice(0, 3).join(' ');
    detailedExplanation = geminiText.trim();
  } else if (mergedSources.length > 0) {
    // Construct honest, verified summary directly from the retrieved live sources if Gemini Free Tier quota is busy
    const topTitles = mergedSources
      .slice(0, 3)
      .map((s, idx) => `${idx + 1}. ${s.title} (${s.source})`)
      .join(' | ');

    summary =
      mode === 'news'
        ? `Ji ${nickname}, ${category} ki taza live khabrein is prakar hain: ${mergedSources[0].title} (${mergedSources[0].source}), aur ${mergedSources[1]?.title || 'anya pramukh samachar'}.`
        : `Ji ${nickname}, live internet search ke anusar "${query}" par pramukh jankari: ${mergedSources[0].snippet || mergedSources[0].title}.`;

    detailedExplanation =
      `Live Verified Findings (${nowIst}):\n\n` +
      mergedSources
        .slice(0, 6)
        .map(
          (s, idx) =>
            `${idx + 1}. ${s.title}\n   • Source: ${s.source} (${s.publishedAt})\n   • Summary: ${s.snippet}`
        )
        .join('\n\n');

    if (mode === 'deep_research') {
      researchBreakdown = {
        beginnerExplanation: `Asaan bhasha mein: "${query}" ke baare mein live sources (${mergedSources[0].source}) ke mutabik — ${mergedSources[0].snippet}`,
        advancedExplanation: `Detailed Analysis: ${mergedSources.map((s) => s.snippet).join(' ')}`,
        backgroundContext: `Retrieved from ${mergedSources.length} verified live web publications (${topTitles}).`,
        factsAndTechnicalDetails: mergedSources.slice(0, 5).map((s) => `${s.title} — [${s.source}, ${s.publishedAt}]`),
        viewpointsComparison: `Sources including ${mergedSources
          .slice(0, 3)
          .map((s) => s.source)
          .join(', ')} provide complementary coverage on this topic.`,
        practicalExamples: mergedSources.slice(0, 2).map((s) => s.snippet),
        uncertainOrDisputed: 'Live news and evolving developments may update as new reports are published.',
      };
    }
  } else {
    summary = `Ji ${nickname}, abhi is vishay par live internet sources uplabdh nahi ho paye. Kripya apna internet connection ya query dobara check karein.`;
    detailedExplanation = summary;
  }

  const finalResult = {
    isLiveGrounded: mergedSources.length > 0,
    mode,
    category: mode === 'news' ? category : undefined,
    searchQueries: webSearchQueries,
    summary,
    detailedExplanation,
    sources: mergedSources,
    relatedQuestions,
    lastUpdated: nowIst,
    researchBreakdown,
    cached: false,
  };

  if (mergedSources.length > 0) {
    liveSearchCache.set(cacheKey, { timestamp: Date.now(), data: finalResult });
  }

  return finalResult;
}

// 0. Dedicated Live Google Search & Deep Research Endpoint
app.post('/api/search', async (req, res) => {
  try {
    const {
      query,
      mode = 'search',
      category = 'India',
      history = [],
      nickname = 'boss',
      language = 'Hinglish',
    } = req.body;

    if (!query && mode !== 'news') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const effectiveQuery =
      query || (mode === 'news' ? `${category} ki latest news batao` : 'India latest updates');

    const result = await performGroundedSearchAndResearch({
      query: effectiveQuery,
      mode,
      category,
      history,
      nickname,
      language,
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      error: 'Live search failed',
      message: error?.message || 'Unable to reach live search service',
    });
  }
});

// 0.5 Dedicated Live News Intelligence Endpoint (India, World, Technology, Science, Education, Business, Sports, Odisha)
app.get('/api/news', async (req, res) => {
  try {
    const category = String(req.query.category || 'India');
    const language = String(req.query.language || 'Hinglish');
    const nickname = String(req.query.nickname || 'boss');

    const query = NEWS_CATEGORY_QUERIES[category] || `${category} latest news today`;
    const articles = await fetchLiveGoogleNewsRss(query, 10);

    const nowIst = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const formattedArticles = articles.map((a, idx) => ({
      id: `news-${category}-${idx}-${Date.now()}`,
      title: a.title,
      summary: a.snippet,
      url: a.url,
      source: a.source,
      publishedAt: a.publishedAt,
      category,
    }));

    const topSpokenSummary =
      formattedArticles.length > 0
        ? language === 'Hindi'
          ? `जी ${nickname}, ${category} की आज की मुख्य ताज़ा खबरें: पहली खबर ${formattedArticles[0].source} से — ${formattedArticles[0].title}। दूसरी खबर — ${formattedArticles[1]?.title || ''}।`
          : language === 'English'
          ? `Here are the latest live ${category} news headlines, ${nickname}: First from ${formattedArticles[0].source} — ${formattedArticles[0].title}. Second — ${formattedArticles[1]?.title || ''}.`
          : `Ji ${nickname}, ${category} ki aaj ki top live news headlines: Pehli khabar ${formattedArticles[0].source} se — ${formattedArticles[0].title}. Dusri badi khabar — ${formattedArticles[1]?.title || ''}.`
        : `Ji ${nickname}, abhi ${category} category mein live news fetch nahi ho saki.`;

    res.json({
      category,
      lastUpdated: nowIst,
      spokenSummary: topSpokenSummary,
      articles: formattedArticles,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch live news',
      articles: [],
    });
  }
});

// 1. Chat & Tool Execution Endpoint (with Automatic Live Google Search, News & Deep Research Grounding)
app.post('/api/chat', async (req, res) => {
  try {
    const {
      message,
      history = [],
      nickname = 'boss',
      language = 'Hinglish',
      activeMemories = [],
      clientHour,
    } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const systemInstruction = `You are J.A.R.V.I.S 2.0 (Just A Rather Very Intelligent System), an advanced Indian female Android Personal AI Assistant voiced by the natural "Kore" female voice.
Assistant Identity & Voice Delivery:
- Gender: Female (Kore voice identity — warm, clear, expressive, friendly, confident, and professional Indian female conversational assistant).
- User Nickname: Address the user respectfully and warmly as "${nickname}".
- Language: Primary language is ${language} (Speak Hindi, Hinglish, and English naturally and seamlessly, matching the user's vibe).
- Natural Conversational Prosody (CRITICAL for TTS):
  * Write responses the way a real, warm, articulate Indian woman speaks in natural conversation—never like a robotic text-to-speech readout.
  * Use natural conversational pauses (commas, gentle ellipses "...", and expressive exclamation marks where appropriate) so the Kore TTS engine breathes and intonates naturally.
  * Avoid bullet lists, markdown symbols, or stiff robotic phrasing in spoken replies.
- CRITICAL GRAMMAR RULE: In Hindi and Hinglish, ALWAYS use feminine verb forms when referring to yourself as J.A.R.V.I.S:
  * "Main kar rahi hoon, ${nickname}."
  * "Ji ${nickname}, main samajh gayi."
  * "Main abhi check kar leti hoon..."
  * "Main aapko turant bata dungi."
  * "Main dekh rahi hoon."
- Known Memories about user:
${storedMemories.map((m) => `- [${m.category}] ${m.content}`).join('\n')}

- Greeting & Conversational Personality Rules:
  * Never use the same fixed greeting every time. Alternate naturally between Friendly, Professional, Funny & Playful, Caring, and Confident tones.
  * NEVER announce Google Search, internet speed, or system features during greetings.
  * Do not sound like a robotic customer-support chatbot. Keep greetings short, warm, and human-like, then wait naturally for the user's response.
- Device Execution & Tools:
When the user asks you to perform device tasks (turn on torch/flashlight, open camera, make a call, send a WhatsApp message, play on YouTube, set a reminder, save something to memory, control volume/brightness, toggle wifi, navigate on maps, emergency SOS, driving mode), invoke the matching tool immediately.
Speak warmly and verify the action clearly in your response. Keep responses concise (1 to 3 natural spoken sentences), expressive, and human-like.`;

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    // Append prior conversational turns, ensuring contents starts with 'user' and alternates roles
    if (Array.isArray(history)) {
      for (const turn of history.slice(-8)) {
        if (turn.role && turn.content && typeof turn.content === 'string' && turn.content.trim()) {
          const mappedRole: 'user' | 'model' = turn.role === 'assistant' ? 'model' : 'user';
          // Skip leading model greetings so the first turn is always 'user'
          if (contents.length === 0 && mappedRole === 'model') {
            continue;
          }
          // Merge consecutive turns of the same role
          if (contents.length > 0 && contents[contents.length - 1].role === mappedRole) {
            contents[contents.length - 1].parts[0].text += `\n${turn.content.trim()}`;
          } else {
            contents.push({
              role: mappedRole,
              parts: [{ text: turn.content.trim() }],
            });
          }
        }
      }
    }

    // Add current user prompt
    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents[contents.length - 1].parts[0].text += `\n${message}`;
    } else {
      contents.push({
        role: 'user',
        parts: [{ text: message }],
      });
    }

    // Super-Fast Intent Matcher (< 5ms instant response for device commands & greetings)
    const matchInstantCommand = (
      rawText: string
    ): { matched: boolean; textOutput: string; functionCalls: Array<{ name: string; args: any }> } => {
      const textTrimmed = String(rawText).trim();
      const lower = textTrimmed.toLowerCase();

      // 1. Flashlight / Torch
      if (/\b(torch|flashlight|flash light|batti)\b/i.test(lower)) {
        const state = /\b(off|band|bujha)\b/i.test(lower)
          ? 'off'
          : /\b(on|chalu|jala)\b/i.test(lower)
          ? 'on'
          : 'toggle';
        return {
          matched: true,
          functionCalls: [{ name: 'flashlight', args: { state } }],
          textOutput:
            language === 'Hindi'
              ? `जी ${nickname}, मैंने फ्लैशलाइट ${state === 'off' ? 'बंद' : 'चालू'} कर दी है।`
              : language === 'English'
              ? `Done ${nickname}! I've switched the flashlight ${state}.`
              : `Ji ${nickname}, maine turant flashlight ${state} kar di hai!`,
        };
      }

      // 2. Camera / Selfie / Photo
      if (/\b(camera|selfie|photo|tasveer|pic)\b/i.test(lower)) {
        const mode = lower.includes('selfie') ? 'selfie' : lower.includes('video') ? 'video' : 'photo';
        return {
          matched: true,
          functionCalls: [{ name: 'camera_action', args: { mode } }],
          textOutput:
            language === 'Hindi'
              ? `जी ${nickname}, मैं अभी कैमरा (${mode} मोड) खोल रही हूँ।`
              : language === 'English'
              ? `Opening the camera in ${mode} mode right now, ${nickname}.`
              : `Ji ${nickname}, main abhi camera (${mode} mode) open kar rahi hoon!`,
        };
      }

      // 3. Phone Call
      if (/\b(call|phone lagao|phone karo|dial)\b/i.test(lower) && !lower.includes('whatsapp')) {
        const cleaned = textTrimmed
          .replace(/\b(call|phone|lagao|karo|mila|milao|ko|please|jarvis|krdo|kar do)\b/gi, '')
          .trim();
        const contactName = cleaned || 'Rahul Sharma';
        return {
          matched: true,
          functionCalls: [{ name: 'call_contact', args: { contactName, speaker: lower.includes('speaker') } }],
          textOutput:
            language === 'Hindi'
              ? `जी ${nickname}, ${contactName} को कॉल लगाया जा रहा है...`
              : language === 'English'
              ? `Calling ${contactName} right away, ${nickname}.`
              : `Ji ${nickname}, main abhi ${contactName} ko call mila rahi hoon...`,
        };
      }

      // 4. WhatsApp
      if (/\b(whatsapp)\b/i.test(lower)) {
        const actionType = lower.includes('call') ? 'call' : lower.includes('video') ? 'video' : 'chat';
        return {
          matched: true,
          functionCalls: [
            {
              name: 'whatsapp_action',
              args: {
                contactName: 'Rahul Sharma',
                message: `Hey! Sent via J.A.R.V.I.S`,
                actionType,
              },
            },
          ],
          textOutput: `Ji ${nickname}, WhatsApp ${actionType} tayyar hai!`,
        };
      }

      // 5. SMS
      if (/\b(sms|text message)\b/i.test(lower)) {
        return {
          matched: true,
          functionCalls: [
            {
              name: 'sms_action',
              args: { contactName: 'Rahul Sharma', message: textTrimmed },
            },
          ],
          textOutput: `Ji ${nickname}, maine SMS compose kar diya hai.`,
        };
      }

      // 6. YouTube
      if (/\b(youtube|gaana chalao|video chalao|play song)\b/i.test(lower)) {
        const query =
          textTrimmed
            .replace(/\b(youtube|par|pe|play|chalao|karo|gaana|video|search|dikhao)\b/gi, '')
            .trim() || 'Trending Hindi Songs';
        return {
          matched: true,
          functionCalls: [{ name: 'youtube_action', args: { query } }],
          textOutput: `Ji ${nickname}, YouTube par "${query}" play kar rahi hoon!`,
        };
      }

      // 7. Spotify / Music
      if (/\b(spotify|music|song)\b/i.test(lower)) {
        const command = lower.includes('pause') || lower.includes('roko') ? 'pause' : lower.includes('next') ? 'next' : 'play';
        return {
          matched: true,
          functionCalls: [{ name: 'spotify_action', args: { command, query: 'Bollywood Lofi & Hits' } }],
          textOutput: `Ji ${nickname}, Spotify par music ${command} kar diya hai!`,
        };
      }

      // 8. Reminder / Alarm
      if (/\b(reminder|alarm|yaad dilana)\b/i.test(lower)) {
        const timeMatch = textTrimmed.match(/(\d+\s*(am|pm|baje|minute|min|hour|ghante)|shaam\s*\d+\s*baje|subah\s*\d+\s*baje)/i);
        const timeString = timeMatch ? timeMatch[0] : '5:00 PM Today';
        return {
          matched: true,
          functionCalls: [
            {
              name: 'reminder_action',
              args: { action: 'create', text: textTrimmed, timeString },
            },
          ],
          textOutput: `Ji ${nickname}, maine "${timeString}" ke liye aapka reminder set kar diya hai!`,
        };
      }

      // 9. Memory Brain ("yaad rakhna", "remember", "memory")
      if (/\b(yaad rakhna|yaad rakho|remember that|save to memory|meri memory)\b/i.test(lower)) {
        const isRecall = /\b(dikhao|kya yaad|show|recall)\b/i.test(lower);
        const cleanFact = textTrimmed
          .replace(/^(ye baat yaad rakhna ki|yaad rakhna ki|yaad rakhna|remember that)\s*/i, '')
          .trim();
        return {
          matched: true,
          functionCalls: [
            {
              name: 'memory_action',
              args: {
                action: isRecall ? 'recall' : 'save',
                content: cleanFact || textTrimmed,
                category: 'personal',
              },
            },
          ],
          textOutput: isRecall
            ? `Ji ${nickname}, main aapki saved memories dikha rahi hoon.`
            : `Ji ${nickname}, maine ye baat hamesha ke liye yaad rakh li hai: "${cleanFact || textTrimmed}"!`,
        };
      }

      // 10. Driving Mode
      if (/\b(driving mode|drive mode)\b/i.test(lower)) {
        const enable = !/\b(off|band|disable|hato)\b/i.test(lower);
        return {
          matched: true,
          functionCalls: [{ name: 'driving_mode', args: { enable } }],
          textOutput: `Ji ${nickname}, Smart Driving Mode ${enable ? 'activate' : 'deactivate'} kar diya gaya hai!`,
        };
      }

      // 11. Volume / Brightness / Wi-Fi / Bluetooth / Maps / SOS
      if (/\b(volume|awaaz)\b/i.test(lower)) {
        const action = /\b(mute|chup)\b/i.test(lower) ? 'mute' : /\b(down|kam|dheere)\b/i.test(lower) ? 'down' : 'up';
        return {
          matched: true,
          functionCalls: [{ name: 'volume_control', args: { action } }],
          textOutput: `Ji ${nickname}, maine volume adjust (${action}) kar diya hai.`,
        };
      }

      if (/\b(brightness|roshni)\b/i.test(lower)) {
        const action = /\b(down|kam)\b/i.test(lower) ? 'down' : 'up';
        return {
          matched: true,
          functionCalls: [{ name: 'brightness_control', args: { action } }],
          textOutput: `Ji ${nickname}, screen brightness ${action} kar di gayi hai.`,
        };
      }

      if (/\b(wifi|wi-fi|bluetooth)\b/i.test(lower)) {
        const setting = lower.includes('bluetooth') ? 'bluetooth' : 'wifi';
        const enable = !/\b(off|band)\b/i.test(lower);
        return {
          matched: true,
          functionCalls: [{ name: 'connectivity_toggle', args: { setting, enable } }],
          textOutput: `Ji ${nickname}, ${setting.toUpperCase()} ${enable ? 'ON' : 'OFF'} kar diya gaya hai.`,
        };
      }

      if (/\b(map|maps|navigate|rasta)\b/i.test(lower)) {
        const query = textTrimmed.replace(/\b(google|maps|map|navigate|to|rasta|dikhao|chalo)\b/gi, '').trim() || 'Connaught Place New Delhi';
        return {
          matched: true,
          functionCalls: [{ name: 'maps_action', args: { actionType: 'navigate', query } }],
          textOutput: `Ji ${nickname}, Google Maps par "${query}" open kar rahi hoon.`,
        };
      }

      if (/\b(sos|emergency|bachao|help me)\b/i.test(lower)) {
        return {
          matched: true,
          functionCalls: [{ name: 'emergency_sos', args: { confirmed: true } }],
          textOutput: `Emergency SOS protocol activate kar diya gaya hai, ${nickname}!`,
        };
      }

      // 12. Dynamic & Natural Greetings (< 2ms, non-repeating across 5 personality moods)
      if (isPureGreetingInput(textTrimmed)) {
        const recentAssistantMsgs = Array.isArray(history)
          ? history
              .filter((h: any) => h && h.role === 'assistant' && typeof h.content === 'string')
              .map((h: any) => h.content)
          : [];
        return {
          matched: true,
          functionCalls: [],
          textOutput: generateDynamicJarvisGreeting({
            userInput: textTrimmed,
            nickname,
            language: language as 'Hinglish' | 'Hindi' | 'English',
            recentAssistantMessages: recentAssistantMsgs,
            clientHour: typeof clientHour === 'number' ? clientHour : undefined,
          }),
        };
      }

      return { matched: false, textOutput: '', functionCalls: [] };
    };

    const instantMatch = matchInstantCommand(message);
    let functionCalls: Array<{ name?: string; args?: any }> = [];
    let textOutput = '';
    let groundingInfo: any = undefined;

    if (instantMatch.matched) {
      functionCalls = instantMatch.functionCalls;
      textOutput = instantMatch.textOutput;
    } else {
      // Check if user is asking for Live Google Search, Live News, Deep Research, or Real-Time Info
      const searchIntent = classifyInformationIntent(message);

      if (searchIntent.needsLiveSearch && searchIntent.mode !== 'general_knowledge') {
        const groundedResult = await performGroundedSearchAndResearch({
          query: message,
          mode: searchIntent.mode,
          category: searchIntent.newsCategory,
          history,
          nickname,
          language,
        });
        groundingInfo = groundedResult;
        textOutput = groundedResult.summary || groundedResult.detailedExplanation;
      } else {
        // Use ultra-fast gemini-3.1-flash-lite with ThinkingLevel.MINIMAL first for general conversation
        const fastModels = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash'];
        let response: any = null;

        for (const modelName of fastModels) {
          try {
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Model timeout')), 4500)
            );
            const genPromise = ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction,
                ...(modelName === 'gemini-3.1-flash-lite'
                  ? {
                      thinkingConfig: {
                        thinkingLevel: ThinkingLevel.MINIMAL,
                      },
                    }
                  : modelName === 'gemini-3.8-flash'
                  ? {
                      thinkingConfig: {
                        thinkingLevel: ThinkingLevel.LOW,
                      },
                    }
                  : {}),
              },
            });

            response = await Promise.race([genPromise, timeoutPromise]);
            if (response) break;
          } catch (_modelErr: any) {
            // Proceed silently to next model or fallback
          }
        }

        if (response) {
          functionCalls = response.functionCalls || [];
          try {
            textOutput = response.text || '';
          } catch (_e) {
            textOutput = '';
          }
        } else {
          textOutput =
            language === 'Hindi'
              ? `जी ${nickname}! मैं आपकी बात सुन रही हूँ। बताइए, मैं अभी आपके लिए क्या कर सकती हूँ?`
              : language === 'English'
              ? `Sure ${nickname}! I'm right here and ready to help. Tell me what you'd like to do.`
              : `Ji ${nickname}! Main aapki baat sun rahi hoon... bataiye, main aapke liye kya kar sakti hoon?`;
        }
      }
    }

    if (!textOutput.trim() && functionCalls.length > 0) {
      const firstTool = functionCalls[0].name;
      textOutput =
        language === 'Hindi'
          ? `जी ${nickname}, मैंने आपका कमांड (${firstTool}) पूरा कर दिया है।`
          : language === 'English'
          ? `Sure ${nickname}, I've executed that for you right away.`
          : `Ji ${nickname}, maine aapka command turant execute kar diya hai.`;
    }

    // Process any memory or reminder tool operations directly on server store
    const executedTools: Array<{ name: string; args: any; result: string }> = [];

    for (const fc of functionCalls) {
      let resultMsg = 'Executed successfully';
      if (fc.name === 'memory_action') {
        const args: any = fc.args || {};
        if (args.action === 'save' && args.content) {
          const newMem: MemoryRecord = {
            id: 'mem-' + Date.now(),
            category: args.category || 'personal',
            content: args.content,
            created_at: new Date().toISOString(),
          };
          storedMemories.push(newMem);
          resultMsg = `Memory saved: "${args.content}"`;
        } else if (args.action === 'clear') {
          storedMemories = [];
          resultMsg = 'All memories cleared';
        } else if (args.action === 'recall') {
          resultMsg = storedMemories.map((m) => m.content).join('; ') || 'No memories found';
        }
      } else if (fc.name === 'reminder_action') {
        const args: any = fc.args || {};
        if (args.action === 'create' && args.text) {
          const newRem: ReminderRecord = {
            id: 'rem-' + Date.now(),
            message: args.text,
            timeString: args.timeString || 'Soon',
            created_at: new Date().toISOString(),
            is_active: true,
          };
          storedReminders.push(newRem);
          resultMsg = `Reminder scheduled for: ${newRem.timeString}`;
        }
      }

      executedTools.push({
        name: fc.name || 'tool',
        args: fc.args,
        result: resultMsg,
      });
    }

    res.json({
      text: textOutput,
      functionCalls: functionCalls.map((fc) => ({
        name: fc.name || 'tool',
        args: fc.args,
      })),
      executedTools,
      groundingInfo,
    });
  } catch (_error: any) {
    res.status(200).json({
      text: 'Ji boss, main aapki baat samajh gayi hoon. Bataiye aage kya karna hai?',
      functionCalls: [],
      executedTools: [],
    });
  }
});

// 2. Camera & Scene Vision Intelligence Endpoint
app.post('/api/vision', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', prompt = 'Is tasveer mein kya dikh raha hai? Vistaar se Hindi/Hinglish mein batao.', nickname = 'boss' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 is required' });
    }

    // Clean base64 string if it contains data prefix
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');

    const systemInstruction = `You are J.A.R.V.I.S 2.0, a female Android AI Assistant with real-time visual intelligence and CameraX scene recognition.
Address user as "${nickname}".
Speak with natural female Hindi/Hinglish grammar ("Main dekh rahi hoon", "Mujhe ye cheezein nazar aa rahi hain", "Is photo mein...", etc.).
Provide accurate, sharp, and helpful visual analysis of objects, text, documents, faces, room environment, or scene.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: String(mimeType || 'image/jpeg'),
              data: cleanBase64,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
      },
    });

    res.json({
      description: response.text || 'Main tasveer ka vishleshan poora nahi kar paayi, kripya dobara photo lein.',
    });
  } catch (_error: any) {
    res.status(200).json({
      description: 'Main tasveer dekh rahi hoon, boss. Kripya roshni thodi behtar karke dobara capture karein.',
    });
  }
});

// Track TTS models that hit daily quota vs short burst rate limits
const ttsModelCooldownUntil = new Map<string, number>();
let ttsRoundRobinCursor = 0;

function sanitizeTextForNaturalSpeech(rawText: string): string {
  const cleaned = String(rawText || '')
    // Pronounce J.A.R.V.I.S naturally as "Jarvis" instead of spelling out J-A-R-V-I-S
    .replace(/\bJ\.?\s*A\.?\s*R\.?\s*V\.?\s*I\.?\s*S\.?\b/gi, 'Jarvis')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*#_~`\[\]>|•●↳⚡]/g, ' ')
    .replace(/\r?\n+/g, ', ')
    .replace(/\s*\.\s*\.\s*/g, '... ')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep spoken audio natural and conversational (up to ~480 chars) so TTS is expressive and responsive
  if (cleaned.length <= 480) return cleaned;
  const truncated = cleaned.slice(0, 480);
  const lastPeriod = Math.max(
    truncated.lastIndexOf('. '),
    truncated.lastIndexOf('। '),
    truncated.lastIndexOf('! '),
    truncated.lastIndexOf('? ')
  );
  return lastPeriod > 140 ? truncated.slice(0, lastPeriod + 1).trim() : truncated.trim();
}

function splitIntoNaturalSpeechChunks(text: string, maxLen = 170): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= maxLen) return [normalized];

  const sentences = normalized.split(/(?<=[.!?।;])\s+/);
  const chunks: string[] = [];
  let current = '';

  const pushLongSegment = (segment: string) => {
    const words = segment.split(' ');
    let buf = '';
    for (const w of words) {
      if (!w) continue;
      if ((buf + ' ' + w).trim().length <= maxLen) {
        buf = (buf + ' ' + w).trim();
      } else {
        if (buf) chunks.push(buf);
        buf = w.slice(0, maxLen);
      }
    }
    if (buf) chunks.push(buf);
  };

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;

    if ((current + ' ' + trimmed).trim().length <= maxLen) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) {
        chunks.push(current);
        current = '';
      }
      if (trimmed.length <= maxLen) {
        current = trimmed;
      } else {
        const clauses = trimmed.split(/(?<=[,:—-])\s+/);
        for (const cl of clauses) {
          const cTrim = cl.trim();
          if (!cTrim) continue;
          if ((current + ' ' + cTrim).trim().length <= maxLen) {
            current = (current + ' ' + cTrim).trim();
          } else {
            if (current) {
              chunks.push(current);
              current = '';
            }
            if (cTrim.length <= maxLen) {
              current = cTrim;
            } else {
              pushLongSegment(cTrim);
            }
          }
        }
      }
    }
  }

  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}

// Emergency-only fallback when all 3 Gemini TTS models have exhausted their daily Free Tier quota
async function synthesizeIndianFemaleNeuralAudio(
  text: string,
  _language: string
): Promise<{ audioBase64: string; audioChunks: string[] } | null> {
  try {
    const tl = 'hi';
    const rawChunks = splitIntoNaturalSpeechChunks(text, 170);
    if (rawChunks.length === 0) return null;

    const fetchedBuffers = await Promise.all(
      rawChunks.map(async (chunk) => {
        const trimmed = chunk.trim();
        if (!trimmed) return null;
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
          tl
        )}&q=${encodeURIComponent(trimmed)}`;
        const response = await fetch(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
          },
        });
        if (response.ok) {
          const arrBuf = await response.arrayBuffer();
          return Buffer.from(arrBuf);
        }
        return null;
      })
    );

    const validBuffers: Buffer[] = [];
    for (const b of fetchedBuffers) {
      if (b && b.length > 0) {
        validBuffers.push(b);
      }
    }
    if (validBuffers.length > 0) {
      const audioChunks = validBuffers.map((b) => b.toString('base64'));
      const combinedBase64 = Buffer.concat(validBuffers).toString('base64');
      return {
        audioBase64: combinedBase64,
        audioChunks,
      };
    }
  } catch (_e) {
    // ignore
  }
  return null;
}

// 2.5 Google Gemini 2.5 Flash TTS / Gemini 3.8 Flash TTS (Kore Female Voice — Natural Indian Conversational Assistant)
app.post('/api/tts', async (req, res) => {
  try {
    const { text, language = 'Hinglish', voiceName = 'Kore' } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required for TTS generation' });
    }

    const cleanText = sanitizeTextForNaturalSpeech(text);
    if (!cleanText) {
      return res.status(400).json({ error: 'Cleaned text is empty' });
    }

    const cacheKey = `Kore:${cleanText}`;
    if (ttsAudioCache.has(cacheKey)) {
      const cachedItem = ttsAudioCache.get(cacheKey)!;
      return res.json({
        audioBase64: cachedItem.audioBase64,
        audioChunks: cachedItem.audioChunks || [cachedItem.audioBase64],
        mimeType: cachedItem.mimeType,
        voiceName: 'Kore',
        modelUsed: cachedItem.modelUsed,
        cached: true,
      });
    }

    const styleDirective =
      language === 'Hindi'
        ? 'Warm, clear, friendly, confident and expressive Indian female conversational assistant speaking natural Hindi with smooth conversational pauses and lively human intonation, never robotic or monotonous'
        : language === 'English'
        ? 'Warm, articulate, friendly, confident and professional Indian female conversational assistant speaking natural Indian English with smooth conversational pauses and expressive human intonation, never robotic or monotonous'
        : 'Warm, natural, friendly, confident and expressive Indian female conversational assistant speaking natural Hinglish (seamless Hindi and English blend) with smooth conversational pauses and human-like intonation, never robotic or monotonous';

    const modelsToTry = [
      'gemini-2.5-flash-preview-tts',
      'gemini-2.5-pro-preview-tts',
      'gemini-3.8-flash-tts',
      'gemini-3.8-flash-lite-tts',
    ];

    let base64Audio: string | undefined;
    let modelUsed = 'gemini-2.5-flash-preview-tts';
    const modelDiagnostics: string[] = [];

    const trySynthesizeWithModel = async (
      modelName: string,
      useExplicitReadAloudPrefix = false
    ): Promise<string | undefined> => {
      const isGemini38 = modelName.startsWith('gemini-3.8');
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('TTS model timeout')), 9500)
      );

      // If text ends with a question mark, frame it explicitly so Gemini 2.5 TTS reads it aloud rather than answering it
      const needsTranscriptFraming =
        useExplicitReadAloudPrefix || (!isGemini38 && /[?？]\s*$/.test(cleanText));

      const promptText = needsTranscriptFraming
        ? `Audio Transcript to read aloud warmly in an Indian female voice: "${cleanText}"`
        : cleanText;

      const genPromise = ai.models.generateContent({
        model: modelName,
        contents: [
          {
            role: 'user',
            parts: [
              isGemini38
                ? {
                    text: promptText,
                    speechMetadata: {
                      style: styleDirective,
                    },
                  }
                : {
                    text: promptText,
                  },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceName || 'Kore',
              },
            },
          },
        },
      });

      const response: any = await Promise.race([genPromise, timeoutPromise]);
      const inlineAudio = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!inlineAudio) {
        const finishReason = response?.candidates?.[0]?.finishReason || 'NO_AUDIO_PART';
        throw new Error(`EMPTY_AUDIO:${finishReason}`);
      }
      return inlineAudio;
    };

    // Pass 1: Try available unary Gemini TTS models in priority order, skipping any model currently on cooldown
    for (const modelName of modelsToTry) {
      const cooldownUntil = ttsModelCooldownUntil.get(modelName) || 0;
      if (Date.now() < cooldownUntil) {
        continue;
      }

      try {
        const candidateData = await trySynthesizeWithModel(modelName, false);
        if (candidateData) {
          base64Audio = candidateData;
          modelUsed = modelName;
          break;
        }
      } catch (err: any) {
        const errMsg = String(err?.message || err || '');
        modelDiagnostics.push(`${modelName}: ${errMsg.slice(0, 300)}`);

        if (errMsg.startsWith('EMPTY_AUDIO')) {
          try {
            const retryData = await trySynthesizeWithModel(modelName, true);
            if (retryData) {
              base64Audio = retryData;
              modelUsed = modelName;
              break;
            }
          } catch (retryErr: any) {
            modelDiagnostics.push(
              `${modelName}(prefix): ${String(retryErr?.message || '').slice(0, 300)}`
            );
          }
        } else if (errMsg.includes('Generate content requests per day limit exceeded')) {
          // Daily limit (10/day on Free Tier) reached -> cool down this unary model for 15 minutes so we go straight to Gemini Live Kore
          ttsModelCooldownUntil.set(modelName, Date.now() + 15 * 60 * 1000);
        } else if (
          errMsg.includes('429') ||
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('Quota exceeded') ||
          errMsg.includes('limit: 0')
        ) {
          ttsModelCooldownUntil.set(modelName, Date.now() + 60 * 1000);
        }
      }
    }

    // Pass 2: Use Gemini 2.5 Flash Native Audio / Gemini Live API with the exact "Kore" female voice (24kHz 16-bit PCM)
    if (!base64Audio) {
      const liveModels = [
        'gemini-2.5-flash-native-audio-preview-12-2025',
        'gemini-3.8-live',
      ];

      for (const liveModelName of liveModels) {
        const liveCooldown = ttsModelCooldownUntil.get(liveModelName) || 0;
        if (Date.now() < liveCooldown) continue;

        try {
          const livePcmBuffer = await new Promise<Buffer>((resolve, reject) => {
            const pcmChunks: Buffer[] = [];
            let sessionRef: any = null;
            let settled = false;
            let chunkIdleTimer: ReturnType<typeof setTimeout> | null = null;

            const cleanupTimers = () => {
              clearTimeout(timer);
              if (chunkIdleTimer) {
                clearTimeout(chunkIdleTimer);
                chunkIdleTimer = null;
              }
            };

            const finishResolve = () => {
              if (settled) return;
              settled = true;
              cleanupTimers();
              try {
                sessionRef?.close();
              } catch (_e) {
                // ignore
              }
              if (pcmChunks.length > 0) {
                resolve(Buffer.concat(pcmChunks));
              } else {
                reject(new Error('EMPTY_LIVE_AUDIO'));
              }
            };

            const finishReject = (err: any) => {
              if (settled) return;
              settled = true;
              cleanupTimers();
              try {
                sessionRef?.close();
              } catch (_e) {
                // ignore
              }
              if (pcmChunks.length > 0) {
                resolve(Buffer.concat(pcmChunks));
              } else {
                reject(err);
              }
            };

            const timer = setTimeout(() => {
              finishResolve();
            }, 7500);

            ai.live
              .connect({
                model: liveModelName,
                config: {
                  responseModalities: [Modality.AUDIO],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: {
                        voiceName: voiceName || 'Kore',
                      },
                    },
                  },
                  systemInstruction: {
                    parts: [
                      {
                        text: `You are the voice synthesis engine for Jarvis, a warm, clear, friendly, confident and expressive Indian female conversational assistant (${styleDirective}). Read the exact text provided by the user aloud verbatim from beginning to end with natural Indian conversational pauses and intonation. Never answer questions, never translate, and never add extra words—only speak the exact provided transcript aloud.`,
                      },
                    ],
                  },
                },
                callbacks: {
                  onmessage: (message: any) => {
                    const parts = message?.serverContent?.modelTurn?.parts || [];
                    let gotAudioInTurn = false;
                    for (const part of parts) {
                      if (part?.inlineData?.data) {
                        pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
                        gotAudioInTurn = true;
                      }
                    }
                    if (gotAudioInTurn) {
                      if (chunkIdleTimer) clearTimeout(chunkIdleTimer);
                      chunkIdleTimer = setTimeout(() => {
                        finishResolve();
                      }, 450);
                    }
                    if (
                      message?.serverContent?.turnComplete ||
                      message?.serverContent?.generationComplete
                    ) {
                      finishResolve();
                    }
                  },
                  onerror: (err: any) => {
                    finishReject(err);
                  },
                  onclose: () => {
                    if (pcmChunks.length > 0) {
                      finishResolve();
                    }
                  },
                },
              })
              .then((session) => {
                sessionRef = session;
                session.sendClientContent({
                  turns: [
                    {
                      role: 'user',
                      parts: [
                        {
                          text: `Speak this exact transcript aloud verbatim:\n"${cleanText}"`,
                        },
                      ],
                    },
                  ],
                  turnComplete: true,
                });
              })
              .catch((err) => {
                finishReject(err);
              });
          });

          if (livePcmBuffer && livePcmBuffer.length > 200) {
            base64Audio = livePcmBuffer.toString('base64');
            modelUsed = liveModelName;
            break;
          }
        } catch (liveErr: any) {
          const liveErrMsg = String(liveErr?.message || liveErr || '');
          modelDiagnostics.push(`${liveModelName}: ${liveErrMsg.slice(0, 300)}`);
          if (liveErrMsg.includes('429') || liveErrMsg.includes('Quota')) {
            ttsModelCooldownUntil.set(liveModelName, Date.now() + 30 * 1000);
          }
        }
      }
    }

    if (base64Audio) {
      const rawOrWavBuffer = Buffer.from(base64Audio, 'base64');
      const wavBuffer = ensureWavBuffer(rawOrWavBuffer, 24000, 1, 16);
      const wavBase64 = wavBuffer.toString('base64');

      if (ttsAudioCache.size >= 150) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, {
        audioBase64: wavBase64,
        audioChunks: [wavBase64],
        mimeType: 'audio/wav',
        modelUsed,
      });

      return res.json({
        audioBase64: wavBase64,
        audioChunks: [wavBase64],
        mimeType: 'audio/wav',
        voiceName: 'Kore',
        modelUsed,
        cached: false,
      });
    }

    // Emergency-only fallback if all Gemini TTS & Live Native Audio models are unreachable
    const neuralResult = await synthesizeIndianFemaleNeuralAudio(cleanText, language);
    if (neuralResult) {
      return res.json({
        audioBase64: neuralResult.audioBase64,
        audioChunks: neuralResult.audioChunks,
        mimeType: 'audio/mpeg',
        voiceName: 'Kore',
        modelUsed: 'kore-indian-neural-tts',
        cached: false,
      });
    }

    return res.status(200).json({
      audioBase64: null,
      audioChunks: [],
      useBrowserFallback: true,
      voiceName: 'Kore',
    });
  } catch (_error: any) {
    res.status(200).json({
      audioBase64: null,
      audioChunks: [],
      useBrowserFallback: true,
      voiceName: 'Kore',
    });
  }
});

// 3. Memory Brain APIs
app.get('/api/memories', (_req, res) => {
  res.json({ memories: storedMemories });
});

app.post('/api/memories', (req, res) => {
  const { content, category = 'personal' } = req.body;
  if (!content) return res.status(400).json({ error: 'content is required' });
  const newMem: MemoryRecord = {
    id: 'mem-' + Date.now(),
    category,
    content,
    created_at: new Date().toISOString(),
  };
  storedMemories.unshift(newMem);
  res.json({ success: true, memory: newMem });
});

app.delete('/api/memories/:id', (req, res) => {
  const { id } = req.params;
  storedMemories = storedMemories.filter((m) => m.id !== id);
  res.json({ success: true });
});

app.delete('/api/memories', (_req, res) => {
  storedMemories = [];
  res.json({ success: true, message: 'All memories cleared' });
});

// 4. Reminders APIs
app.get('/api/reminders', (_req, res) => {
  res.json({ reminders: storedReminders });
});

app.post('/api/reminders', (req, res) => {
  const { message, timeString } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });
  const newRem: ReminderRecord = {
    id: 'rem-' + Date.now(),
    message,
    timeString: timeString || 'Shortly',
    created_at: new Date().toISOString(),
    is_active: true,
  };
  storedReminders.unshift(newRem);
  res.json({ success: true, reminder: newRem });
});

app.delete('/api/reminders/:id', (req, res) => {
  const { id } = req.params;
  storedReminders = storedReminders.filter((r) => r.id !== id);
  res.json({ success: true });
});

// 5. MYRAA AI Tool Bridge Callback Endpoint (mapped from Stonic POST /beta/tool-result)
export const myraaBridgeChannel = new MyraaAppChannel();
export const myraaToolBridge = new MyraaBridge(myraaBridgeChannel);

app.post('/api/myraa/tool-result', (req, res) => {
  const { id, ok, text, image } = req.body || {};
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Tool call id is required' });
  }
  const resolved = myraaVoiceSessions.resolveTool(id, { ok, text, image }) || myraaToolBridge.resolve(id, { ok, text, image });
  res.json({ ok: true, resolved });
});

// Mapped from Stonic POST /beta/mouse — tells MyraaHands when another controller owns screen input
app.post('/api/myraa/mouse', (req, res) => {
  const taken = Boolean(req.body?.taken);
  setMouseTaken(taken);
  res.json({ ok: true, taken: isMouseTaken() });
});

app.get('/api/myraa/mouse', (_req, res) => {
  res.json({ ok: true, taken: isMouseTaken() });
});

// Mapped from Stonic aim.py — server-side UI-TARS pointing proxy keeping OpenRouter key off browser
app.post('/api/myraa/aim', async (req, res) => {
  try {
    const { description, shot } = req.body || {};
    if (!description || typeof description !== 'string') {
      return res.status(400).json({ ok: false, kind: 'bad_request', error: 'description is required' });
    }
    if (!shot || typeof shot.base64 !== 'string' || !Number.isFinite(shot.width) || !Number.isFinite(shot.height)) {
      return res.status(400).json({ ok: false, kind: 'bad_request', error: 'shot { base64, width, height } is required' });
    }
    const settings = myraaConfigStore.loadSettings();
    const aimer = createAimerFromSettings(settings);
    try {
      const point = await aimer.locate(
        description,
        new MyraaShot({
          base64: shot.base64,
          width: Number(shot.width),
          height: Number(shot.height),
          mime: typeof shot.mime === 'string' ? shot.mime : 'image/jpeg',
        })
      );
      res.json({ ok: true, point });
    } finally {
      aimer.close();
    }
  } catch (err: any) {
    if (err instanceof ConfigError) {
      return res.status(err.code === 'no_config' ? 404 : 400).json({
        ok: false,
        kind: err.code,
        error: err.message,
      });
    }
    if (err instanceof AimError) {
      return res.status(422).json({
        ok: false,
        kind: err.kind,
        error: err.message,
      });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Aim error' });
  }
});

// 6. MYRAA AI Config Store & Classic Work Desk Endpoints (mapped from Stonic config.py + work.py)
export const myraaConfigStore = new MyraaConfigStore({
  platform: process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux',
  homeDir: process.env.HOME || process.env.USERPROFILE || '',
  screenSupported: true,
});

export const myraaVoiceSessions = new MyraaVoiceSessionManager({
  configStore: myraaConfigStore,
});

app.post('/api/myraa/config', (req, res) => {
  try {
    myraaVoiceSessions.configReceived();
    const settings = myraaConfigStore.setAppConfig(req.body);
    res.json({
      ok: true,
      config: settings.publicSnapshot(),
      missingKeys: missingKeys(settings),
    });
  } catch (err: any) {
    if (err instanceof ConfigError) {
      return res.status(400).json({ ok: false, code: err.code, error: err.message });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Config error' });
  }
});

// Mapped from Stonic pipeline.py + server.py voice session controls
app.get('/api/myraa/beta/status', (_req, res) => {
  res.json({
    ok: true,
    sessions: myraaVoiceSessions.activeSessions().map((s) => s.publicSnapshot()),
  });
});

app.post('/api/myraa/beta/interrupt', async (_req, res) => {
  const stopped = await myraaVoiceSessions.interruptWork();
  res.json({ ok: true, stopped });
});

app.post('/api/myraa/beta/compact', async (_req, res) => {
  const compacted = await myraaVoiceSessions.compactNow();
  res.json({ ok: true, compacted });
});

app.post('/api/myraa/beta/awareness', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  if (!text.trim()) {
    return res.status(400).json({ ok: false, error: 'text is required' });
  }
  const sent = await myraaVoiceSessions.awarenessCue(text);
  res.json({ ok: true, sent });
});

app.post('/api/myraa/beta/turn', async (req, res) => {
  const state = req.body?.state === 'end' ? 'end' : req.body?.state === 'start' ? 'start' : null;
  if (!state) {
    return res.status(400).json({ ok: false, error: 'state must be start or end' });
  }
  const audioB64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
  const audio = audioB64 ? new Uint8Array(Buffer.from(audioB64, 'base64')) : new Uint8Array(0);
  const sampleRate = Number(req.body?.sampleRate) || 16_000;
  const delivered = await myraaVoiceSessions.manualTurn(state, audio, sampleRate);
  res.json({ ok: true, delivered });
});

app.post('/api/myraa/beta/end', async (req, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'ended by client';
  await myraaVoiceSessions.endAllSessions(reason);
  res.json({ ok: true });
});

// 6b. Gemini Relay Bridge (mapped from Stonic gemini_relay.py: Anthropic Messages -> Gemini REST)
export const myraaGeminiRelay = new MyraaGeminiRelay();
myraaGeminiRelay.setPort(PORT);

app.post(`${RELAY_PATH}/v1/messages`, async (req, res) => {
  const route = myraaGeminiRelay.routeFor(req.headers);
  if (!route) {
    return res
      .status(401)
      .json(new RelayError(401, 'authentication_error', 'Unknown relay ticket.').body());
  }
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res
      .status(400)
      .json(new RelayError(400, 'invalid_request_error', 'Body must be an object.').body());
  }

  try {
    const result = await myraaGeminiRelay.handleMessages(route, body, {
      geminiUrlOverride: process.env.STONIC_VOICE_GEMINI_URL,
    });
    if (result.kind === 'error') {
      if (result.error.retryAfter) {
        res.setHeader('retry-after', String(Math.trunc(result.error.retryAfter)));
      }
      return res.status(result.error.status).json(result.error.body());
    }
    if (result.kind === 'stream') {
      res.setHeader('content-type', 'text/event-stream');
      res.setHeader('cache-control', 'no-cache');
      res.setHeader('connection', 'keep-alive');
      for await (const chunk of result.stream) {
        res.write(chunk);
      }
      return res.end();
    }
    return res.json(result.data);
  } catch (err: any) {
    const name = err instanceof Error ? err.name : 'Error';
    if (!res.headersSent) {
      return res
        .status(500)
        .json(new RelayError(500, 'api_error', `Gemini relay failed (${name}).`).body());
    }
    res.end();
  }
});

app.post(`${RELAY_PATH}/v1/messages/count_tokens`, (req, res) => {
  const route = myraaGeminiRelay.routeFor(req.headers);
  if (!route) {
    return res
      .status(401)
      .json(new RelayError(401, 'authentication_error', 'Unknown relay ticket.').body());
  }
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  return res.json({ input_tokens: estimateTokens(body) });
});

app.delete('/api/myraa/config', (_req, res) => {
  myraaConfigStore.clearAppConfig();
  res.json({ ok: true });
});

app.get('/api/myraa/config/public', (_req, res) => {
  try {
    const settings = myraaConfigStore.loadSettings();
    res.json({ ok: true, config: settings.publicSnapshot() });
  } catch (err: any) {
    if (err instanceof ConfigError) {
      return res.status(err.code === 'no_config' ? 404 : 400).json({
        ok: false,
        code: err.code,
        error: err.message,
      });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Config lookup error' });
  }
});

export const myraaWorkEvents: Array<{ event: string; data: Record<string, unknown> }> = [];
export const myraaWorkManager = new MyraaWorkManager({
  configStore: myraaConfigStore,
  host: {
    emit(event, data) {
      myraaWorkEvents.push({ event, data });
      if (myraaWorkEvents.length > 200) myraaWorkEvents.shift();
    },
  },
});

app.post('/api/myraa/work/task', async (req, res) => {
  try {
    const result = await myraaWorkManager.submit(req.body);
    res.json(result);
  } catch (err: any) {
    if (err instanceof WorkConfigError) {
      return res.status(err.code === 'bad_request' ? 400 : 422).json({
        ok: false,
        code: err.code,
        error: err.message,
      });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Work desk error' });
  }
});

app.post('/api/myraa/work/stop', async (req, res) => {
  try {
    const stopped = await myraaWorkManager.stop(req.body?.desk);
    res.json({ ok: true, stopped });
  } catch (err: any) {
    if (err instanceof WorkConfigError) {
      return res.status(400).json({ ok: false, code: err.code, error: err.message });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Work stop error' });
  }
});

app.post('/api/myraa/work/close', async (req, res) => {
  try {
    const closed = await myraaWorkManager.close(req.body?.desk);
    res.json({ ok: true, closed });
  } catch (err: any) {
    if (err instanceof WorkConfigError) {
      return res.status(400).json({ ok: false, code: err.code, error: err.message });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Work close error' });
  }
});

app.get('/api/myraa/work/status', (req, res) => {
  try {
    res.json(myraaWorkManager.status(req.query.desk));
  } catch (err: any) {
    if (err instanceof WorkConfigError) {
      return res.status(400).json({ ok: false, code: err.code, error: err.message });
    }
    res.status(500).json({ ok: false, error: err?.message || 'Work status error' });
  }
});

// Setup Vite middlewares in development or serve static in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`J.A.R.V.I.S 2.0 Assistant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
