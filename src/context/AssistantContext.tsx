import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  ChatMessage,
  MemoryItem,
  ReminderItem,
  ContactItem,
  AssistantSettings,
  AssistantState,
  GroundingInfo,
} from '../types';
import { speechEngine } from '../utils/speech';
import { generateDynamicJarvisGreeting, isPureGreetingInput } from '../utils/greetings';
import { isStopRequest, isBackchannel } from '../myraa/MyraaAgentService';
import { describeTool } from '../myraa/MyraaAgentEngine';

// Matches both English and Hindi Devanagari wake words (Note: do not wrap Devanagari in \b as JS \b only matches ASCII)
const WAKE_WORD_REGEX =
  /(?:\b(?:hey\s*j\.?a\.?r\.?v\.?i\.?s\.?|hello\s*j\.?a\.?r\.?v\.?i\.?s\.?|hi\s*j\.?a\.?r\.?v\.?i\.?s\.?|oye\s*j\.?a\.?r\.?v\.?i\.?s\.?|suno\s*j\.?a\.?r\.?v\.?i\.?s\.?|sunno\s*j\.?a\.?r\.?v\.?i\.?s\.?|j\.?a\.?r\.?v\.?i\.?s\.?\s*on|j\.?a\.?r\.?v\.?i\.?s\.?\s*activate|^j\.?a\.?r\.?v\.?i\.?s\.?)\b|(?:हे\s*जार्विस|है\s*जार्विस|ए\s*जार्विस|हेलो\s*जार्विस|हाय\s*जार्विस|ओए\s*जार्विस|सुनो\s*जार्विस|जार्विस\s*ऑन|जार्विस\s*चालू|हे\s*जर्विस|है\s*जर्विस|^जार्विस|^जर्विस|^जरविस))/i;

const SLEEP_WORD_REGEX =
  /(?:\b(?:by+e*\s*j\.?a\.?r\.?v\.?i\.?s\.?|b+y+\s*j\.?a\.?r\.?v\.?i\.?s\.?|good\s*bye\s*j\.?a\.?r\.?v\.?i\.?s\.?|alvida\s*j\.?a\.?r\.?v\.?i\.?s\.?|band\s*ho\s*jao(?:\s*j\.?a\.?r\.?v\.?i\.?s\.?)?|stop\s*j\.?a\.?r\.?v\.?i\.?s\.?|ruk\s*jao(?:\s*j\.?a\.?r\.?v\.?i\.?s\.?)?|so\s*jao(?:\s*j\.?a\.?r\.?v\.?i\.?s\.?)?|j\.?a\.?r\.?v\.?i\.?s\.?\s*(?:off|band|stop|sleep))\b|(?:बाय\s*जार्विस|बाय-बाय\s*जार्विस|बाय\s*जर्विस|बाय\s*जरविस|अलविदा\s*जार्विस|बंद\s*हो\s*जाओ|रुक\s*जाओ|सो\s*जाओ|जार्विस\s*बंद|जार्विस\s*ऑफ))/i;

interface AssistantContextType {
  state: AssistantState;
  setState: (s: AssistantState) => void;
  statusMessage: string;
  history: ChatMessage[];
  memories: MemoryItem[];
  reminders: ReminderItem[];
  contacts: ContactItem[];
  emergencyContacts: ContactItem[];
  settings: AssistantSettings;
  updateSettings: (updates: Partial<AssistantSettings>) => void;
  
  // Hardware / Simulated state
  flashlightOn: boolean;
  toggleFlashlight: () => void;
  setFlashlightOn: (on: boolean) => void;
  volumeLevel: number;
  setVolumeLevel: (lvl: number) => void;
  brightnessLevel: number;
  setBrightnessLevel: (lvl: number) => void;
  wifiOn: boolean;
  setWifiOn: (on: boolean) => void;
  bluetoothOn: boolean;
  setBluetoothOn: (on: boolean) => void;
  batteryLevel: number;
  isCharging: boolean;
  locationInfo: { city: string; state: string; temp: string; condition: string };
  refreshLocation: () => void;

  // Active Modals & Overlays
  activeModal: string | null;
  openModal: (modalId: string, payload?: any) => void;
  closeModal: () => void;
  modalPayload: any;

