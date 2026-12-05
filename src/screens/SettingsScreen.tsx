import React, { useState, useEffect } from 'react';
import {
  User,
  Phone,
  Sliders,
  Eye,
  Globe,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  Volume2,
  Plus,
  Trash2,
  ShieldAlert,
  Sparkles,
  Download,
  Loader2,
} from 'lucide-react';
import { useAssistant } from '../context/AssistantContext';
import { speechEngine, GeneratedTtsMetadata } from '../utils/speech';

interface SettingsScreenProps {
  onOpenAndroidCode?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onOpenAndroidCode }) => {
  const {
    settings,
    updateSettings,
    contacts,
    emergencyContacts,
    addContact,
    deleteContact,
    speakText,
    isSpeaking,
    stopSpeaking,
  } = useAssistant();

  // Accordion active states
  const [openSection, setOpenSection] = useState<string>('profile');

  // Profile local edit state
  const [tempNickname, setTempNickname] = useState<string>(settings.nickname);
  const [nicknameSaved, setNicknameSaved] = useState<boolean>(false);
  const [timeoutSaved, setTimeoutSaved] = useState<boolean>(false);
  const [autoReplySaved, setAutoReplySaved] = useState<boolean>(false);
  const [displaySaved, setDisplaySaved] = useState<boolean>(false);
  const [qualitySaved, setQualitySaved] = useState<boolean>(false);

  // Live Gemini Kore TTS Studio state
  const [customTtsText, setCustomTtsText] = useState<string>(
    `Namaste ${settings.nickname}! Main J.A.R.V.I.S hoon... aapki personal AI assistant. Bataiye, aaj main aapki kya madad kar sakti hoon?`
  );
  const [isGeneratingTts, setIsGeneratingTts] = useState<boolean>(false);
  const [lastTtsMeta, setLastTtsMeta] = useState<GeneratedTtsMetadata | null>(() =>
    speechEngine.getLastGeneratedAudio()
  );

  useEffect(() => {
    return speechEngine.subscribeAudioUpdates((meta) => {
      setLastTtsMeta(meta);
    });
  }, []);

  const handleTestKoreVoice = async (sampleText: string, langOverride?: 'Hinglish' | 'Hindi' | 'English') => {
    setCustomTtsText(sampleText);
    setIsGeneratingTts(true);
    try {
      await speechEngine.speak(sampleText, {
        rate: settings.ttsSpeed,
        pitch: settings.ttsPitch,
        language: langOverride || settings.language,
        onStart: () => setIsGeneratingTts(false),
        onEnd: () => setIsGeneratingTts(false),
        onError: () => setIsGeneratingTts(false),
      });
    } finally {
      setIsGeneratingTts(false);
    }
  };

  // New contact inputs
  const [showAddContact, setShowAddContact] = useState<boolean>(false);
  const [showAddEmergency, setShowAddEmergency] = useState<boolean>(false);
  const [cName, setCName] = useState<string>('');
  const [cPhone, setCPhone] = useState<string>('');

  const toggleSection = (sec: string) => {
    setOpenSection((prev) => (prev === sec ? '' : sec));
  };

  const handleSaveNickname = () => {
    if (tempNickname.trim()) {
      updateSettings({ nickname: tempNickname.trim() });
      setNicknameSaved(true);
      speakText(`Nickname save kar diya hai, ${tempNickname}!`);
      setTimeout(() => setNicknameSaved(false), 2000);
    }
  };

  const handleSaveAutoReply = () => {
    setAutoReplySaved(true);
    speakText('Auto-reply message save kar diya gaya hai.');
    setTimeout(() => setAutoReplySaved(false), 2000);
  };

  const handleAddContactSubmit = (isEmergency = false) => {
    if (cName.trim() && cPhone.trim()) {
      addContact(cName.trim(), cPhone.trim(), isEmergency);
      setCName('');
      setCPhone('');
      setShowAddContact(false);
      setShowAddEmergency(false);
    }
  };

  return (
    <div className="space-y-5 pb-28 max-w-lg mx-auto px-4 pt-2">
      {/* Header matching Screenshots */}
      <div className="space-y-1">
        <p className="text-[11px] uppercase tracking-widest text-slate-400 font-sans">
          SETTINGS
        </p>
        <h2 className="text-3xl font-serif font-bold text-slate-800 dark:text-slate-100">
          Customize J.A.R.V.I.S
        </h2>
        <p className="text-xs font-serif italic text-slate-500 dark:text-slate-400">
          Personalize your AI assistant experience
        </p>
      </div>

      {/* ACCORDION 1: Profile & Language */}
      <div className="jarvis-card rounded-3xl overflow-hidden transition-all shadow-sm">
        <button
          onClick={() => toggleSection('profile')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <User className="w-5 h-5" />
            </div>
            <span className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
              Profile & Language
            </span>
          </div>
          {openSection === 'profile' ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSection === 'profile' && (
          <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
            {/* Nickname */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                YOUR NICKNAME
              </p>
              <p className="text-[11px] text-slate-500">
                J.A.R.V.I.S will address you by this nickname instead of Boss
              </p>
              <input
                type="text"
                value={tempNickname}
                onChange={(e) => setTempNickname(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
              />
              <button
                onClick={handleSaveNickname}
                className="w-full py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-xs font-serif font-semibold text-slate-800 dark:text-slate-200 transition shadow-sm flex items-center justify-center gap-1.5"
              >
                {nicknameSaved ? <Check className="w-4 h-4 text-emerald-500" /> : null}
                <span>{nicknameSaved ? 'Nickname Saved!' : 'Save Nickname'}</span>
              </button>
            </div>

            {/* Language Selection */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                ASSISTANT LANGUAGE
              </p>
              <p className="text-[11px] text-slate-500">
                J.A.R.V.I.S will respond in this language for prompts, tools, and notifications
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {(['Hinglish', 'Hindi', 'English'] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => {
                      updateSettings({ language: lang });
                      speakText(`Language changed to ${lang}.`);
                    }}
                    className={`py-2 px-3 rounded-2xl text-xs font-medium border transition ${
                      settings.language === lang
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'Hinglish' ? 'Hinglish (India)' : lang}
                  </button>
                ))}
              </div>

              {/* Explanatory banner matching Screenshot 9 */}
              <div className="mt-2 p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 text-[11px] text-indigo-900 dark:text-indigo-300 flex items-start gap-2">
                <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <span>
                  J.A.R.V.I.S ki saari responses is language mein hongi — system prompts, tool messages, notifications, call announcements, sab kuch!
                </span>
              </div>
            </div>

            {/* Gemini Flash TTS — Kore Female Voice Synthesis */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    GEMINI FLASH TTS • KORE FEMALE VOICE
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Natural Indian female conversational voice (Hindi, Hinglish & English)
                  </p>
                </div>
                <span className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Voice: Kore
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span>Speaking Rate ({settings.ttsSpeed.toFixed(2)}x)</span>
                <input
                  type="range"
                  min="0.85"
                  max="1.25"
                  step="0.05"
                  value={settings.ttsSpeed}
                  onChange={(e) => updateSettings({ ttsSpeed: parseFloat(e.target.value) })}
                  className="w-36 accent-indigo-600"
                />
              </div>

              {/* 1-Tap Multilingual Android Voice Presets */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  TEST NATURAL CONVERSATIONAL DELIVERY (ANDROID AUDIO)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() =>
                      handleTestKoreVoice(
                        `Namaste ${settings.nickname}! Main J.A.R.V.I.S hoon... aapki personal AI assistant. Bataiye, aaj hum kis cheez par kaam karein?`,
                        'Hinglish'
                      )
                    }
                    className="py-2 px-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-medium hover:bg-indigo-100 transition flex items-center justify-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Hinglish</span>
                  </button>

                  <button
                    onClick={() =>
                      handleTestKoreVoice(
                        `नमस्ते ${settings.nickname}! आज का मौसम बहुत सुहावना है, और आपके सारे रिमाइंडर्स मैंने तैयार रखे हैं। बताइए, मैं आपकी क्या मदद करूँ?`,
                        'Hindi'
                      )
                    }
                    className="py-2 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-medium hover:bg-rose-100 transition flex items-center justify-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    <span>हिंदी (Hindi)</span>
                  </button>

                  <button
                    onClick={() =>
                      handleTestKoreVoice(
                        `Hello ${settings.nickname}! Everything is running smoothly on your Android device. Just let me know whenever you need me to place a call or check your schedule.`,
                        'English'
                      )
                    }
                    className="py-2 px-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium hover:bg-emerald-100 transition flex items-center justify-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    <span>English (IN)</span>
                  </button>
                </div>
              </div>

              {/* Custom TTS Phrase Input & Live Synthesis */}
              <div className="space-y-2 pt-1">
                <textarea
                  rows={2}
                  value={customTtsText}
                  onChange={(e) => setCustomTtsText(e.target.value)}
                  placeholder="Type any Hindi, Hinglish, or English sentence to test Kore female voice..."
                  className="w-full px-3.5 py-2 rounded-2xl bg-slate-100/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 resize-none"
                />

                <div className="flex gap-2">
                  <button
                    onClick={() => handleTestKoreVoice(customTtsText)}
                    disabled={isGeneratingTts || !customTtsText.trim()}
                    className="flex-1 py-2.5 rounded-2xl bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm"
                  >
                    {isGeneratingTts ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Synthesizing Kore Audio...</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Generate & Speak (Kore TTS)</span>
                      </>
                    )}
                  </button>

                  {isSpeaking && (
                    <button
                      onClick={stopSpeaking}
                      className="px-3.5 py-2.5 rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-200 transition"
                    >
                      Stop
                    </button>
                  )}
                </div>
              </div>

              {/* Live Generated Android WAV Audio Inspector */}
              {lastTtsMeta && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      ● GEMINI AUDIO READY ({lastTtsMeta.voiceName} • 24kHz WAV)
                    </span>
                    <span className="text-slate-500">
                      {lastTtsMeta.cached ? 'Cached (0ms)' : `${lastTtsMeta.latencyMs}ms`}
                    </span>
                  </div>

                  <audio
                    controls
                    src={lastTtsMeta.audioUrl}
                    className="w-full h-8"
                  />

                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                    <span className="truncate max-w-[70%]">
                      Model: {lastTtsMeta.modelUsed}
                    </span>
                    <a
                      href={lastTtsMeta.audioUrl}
                      download={`jarvis_kore_${Date.now()}.wav`}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download WAV</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ACCORDION 2: SOS & Contacts */}
      <div className="jarvis-card rounded-3xl overflow-hidden transition-all shadow-sm">
        <button
          onClick={() => toggleSection('sos')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
              <Phone className="w-5 h-5" />
            </div>
            <span className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
              SOS & Contacts
            </span>
          </div>
          {openSection === 'sos' ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSection === 'sos' && (
          <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
            {/* Priority Contacts matching Screenshot 8 */}
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                PRIORITY CONTACTS
              </p>
              <p className="text-[11px] text-slate-500">
                Prioritize contacts when matching duplicate names
              </p>

              <div className="space-y-1.5">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{c.name}</p>
                      <p className="text-[11px] text-slate-500">{c.phone}</p>
                    </div>
                    <button
                      onClick={() => deleteContact(c.id)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {!showAddContact ? (
                <button
                  onClick={() => setShowAddContact(true)}
                  className="w-full py-2.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-serif font-medium hover:bg-indigo-100 transition flex items-center justify-center gap-1.5"
                >
                  ★ Add Favorite Contact
                </button>
              ) : (
                <div className="p-3 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-2">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    placeholder="Phone Number (+91 ...)"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs border border-slate-200 dark:border-slate-700"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setShowAddContact(false)}
                      className="px-3 py-1 text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleAddContactSubmit(false)}
                      className="px-3 py-1 rounded-xl bg-indigo-600 text-white text-xs font-medium"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Emergency Contacts matching Screenshot 8 */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                EMERGENCY CONTACTS
              </p>
              <p className="text-[11px] text-slate-500">
                SMS alerts containing your live location will be sent to these contacts
              </p>

              <div className="space-y-1.5">
                {emergencyContacts.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                        {c.name}
                      </p>
                      <p className="text-[11px] text-rose-700/80 dark:text-rose-300">{c.phone}</p>
                    </div>
                    <button
                      onClick={() => deleteContact(c.id)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {!showAddEmergency ? (
                <button
                  onClick={() => setShowAddEmergency(true)}
                  className="w-full py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-xs font-serif font-medium hover:bg-rose-100 transition flex items-center justify-center gap-1.5"
                >
                  📞 Add Emergency Contact
                </button>
              ) : (
                <div className="p-3 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 space-y-2">
                  <input
                    type="text"
                    placeholder="Emergency Name (e.g. Police / Dad)"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    placeholder="Phone Number (e.g. 112 / +91 ...)"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs border border-slate-200 dark:border-slate-700"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setShowAddEmergency(false)}
                      className="px-3 py-1 text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleAddContactSubmit(true)}
                      className="px-3 py-1 rounded-xl bg-rose-600 text-white text-xs font-medium"
                    >
                      Save Emergency Contact
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ACCORDION 3: Tools & Behavior */}
      <div className="jarvis-card rounded-3xl overflow-hidden transition-all shadow-sm">
        <button
          onClick={() => toggleSection('tools')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Sliders className="w-5 h-5" />
            </div>
            <span className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
              Tools & Behavior
            </span>
          </div>
          {openSection === 'tools' ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSection === 'tools' && (
          <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
            {/* Incoming Call Control matching Screenshot 7 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    INCOMING CALL CONTROL
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Receive / Reject Mode with voice announcement
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.incomingCallControl}
                  onChange={(e) => updateSettings({ incomingCallControl: e.target.checked })}
                  className="w-5 h-5 accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Active Timeout Slider */}
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Active Listening Timeout:</span>
                  <span className="font-serif italic font-bold text-indigo-600 dark:text-indigo-400">
                    {settings.activeVoiceTimeout} seconds
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="30"
                  step="1"
                  value={settings.activeVoiceTimeout}
                  onChange={(e) => updateSettings({ activeVoiceTimeout: parseInt(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
                <button
                  onClick={() => {
                    setTimeoutSaved(true);
                    setTimeout(() => setTimeoutSaved(false), 2000);
                  }}
                  className="w-full py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-serif font-semibold"
                >
                  {timeoutSaved ? '✓ Timeout Saved' : 'Save Timeout'}
                </button>
              </div>
            </div>

            {/* Smart Driving Mode matching Screenshot 7 */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    SMART DRIVING MODE
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Auto-reject incoming calls & auto-reply via SMS
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.drivingMode}
                  onChange={(e) => updateSettings({ drivingMode: e.target.checked })}
                  className="w-5 h-5 accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Custom Auto-Reply Message */}
              <div className="space-y-1 pt-1">
                <p className="text-[11px] text-slate-500">Custom Auto-Reply Text</p>
                <input
                  type="text"
                  value={settings.drivingAutoReplyText}
                  onChange={(e) => updateSettings({ drivingAutoReplyText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                  placeholder="e.g. Boss is driving right now please wait"
                />
                <button
                  onClick={handleSaveAutoReply}
                  className="w-full py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-serif font-semibold"
                >
                  {autoReplySaved ? '✓ Auto-Reply Message Saved' : 'Save Auto-Reply Message'}
                </button>
              </div>
            </div>

            {/* List of Control Tools Toggles matching Screenshot 5 */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                CONTROL TOOLS (ENABLE / DISABLE)
              </p>
              <div className="space-y-2">
                {[
                  { key: 'driving_mode', label: 'Driving Mode' },
                  { key: 'call_announce', label: 'Call Announce' },
                  { key: 'notifications', label: 'Notifications' },
                  { key: 'camera', label: 'Camera & Vision' },
                  { key: 'flashlight', label: 'Flashlight' },
                  { key: 'whatsapp', label: 'WhatsApp Integration' },
                  { key: 'sms', label: 'SMS Engine' },
                  { key: 'maps', label: 'Google Maps' },
                  { key: 'youtube', label: 'YouTube Player' },
                  { key: 'volume', label: 'Volume Control' },
                  { key: 'brightness', label: 'Brightness' },
                  { key: 'network', label: 'Network Toggles (Wi-Fi/BT)' },
                  { key: 'reminders', label: 'Reminders & Alarms' },
                  { key: 'spotify', label: 'Spotify Music' },
                  { key: 'phone_calls', label: 'Phone Calls' },
                  { key: 'system_info', label: 'System Info' },
                  { key: 'weather', label: 'Weather' },
                  { key: 'location', label: 'Location' },
                  { key: 'app_launcher', label: 'App Launcher' },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-xs"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.enabledTools[item.key] ?? true}
                      onChange={(e) =>
                        updateSettings({
                          enabledTools: {
                            ...settings.enabledTools,
                            [item.key]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-indigo-600 cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ACCORDION 4: Screen Awareness matching Screenshot 3 */}
      <div className="jarvis-card rounded-3xl overflow-hidden transition-all shadow-sm">
        <button
          onClick={() => toggleSection('screen')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
              <Eye className="w-5 h-5" />
            </div>
            <span className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
              Screen Awareness
            </span>
          </div>
          {openSection === 'screen' ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSection === 'screen' && (
          <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
            {/* Continuous monitoring toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  CONTINUOUS MONITORING
                </p>
                <p className="text-[11px] text-slate-500">
                  Allow J.A.R.V.I.S to read and reason about your screen in real-time
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.screenAwarenessEnabled}
                onChange={(e) => updateSettings({ screenAwarenessEnabled: e.target.checked })}
                className="w-5 h-5 accent-teal-600 cursor-pointer"
              />
            </div>

            {/* Adaptive sampling toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  ADAPTIVE SAMPLING
                </p>
                <p className="text-[11px] text-slate-500">
                  Dynamically adjust capturing interval to save battery and network bandwidth
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.adaptiveSampling}
                onChange={(e) => updateSettings({ adaptiveSampling: e.target.checked })}
                className="w-5 h-5 accent-teal-600 cursor-pointer"
              />
            </div>

            {/* Selected Display */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                SELECTED DISPLAY
              </p>
              <p className="text-[11px] text-slate-500">
                ID of the screen display to monitor (Default is 0)
              </p>
              <input
                type="number"
                value={settings.selectedDisplay}
                onChange={(e) => updateSettings({ selectedDisplay: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-mono"
              />
              <button
                onClick={() => {
                  setDisplaySaved(true);
                  setTimeout(() => setDisplaySaved(false), 2000);
                }}
                className="w-full py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-serif font-semibold text-emerald-600"
              >
                {displaySaved ? '✓ Display Saved' : 'Save Display Selection'}
              </button>
            </div>

            {/* JPEG Quality Slider */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">JPEG Compression Quality:</span>
                <span className="font-serif italic font-bold text-teal-600 dark:text-teal-400">
                  {settings.jpegQuality}%
                </span>
              </div>
              <input
                type="range"
                min="40"
                max="100"
                step="5"
                value={settings.jpegQuality}
                onChange={(e) => updateSettings({ jpegQuality: parseInt(e.target.value) })}
                className="w-full accent-teal-600"
              />
              <button
                onClick={() => {
                  setQualitySaved(true);
                  setTimeout(() => setQualitySaved(false), 2000);
                }}
                className="w-full py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-serif font-semibold text-emerald-600"
              >
                {qualitySaved ? '✓ Quality Saved' : 'Save Quality Setting'}
              </button>
            </div>

            {/* Visual Telemetry Box matching Screenshot 3 */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px] font-mono">
              <p className="font-sans font-semibold text-xs text-slate-700 dark:text-slate-300">
                VISUAL TELEMETRY
              </p>
              <div className="grid grid-cols-2 gap-1 text-slate-500 dark:text-slate-400 pt-1">
                <div>Status: <span className="text-emerald-600 dark:text-emerald-400 font-bold">ONLINE</span></div>
                <div>Resolution: <span>1080x2400</span></div>
                <div>Captured FPS: <span>30</span></div>
                <div>Sent FPS: <span>24</span></div>
                <div>Skipped FPS: <span>6</span></div>
                <div>Visual Latency: <span>38 ms</span></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ACCORDION 5: API & Intelligence matching Screenshot 10 */}
      <div className="jarvis-card rounded-3xl overflow-hidden transition-all shadow-sm">
        <button
          onClick={() => toggleSection('api')}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <span className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
              API & Intelligence
            </span>
          </div>
          {openSection === 'api' ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {openSection === 'api' && (
          <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-900/60 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                GOOGLE GEMINI AI & KORE TTS ENGINE
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-200 font-medium">
                Reasoning Model: <span className="font-mono text-indigo-600 dark:text-indigo-400">gemini-3.8-flash</span>
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-200 font-medium">
                Voice TTS Model: <span className="font-mono text-emerald-600 dark:text-emerald-400">gemini-3.8-flash-tts (Kore Female)</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Powers natural Indian female conversational speech in Hindi, Hinglish, and English with expressive intonation, multi-step tool execution, and CameraX scene reasoning.
              </p>
            </div>

            <div className="flex items-center justify-between text-xs py-1">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Wake Word ("Hey J.A.R.V.I.S")
              </span>
              <input
                type="checkbox"
                checked={settings.wakeWordEnabled}
                onChange={(e) => updateSettings({ wakeWordEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600 cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Version Card matching Screenshot 10 */}
      <div className="jarvis-card rounded-3xl p-4 flex items-center justify-between shadow-sm">
        <div>
          <h4 className="font-serif font-bold text-sm text-slate-800 dark:text-slate-100">
            J.A.R.V.I.S Voice Assistant
          </h4>
          <p className="text-[11px] text-slate-400">Powered by Gemini 3.8 Flash</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase font-mono tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            VERSION v2.0
          </span>
        </div>
      </div>

      {/* Android Studio Project Export Action Button */}
      {onOpenAndroidCode && (
        <button
          onClick={onOpenAndroidCode}
          className="w-full py-3.5 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold hover:from-emerald-700 hover:to-teal-700 transition shadow-lg flex items-center justify-center gap-2"
        >
          <Cpu className="w-4 h-4" />
          <span>View / Export Native Android Studio Kotlin Project</span>
        </button>
      )}
    </div>
  );
};