  // Voice & Chat Actions
  sendMessage: (text: string) => Promise<void>;
  startVoiceListening: () => void;
  stopVoiceListening: () => void;
  isListening: boolean;
  isContinuousActive: boolean;
  liveTranscript: string;
  speakText: (text: string, autoResume?: boolean) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
  clearHistory: () => void;
  latestResearchResult: GroundingInfo | null;
  setLatestResearchResult: (res: GroundingInfo | null) => void;

  // Memory & Reminders Actions
  addMemory: (content: string, category?: string) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  clearAllMemories: () => Promise<void>;
  addReminder: (message: string, timeString: string) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;

  // Contacts Actions
  addContact: (name: string, phone: string, isEmergency?: boolean) => void;
  deleteContact: (id: string) => void;

  // Emergency SOS
  triggerEmergencySOS: () => void;
}

const defaultSettings: AssistantSettings = {
  nickname: 'boss',
  language: 'Hinglish',
  ttsSpeed: 1.0,
  ttsPitch: 1.12,
  wakeWordEnabled: true,
  activeVoiceTimeout: 15,
  drivingMode: false,
  drivingAutoReplySMS: true,
  drivingAutoReplyText: 'Boss is driving right now, please wait or call back later.',
  incomingCallControl: true,
  screenAwarenessEnabled: false,
  adaptiveSampling: true,
  selectedDisplay: 0,
  jpegQuality: 80,
  darkMode: false,
  enabledTools: {
    driving_mode: true,
    call_announce: true,
    notifications: true,
    camera: true,
    flashlight: true,
    whatsapp: true,
    sms: true,
    maps: true,
    youtube: true,
    volume: true,
    brightness: true,
    network: true,
    reminders: true,
    spotify: true,
    phone_calls: true,
    system_info: true,
    weather: true,
    location: true,
    app_launcher: true,
  },
};

const AssistantContext = createContext<AssistantContextType | undefined>(undefined);

export const AssistantProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AssistantState>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('Say "Hey J.A.R.V.I.S" to activate');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isContinuousActive, setIsContinuousActive] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalPayload, setModalPayload] = useState<any>(null);
  const [latestResearchResult, setLatestResearchResult] = useState<GroundingInfo | null>(null);

  const continuousActiveRef = useRef<boolean>(false);
  const isSpeakingRef = useRef<boolean>(false);
  const isProcessingRef = useRef<boolean>(false);
  const restartTimerRef = useRef<any>(null);
  const silenceCommitTimerRef = useRef<any>(null);
  const beginRecognitionLoopRef = useRef<() => void>(() => {});
  const sendMessageRef = useRef<(text: string) => Promise<void>>(async () => {});

  // Load Settings from LocalStorage
  const [settings, setSettings] = useState<AssistantSettings>(() => {
    try {
      const saved = localStorage.getItem('jarvis_settings');
      if (saved) return { ...defaultSettings, ...JSON.parse(saved) };
    } catch (e) {
      // ignore
    }
    return defaultSettings;
  });

  // Dark mode effect
  useEffect(() => {
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('jarvis_settings', JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (updates: Partial<AssistantSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem('jarvis_settings', JSON.stringify(next));
      return next;
    });
  };

  // Contacts
  const [contacts, setContacts] = useState<ContactItem[]>([
    { id: 'c-1', name: 'Rahul Sharma', phone: '+91 98765 43210', relationship: 'Friend' },
    { id: 'c-2', name: 'Pooja Verma', phone: '+91 98123 45678', relationship: 'Colleague' },
  ]);

  const [emergencyContacts, setEmergencyContacts] = useState<ContactItem[]>([
    { id: 'em-1', name: 'Mom / Family', phone: '+91 98999 11223', relationship: 'Family', isEmergency: true },
    { id: 'em-2', name: 'Emergency Helpline (112)', phone: '112', relationship: 'SOS Service', isEmergency: true },
  ]);

  // Hardware states
  const [flashlightOn, setFlashlightOn] = useState<boolean>(false);
  const [volumeLevel, setVolumeLevel] = useState<number>(75);
  const [brightnessLevel, setBrightnessLevel] = useState<number>(85);
  const [wifiOn, setWifiOn] = useState<boolean>(true);
  const [bluetoothOn, setBluetoothOn] = useState<boolean>(true);
  const [batteryLevel, setBatteryLevel] = useState<number>(82);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [locationInfo, setLocationInfo] = useState({
    city: 'New Delhi',
    state: 'Delhi, India',
    temp: '26°C',
    condition: 'Sunny & Clear',
  });

  // Real Battery API if supported in browser
  useEffect(() => {
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        setBatteryLevel(Math.round(battery.level * 100));
        setIsCharging(battery.charging);

        battery.addEventListener('levelchange', () => {
          setBatteryLevel(Math.round(battery.level * 100));
        });
        battery.addEventListener('chargingchange', () => {
          setIsCharging(battery.charging);
        });
      }).catch(() => {
        // Fallback default
      });
    }
  }, []);

  const refreshLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setLocationInfo({
            city: 'Live GPS Location',
            state: 'India',
            temp: '28°C',
            condition: 'Clear Sky',
          });
        },
        () => {
          setLocationInfo({
            city: 'Location Set',
            state: 'Delhi, India',
            temp: '27°C',
            condition: 'Mild Breeze',
          });
        }
      );
    }
  };

  // Toggle flashlight
  const toggleFlashlight = () => {
    setFlashlightOn((prev) => !prev);
  };

  // Memories & Reminders
  const [memories, setMemories] = useState<MemoryItem[]>([
    {
      id: 'mem-1',
      category: 'personal',
      content: 'User prefers to be addressed as "boss" and likes Hinglish conversation.',
      created_at: new Date().toISOString(),
      user_confirmed: true,
    },
    {
      id: 'mem-2',
      category: 'routine',
      content: 'Morning brief includes weather and daily reminders.',
      created_at: new Date().toISOString(),
      user_confirmed: true,
    },
  ]);

  const [reminders, setReminders] = useState<ReminderItem[]>([
    {
      id: 'rem-1',
      message: 'Project meeting at 5 PM',
      timeString: '5:00 PM Today',
      created_at: new Date().toISOString(),
      is_active: true,
    },
  ]);

  // History
  const [history, setHistory] = useState<ChatMessage[]>(() => {
    const freshOpeningGreeting = generateDynamicJarvisGreeting({
      nickname: 'boss',
      language: 'Hinglish',
      clientHour: new Date().getHours(),
    });
    try {
      const saved = localStorage.getItem('jarvis_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Remove any legacy fixed greeting mentioning "Live Google Search and super-fast speed" and refresh initial msg-0
          return parsed.map((item: ChatMessage, idx: number) => {
            if (
              (idx === 0 && item.id === 'msg-0' && item.role === 'assistant') ||
              (item.role === 'assistant' &&
                /Live Google Search and super-fast speed|I'm doing great and ready with/i.test(
                  item.content || ''
                ))
            ) {
              return {
                ...item,
                content: freshOpeningGreeting,
              };
            }
            return item;
          });
        }
      }
    } catch (_e) {
      // ignore
    }
    return [
      {
        id: 'msg-0',
        role: 'assistant',
        content: freshOpeningGreeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  });

  useEffect(() => {
    localStorage.setItem('jarvis_history', JSON.stringify(history));
  }, [history]);

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('jarvis_history');
  };

  // Speak with Gemini Flash TTS (Kore Female Voice) and auto-resume continuous listening when finished
  const speakText = useCallback(
    (text: string, autoResume = true) => {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      speechEngine.stopListening();
      setIsListening(false);

      isSpeakingRef.current = true;
      setState('speaking');
      setIsSpeaking(true);
      setStatusMessage('Speaking (Kore Female Voice)...');

      speechEngine.speak(text, {
        pitch: settings.ttsPitch,
        rate: settings.ttsSpeed,
        language: settings.language,
        onStart: () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
          setState('speaking');
          setStatusMessage('Speaking (Kore Female Voice)...');
        },
        onEnd: () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);

          if (autoResume && continuousActiveRef.current) {
            setStatusMessage('Continuous Mode: Listening... (Say "Byy Jarvis" to stop)');
            restartTimerRef.current = setTimeout(() => {
              if (continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
                beginRecognitionLoopRef.current();
              }
            }, 250);
          } else {
            setState('idle');
            setStatusMessage(
              settings.wakeWordEnabled
                ? 'Standby • Say "Hey J.A.R.V.I.S" to activate'
                : 'Ready'
            );
            if (settings.wakeWordEnabled && !continuousActiveRef.current) {
              restartTimerRef.current = setTimeout(() => {
                if (!continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
                  beginRecognitionLoopRef.current();
                }
              }, 450);
            }
          }
        },
        onError: () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);

          if (autoResume && continuousActiveRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
                beginRecognitionLoopRef.current();
              }
            }, 300);
          } else {
            setState('idle');
            setStatusMessage('Ready');
          }
        },
      });
    },
    [settings.ttsPitch, settings.ttsSpeed, settings.language, settings.wakeWordEnabled]
  );

  const stopSpeaking = () => {
    speechEngine.stopSpeaking();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    if (state === 'speaking') {
      if (continuousActiveRef.current) {
        beginRecognitionLoopRef.current();
      } else {
        setState('idle');
        setStatusMessage('Ready');
      }
    }
  };

  // Tool execution dispatcher
  const executeClientSideTool = (toolName: string, args: any): string => {
    switch (toolName) {
      case 'flashlight':
        if (args.state === 'on') setFlashlightOn(true);
        else if (args.state === 'off') setFlashlightOn(false);
        else toggleFlashlight();
        return `Flashlight ${flashlightOn ? 'OFF' : 'ON'} ho gayi hai.`;

      case 'camera_action':
        setActiveModal('camera');
        setModalPayload(args);
        return `Camera launch kiya gaya (${args.mode || 'photo'} mode).`;

      case 'call_contact':
        setActiveModal('incoming-call');
        setModalPayload({
          contactName: args.contactName,
          phoneNumber: args.phoneNumber || '+91 98765 00000',
          isOutgoing: true,
          speaker: args.speaker || false,
        });
        return `${args.contactName} ko call milaya ja raha hai...`;

      case 'whatsapp_action':
        setActiveModal('whatsapp');
        setModalPayload(args);
        return `WhatsApp ${args.actionType === 'call' ? 'call' : 'chat'} tayyar hai.`;

      case 'sms_action':
        setActiveModal('sms');
        setModalPayload(args);
        return `SMS compose kar diya gaya hai.`;

      case 'volume_control':
        if (args.action === 'up') setVolumeLevel((v) => Math.min(100, v + 15));
        else if (args.action === 'down') setVolumeLevel((v) => Math.max(0, v - 15));
        else if (args.action === 'mute') setVolumeLevel(0);
        else if (args.action === 'unmute') setVolumeLevel(70);
        else if (args.level !== undefined) setVolumeLevel(args.level);
        return `Volume set to ${volumeLevel}%.`;

      case 'brightness_control':
        if (args.action === 'up') setBrightnessLevel((b) => Math.min(100, b + 15));
        else if (args.action === 'down') setBrightnessLevel((b) => Math.max(10, b - 15));
        else if (args.level !== undefined) setBrightnessLevel(args.level);
        return `Screen brightness set to ${brightnessLevel}%.`;

      case 'connectivity_toggle':
        if (args.setting === 'wifi') setWifiOn(Boolean(args.enable));
        if (args.setting === 'bluetooth') setBluetoothOn(Boolean(args.enable));
        return `${args.setting.toUpperCase()} ${args.enable ? 'on' : 'off'} kar diya gaya.`;

      case 'youtube_action':
        setActiveModal('youtube');
        setModalPayload({ query: args.query });
        return `YouTube par "${args.query}" search kiya gaya.`;

      case 'spotify_action':
        setActiveModal('spotify');
        setModalPayload(args);
        return `Spotify: ${args.command} ${args.query || ''}`;

      case 'maps_action':
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(args.query)}`, '_blank');
        return `Google Maps par "${args.query}" open kiya gaya.`;

      case 'reminder_action':
        if (args.action === 'create') {
          const newR: ReminderItem = {
            id: 'rem-' + Date.now(),
            message: args.text || 'Reminder',
            timeString: args.timeString || 'Soon',
            created_at: new Date().toISOString(),
            is_active: true,
          };
          setReminders((prev) => [newR, ...prev]);
          setActiveModal('reminders');
          return `Reminder set: "${newR.message}" (${newR.timeString})`;
        } else {
          setActiveModal('reminders');
          return 'Reminders screen khol di gayi hai.';
        }

      case 'memory_action':
        if (args.action === 'save' && args.content) {
          const newM: MemoryItem = {
            id: 'mem-' + Date.now(),
            category: (args.category as any) || 'personal',
            content: args.content,
            created_at: new Date().toISOString(),
            user_confirmed: true,
          };
          setMemories((prev) => [newM, ...prev]);
          setActiveModal('memory-brain');
          return `Maine ye baat yaad rakh li hai: "${args.content}"`;
        } else if (args.action === 'clear') {
          setMemories([]);
          return 'Saari memories clear kar di gayi hain.';
        } else {
          setActiveModal('memory-brain');
          return 'Memory Brain open kar diya gaya hai.';
        }

      case 'driving_mode':
        updateSettings({ drivingMode: Boolean(args.enable) });
        if (args.enable) setActiveModal('driving-mode');
        return `Driving Mode ${args.enable ? 'active' : 'inactive'} kar diya gaya.`;

      case 'emergency_sos':
        setActiveModal('anti-theft');
        setModalPayload({ sos: true });
        return `Emergency SOS protocol activated!`;

      case 'open_app':
        return `${args.appName} open kar diya gaya hai.`;

      default:
        return 'Command executed';
    }
  };

  // Main Send Message Function (also handles "Hey Jarvis" activation & "Byy Jarvis" deactivation)
  const sendMessage = async (userText: string) => {
    const trimmed = userText.trim();
    if (!trimmed) return;

    // 1. Check if user said "Byy Jarvis" / "Bye Jarvis" -> Deactivate Continuous Mode immediately
    if (SLEEP_WORD_REGEX.test(trimmed)) {
      continuousActiveRef.current = false;
      setIsContinuousActive(false);
      isProcessingRef.current = false;
      speechEngine.stopListening();
      setIsListening(false);
      setLiveTranscript('');

      const userMsg: ChatMessage = {
        id: 'msg-' + Date.now(),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const byeReply =
        settings.language === 'Hindi'
          ? `अलविदा ${settings.nickname}! मैं अभी बंद हो रही हूँ। जब भी ज़रूरत हो, बस "Hey J.A.R.V.I.S" कह दीजिएगा।`
          : settings.language === 'English'
          ? `Goodbye ${settings.nickname}! Deactivating continuous mode now. Just say "Hey J.A.R.V.I.S" whenever you need me!`
          : `Alvida ${settings.nickname}! Main abhi band ho rahi hoon... jab bhi zarurat ho, bas "Hey J.A.R.V.I.S" bol dijiyega!`;

      const botMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        role: 'assistant',
        content: byeReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setHistory((prev) => [...prev, userMsg, botMsg]);
      speakText(byeReply, false);
      return;
    }

    // 1b. Stop request ("ruk jao", "stop it", "bas karo") -> halt active speaking/processing without cutting off session
    if (isStopRequest(trimmed)) {
      stopSpeaking();
      isProcessingRef.current = false;
      setState('idle');
      setStatusMessage(
        continuousActiveRef.current
          ? 'Continuous Mode: Listening... (Say "Byy Jarvis" to stop)'
          : 'Stopped • Ready'
      );
      if (continuousActiveRef.current) {
        beginRecognitionLoopRef.current();
      }
      return;
    }

    // 1c. Passive backchannel ("hmm", "achha", "theek hai", "ji") while speaking/processing -> ignore without interrupting
    if (isBackchannel(trimmed) && (isSpeakingRef.current || isProcessingRef.current)) {
      return;
    }

    // 2. Check if user said "Hey Jarvis" -> Activate Continuous Mode
    const hasWakeWord = WAKE_WORD_REGEX.test(trimmed);
    if (hasWakeWord) {
      continuousActiveRef.current = true;
      setIsContinuousActive(true);
    }

    const remainderAfterWake = hasWakeWord
      ? trimmed
          .replace(WAKE_WORD_REGEX, '')
          .replace(/^[,!?. -]+/, '')
          .trim()
      : trimmed;

    // 3. If user greeted ("Hello", "Hi", "Hey Jarvis", "Good morning", "Kaise ho", etc.), respond with a dynamic greeting and wait for command
    if (
      (hasWakeWord && (!remainderAfterWake || isPureGreetingInput(remainderAfterWake))) ||
      isPureGreetingInput(trimmed)
    ) {
      const userMsg: ChatMessage = {
        id: 'msg-' + Date.now(),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const recentAssistantMsgs = history
        .filter((h) => h.role === 'assistant')
        .map((h) => h.content);

      const dynamicGreetingReply = generateDynamicJarvisGreeting({
        userInput: trimmed,
        nickname: settings.nickname,
        language: settings.language,
        recentAssistantMessages: recentAssistantMsgs,
        clientHour: new Date().getHours(),
      });

      const botMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        role: 'assistant',
        content: dynamicGreetingReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setHistory((prev) => [...prev, userMsg, botMsg]);
      speakText(dynamicGreetingReply, true);
      return;
    }

    const userMessage: ChatMessage = {
      id: 'msg-' + Date.now(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    isProcessingRef.current = true;
    setHistory((prev) => [...prev, userMessage]);
    setState('processing');
    setStatusMessage('Replying super fast...');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: history.slice(-6),
          nickname: settings.nickname,
          language: settings.language,
          activeMemories: memories.map((m) => m.content),
          clientHour: new Date().getHours(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      const assistantText =
        data.text ||
        data.fallbackText ||
        'Ji boss, main aapki baat samajh gayi.';

      const executedTools: Array<{ name: string; args: any; result: string }> = [];

      if (Array.isArray(data.functionCalls) && data.functionCalls.length > 0) {
        setState('executing');
        const firstCall = data.functionCalls[0];
        setStatusMessage(`${describeTool(firstCall.name, firstCall.args || {})}...`);
        for (const fc of data.functionCalls) {
          const resultStr = executeClientSideTool(fc.name, fc.args || {});
          executedTools.push({
            name: fc.name,
            args: fc.args,
            result: resultStr,
          });
        }
      }

      if (data.groundingInfo) {
        setLatestResearchResult(data.groundingInfo);
      }

      const botMessage: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        role: 'assistant',
        content: assistantText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        toolsExecuted: executedTools,
        groundingInfo: data.groundingInfo,
      };

      setHistory((prev) => [...prev, botMessage]);
      isProcessingRef.current = false;

      // Speak response using Gemini Kore female TTS and auto-resume if continuous mode is active
      speakText(assistantText, true);
    } catch (_err: any) {
      isProcessingRef.current = false;
      setState('idle');
      setStatusMessage('Ready');

      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const fallbackText = isOffline
        ? 'Boss, abhi aapka internet connection offline hai. Live Google Search aur internet research ke liye kripya internet on karein.'
        : 'Ji boss, main aapki seva mein tayyar hoon. Kripya apna aadesh dobara batayein.';
      const errMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        role: 'assistant',
        content: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setHistory((prev) => [...prev, errMsg]);
      speakText(fallbackText, true);
    }
  };

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  // Internal recognition loop supporting both Active Continuous Conversation and Standby "Hey Jarvis" Wake-Word
  const beginRecognitionLoop = useCallback(() => {
    if (isSpeakingRef.current || isProcessingRef.current) return;

    speechEngine.setLanguage(settings.language);
    let finalHandled = false;
    let latestTranscript = '';

    const clearSilenceTimer = () => {
      if (silenceCommitTimerRef.current) {
        clearTimeout(silenceCommitTimerRef.current);
        silenceCommitTimerRef.current = null;
      }
    };

    const commitUtterance = (utteranceText: string) => {
      const textToSend = utteranceText.trim();
      if (finalHandled || !textToSend) return;
      finalHandled = true;
      clearSilenceTimer();
      setLiveTranscript('');
      speechEngine.stopListening();
      sendMessageRef.current(textToSend);
    };

    speechEngine.startListening({
      onStart: () => {
        if (continuousActiveRef.current) {
          setIsListening(true);
          setState('listening');
          setStatusMessage('Continuous Mode: Listening... (Say "Byy Jarvis" to stop)');
        } else {
          setIsListening(false);
          setState('idle');
          setStatusMessage('Standby • Say "Hey J.A.R.V.I.S" to activate');
        }
      },
      onResult: (text, isFinal) => {
        const cleaned = text.trim();
        if (!cleaned) return;
        latestTranscript = cleaned;

        // If in Standby Mode (not yet activated), listen specifically for "Hey Jarvis" or "Jarvis..."
        if (!continuousActiveRef.current) {
          if (WAKE_WORD_REGEX.test(cleaned)) {
            if (isFinal) {
              commitUtterance(cleaned);
            } else {
              setLiveTranscript(cleaned);
              clearSilenceTimer();
              silenceCommitTimerRef.current = setTimeout(() => {
                commitUtterance(latestTranscript);
              }, 950);
            }
          }
          return;
        }

        // In Active Continuous Mode: show live transcript & check instant "Byy Jarvis"
        setLiveTranscript(cleaned);

        if (SLEEP_WORD_REGEX.test(cleaned)) {
          commitUtterance(cleaned);
          return;
        }

        if (isFinal) {
          commitUtterance(cleaned);
        } else {
          // Auto-commit if user pauses speaking for 1.25s and browser hasn't emitted isFinal yet
          clearSilenceTimer();
          silenceCommitTimerRef.current = setTimeout(() => {
            if (continuousActiveRef.current && latestTranscript.trim()) {
              commitUtterance(latestTranscript);
            }
          }, 1250);
        }
      },
      onError: () => {
        clearSilenceTimer();
        setIsListening(false);
        if (continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
              beginRecognitionLoopRef.current();
            }
          }, 450);
        } else {
          setState('idle');
        }
      },
      onEnd: () => {
        clearSilenceTimer();
        if (finalHandled) return;

        // If the user spoke words (interim transcript captured) and recognition ended before isFinal=true, commit immediately!
        if (continuousActiveRef.current && latestTranscript.trim()) {
          commitUtterance(latestTranscript);
          return;
        }
        if (!continuousActiveRef.current && latestTranscript.trim() && WAKE_WORD_REGEX.test(latestTranscript)) {
          commitUtterance(latestTranscript);
          return;
        }

        if (continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
          // Keep continuous conversation alive automatically
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
              beginRecognitionLoopRef.current();
            }
          }, 250);
        } else if (!continuousActiveRef.current && settings.wakeWordEnabled && !isSpeakingRef.current && !isProcessingRef.current) {
          setIsListening(false);
          setState('idle');
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (!continuousActiveRef.current && settings.wakeWordEnabled && !isSpeakingRef.current && !isProcessingRef.current) {
              beginRecognitionLoopRef.current();
            }
          }, 900);
        } else {
          setIsListening(false);
          setState('idle');
        }
      },
    });
  }, [settings.language, settings.wakeWordEnabled]);

  useEffect(() => {
    beginRecognitionLoopRef.current = beginRecognitionLoop;
  }, [beginRecognitionLoop]);

  // Automatically arm "Hey Jarvis" wake-word listener after mount (without racing against button clicks)
  useEffect(() => {
    if (!settings.wakeWordEnabled) return;

    const timer = setTimeout(() => {
      if (!continuousActiveRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
        beginRecognitionLoopRef.current();
      }
    }, 900);

    return () => {
      clearTimeout(timer);
    };
  }, [settings.wakeWordEnabled]);

  // Voice Recognition Controls (Activating Orb / Mic starts Continuous Conversation Mode)
  const startVoiceListening = () => {
    speechEngine.unlockAudio();
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (silenceCommitTimerRef.current) {
      clearTimeout(silenceCommitTimerRef.current);
      silenceCommitTimerRef.current = null;
    }
    stopSpeaking();
    continuousActiveRef.current = true;
    setIsContinuousActive(true);
    setLiveTranscript('');
    setState('listening');
    setIsListening(true);
    setStatusMessage('Continuous Mode: Listening... (Say "Byy Jarvis" to stop)');
    beginRecognitionLoopRef.current();
  };

  const stopVoiceListening = () => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (silenceCommitTimerRef.current) {
      clearTimeout(silenceCommitTimerRef.current);
      silenceCommitTimerRef.current = null;
    }
    continuousActiveRef.current = false;
    setIsContinuousActive(false);
    speechEngine.stopListening();
    setIsListening(false);
    setLiveTranscript('');
    setState('idle');
    setStatusMessage(
      settings.wakeWordEnabled
        ? 'Standby • Say "Hey J.A.R.V.I.S" to activate'
        : 'Ready'
    );
  };

  // Modals management
  const openModal = (modalId: string, payload?: any) => {
    setActiveModal(modalId);
    setModalPayload(payload || null);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalPayload(null);
  };

  // Memory operations
  const addMemory = async (content: string, category = 'personal') => {
    const newM: MemoryItem = {
      id: 'mem-' + Date.now(),
      category: category as any,
      content,
      created_at: new Date().toISOString(),
      user_confirmed: true,
    };
    setMemories((prev) => [newM, ...prev]);
    try {
      await fetch('/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, category }),
      });
    } catch (e) {
      // Local fallback already added
    }
  };

  const deleteMemory = async (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
    try {
      await fetch(`/api/memories/${id}`, { method: 'DELETE' });
    } catch (e) {
      // ignore
    }
  };

  const clearAllMemories = async () => {
    setMemories([]);
    try {
      await fetch('/api/memories', { method: 'DELETE' });
    } catch (e) {
      // ignore
    }
  };

  // Reminder operations
  const addReminder = async (message: string, timeString: string) => {
    const newR: ReminderItem = {
      id: 'rem-' + Date.now(),
      message,
      timeString,
      created_at: new Date().toISOString(),
      is_active: true,
    };
    setReminders((prev) => [newR, ...prev]);
    try {
      await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, timeString }),
      });
    } catch (e) {
      // local fallback
    }
  };

  const deleteReminder = async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    try {
      await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    } catch (e) {
      // ignore
    }
  };

  // Contacts
  const addContact = (name: string, phone: string, isEmergency = false) => {
    const newC: ContactItem = {
      id: 'cnt-' + Date.now(),
      name,
      phone,
      isEmergency,
    };
    if (isEmergency) {
      setEmergencyContacts((prev) => [...prev, newC]);
    } else {
      setContacts((prev) => [...prev, newC]);
    }
  };

  const deleteContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setEmergencyContacts((prev) => prev.filter((c) => c.id !== id));
  };

  // Emergency SOS Trigger
  const triggerEmergencySOS = () => {
    openModal('anti-theft', { sos: true });
    speakText('Emergency SOS protocol active! Emergency contacts aur live location alert activate kar diya gaya hai.');
  };

  return (
    <AssistantContext.Provider
      value={{
        state,
        setState,
        statusMessage,
        history,
        memories,
        reminders,
        contacts,
        emergencyContacts,
        settings,
        updateSettings,
        flashlightOn,
        toggleFlashlight,
        setFlashlightOn,
        volumeLevel,
        setVolumeLevel,
        brightnessLevel,
        setBrightnessLevel,
        wifiOn,
        setWifiOn,
        bluetoothOn,
        setBluetoothOn,
        batteryLevel,
        isCharging,
        locationInfo,
        refreshLocation,
        activeModal,
        openModal,
        closeModal,
        modalPayload,
        sendMessage,
        startVoiceListening,
        stopVoiceListening,
        isListening,
        isContinuousActive,
        liveTranscript,
        speakText,
        stopSpeaking,
        isSpeaking,
        clearHistory,
        latestResearchResult,
        setLatestResearchResult,
        addMemory,
        deleteMemory,
        clearAllMemories,
        addReminder,
        deleteReminder,
        addContact,
        deleteContact,
        triggerEmergencySOS,
      }}
    >
      {children}
    </AssistantContext.Provider>
  );
};

export const useAssistant = () => {
  const context = useContext(AssistantContext);
  if (!context) throw new Error('useAssistant must be used within an AssistantProvider');
  return context;
};
