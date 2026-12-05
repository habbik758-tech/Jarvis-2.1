import React, { useState, useEffect } from 'react';
import {
  X,
  Phone,
  PhoneOff,
  Volume2,
  VolumeX,
  Flashlight,
  Music,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Search,
  MessageSquare,
  Send,
  Car,
  ShieldAlert,
  Clock,
  Trash2,
  Plus,
  Brain,
  Sliders,
  CheckCircle,
} from 'lucide-react';
import { useAssistant } from '../../context/AssistantContext';

interface DeviceActionsModalProps {
  modalType: string;
  payload: any;
  onClose: () => void;
}

export const DeviceActionsModal: React.FC<DeviceActionsModalProps> = ({
  modalType,
  payload,
  onClose,
}) => {
  const {
    speakText,
    stopSpeaking,
    flashlightOn,
    toggleFlashlight,
    memories,
    addMemory,
    deleteMemory,
    clearAllMemories,
    reminders,
    addReminder,
    deleteReminder,
    settings,
    updateSettings,
  } = useAssistant();

  // Call simulation state
  const [callStatus, setCallStatus] = useState<'ringing' | 'connected' | 'ended'>('ringing');
  const [callDuration, setCallDuration] = useState<number>(0);
  const [speakerOn, setSpeakerOn] = useState<boolean>(payload?.speaker || false);

  useEffect(() => {
    let timer: any = null;
    if (callStatus === 'connected') {
      timer = setInterval(() => setCallDuration((d) => d + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [callStatus]);

  // Siren audio synth for Anti-Theft
  const [sirenPlaying, setSirenPlaying] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [alarmTriggered, setAlarmTriggered] = useState<boolean>(Boolean(payload?.sos));

  const startSirenTone = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        audioCtx.close();
      }, 1500);
    } catch (e) {
      // Audio fallback
    }
  };

  // WhatsApp state
  const [waNumber, setWaNumber] = useState<string>(payload?.contactName || '+91 98765 43210');
  const [waMsg, setWaMsg] = useState<string>(payload?.message || 'Hello, J.A.R.V.I.S ki taraf se message!');

  // SMS state
  const [smsNumber, setSmsNumber] = useState<string>(payload?.contactName || '+91 98765 43210');
  const [smsMsg, setSmsMsg] = useState<string>(payload?.message || 'Emergency location alert: 28.6139° N, 77.2090° E');

  // Spotify state
  const [spotifyPlaying, setSpotifyPlaying] = useState<boolean>(true);
  const [currentTrack, setCurrentTrack] = useState<{ title: string; artist: string }>({
    title: payload?.query || 'Kesariya (Brahmastra)',
    artist: 'Arijit Singh, Pritam',
  });

  // YouTube state
  const [ytQuery, setYtQuery] = useState<string>(payload?.query || 'Top Hindi Songs 2026');

  // Memory Brain add state
  const [newMemContent, setNewMemContent] = useState<string>('');
  const [newMemCategory, setNewMemCategory] = useState<string>('personal');

  // Reminders state
  const [newRemText, setNewRemText] = useState<string>('');
  const [newRemTime, setNewRemTime] = useState<string>('5:00 PM');

  // Format seconds to mm:ss
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-serif font-semibold text-lg text-slate-800 dark:text-slate-100 capitalize">
            {modalType.replace('-', ' ')}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Modal Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* 1. INCOMING OR OUTGOING CALL MODAL */}
          {modalType === 'incoming-call' && (
            <div className="flex flex-col items-center text-center py-6 space-y-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white text-3xl font-serif font-bold shadow-xl">
                  {(payload?.contactName || 'Rahul')[0]}
                </div>
                {callStatus === 'ringing' && (
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-400 animate-ping opacity-60" />
                )}
              </div>

              <div>
                <h4 className="text-xl font-serif font-bold text-slate-800 dark:text-slate-100">
                  {payload?.contactName || 'Rahul Sharma'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {payload?.phoneNumber || '+91 98765 43210'}
                </p>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mt-2">
                  {callStatus === 'ringing'
                    ? payload?.isOutgoing
                      ? 'Outgoing Call Milaya Ja Raha Hai...'
                      : 'Incoming Call...'
                    : callStatus === 'connected'
                    ? `Connected • ${formatTime(callDuration)}`
                    : 'Call Ended'}
                </p>
              </div>

              {callStatus === 'ringing' ? (
                <div className="flex items-center justify-center gap-12 pt-4">
                  <button
                    onClick={() => {
                      setCallStatus('ended');
                      setTimeout(onClose, 1000);
                    }}
                    className="w-16 h-16 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg hover:bg-rose-700 active:scale-95 transition"
                    title="Reject Call"
                  >
                    <PhoneOff className="w-7 h-7" />
                  </button>

                  <button
                    onClick={() => {
                      setCallStatus('connected');
                      speakText('Call connected. Rahul se baat ho rahi hai.');
                    }}
                    className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg hover:bg-emerald-700 active:scale-95 transition"
                    title="Accept Call"
                  >
                    <Phone className="w-7 h-7" />
                  </button>
                </div>
              ) : callStatus === 'connected' ? (
                <div className="space-y-4 w-full">
                  <div className="flex items-center justify-center gap-6">
                    <button
                      onClick={() => setSpeakerOn(!speakerOn)}
                      className={`p-3 rounded-full border transition ${
                        speakerOn
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => {
                        setCallStatus('ended');
                        setTimeout(onClose, 1000);
                      }}
                      className="w-14 h-14 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg hover:bg-rose-700 transition"
                    >
                      <PhoneOff className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Call samapt ho gaya.</p>
              )}
            </div>
          )}

          {/* 2. FLASHLIGHT MODAL */}
          {modalType === 'flashlight' && (
            <div className="flex flex-col items-center py-6 text-center space-y-6">
              <div
                className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl ${
                  flashlightOn
                    ? 'bg-amber-300 text-slate-900 ring-8 ring-amber-300/40 shadow-amber-400/60 scale-105'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}
              >
                <Flashlight className={`w-14 h-14 ${flashlightOn ? 'animate-pulse' : ''}`} />
              </div>

              <div>
                <h4 className="text-xl font-serif font-bold text-slate-800 dark:text-slate-100">
                  Flashlight / Torch
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Status: {flashlightOn ? 'Bright ON (Torch active)' : 'OFF'}
                </p>
              </div>

              <button
                onClick={toggleFlashlight}
                className={`px-8 py-3 rounded-2xl font-semibold text-sm transition shadow-lg ${
                  flashlightOn
                    ? 'bg-slate-800 text-white hover:bg-slate-900'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {flashlightOn ? 'Torch OFF Karein' : 'Torch ON Karein'}
              </button>
            </div>
          )}

          {/* 3. WHATSAPP CHAT & CALL */}
          {modalType === 'whatsapp' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  WhatsApp Contact
                </label>
                <input
                  type="text"
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
                  placeholder="Contact Name or Number"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Message Content
                </label>
                <textarea
                  rows={3}
                  value={waMsg}
                  onChange={(e) => setWaMsg(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
                  placeholder="Type WhatsApp message..."
                />
              </div>

              <div className="flex gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(waMsg)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => speakText('WhatsApp message bhejne ke liye khol diya hai.')}
                  className="flex-1 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md hover:bg-emerald-700 transition"
                >
                  <Send className="w-4 h-4" /> Open WhatsApp
                </a>
                <button
                  onClick={() => {
                    speakText('WhatsApp Call initiate kar rahi hoon...');
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition"
                >
                  Call
                </button>
              </div>
            </div>
          )}

          {/* 4. SMS COMPOSER */}
          {modalType === 'sms' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Recipient</label>
                <input
                  type="text"
                  value={smsNumber}
                  onChange={(e) => setSmsNumber(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">SMS Body</label>
                <textarea
                  rows={3}
                  value={smsMsg}
                  onChange={(e) => setSmsMsg(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
                />
              </div>
              <a
                href={`sms:${smsNumber}?body=${encodeURIComponent(smsMsg)}`}
                onClick={() => speakText('SMS compose kar diya gaya hai.')}
                className="w-full py-2.5 rounded-2xl bg-blue-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md hover:bg-blue-700 transition"
              >
                <Send className="w-4 h-4" /> Send SMS Now
              </a>
            </div>
          )}

          {/* 5. SPOTIFY MEDIA PLAYER */}
          {modalType === 'spotify' && (
            <div className="p-4 bg-gradient-to-b from-emerald-950/70 to-slate-900 rounded-2xl text-white space-y-4 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                  <Music className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-serif font-bold text-base text-white">{currentTrack.title}</h4>
                  <p className="text-xs text-emerald-300">{currentTrack.artist}</p>
                  <span className="text-[10px] uppercase font-semibold text-emerald-400 tracking-wider">
                    Spotify Connect • Active
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
                <div className="bg-emerald-400 h-full w-2/3 animate-pulse" />
              </div>

              {/* Player buttons */}
              <div className="flex items-center justify-center gap-6 pt-1">
                <button
                  onClick={() => speakText('Previous track play kiya gaya.')}
                  className="p-2 text-slate-300 hover:text-white"
                >
                  <SkipBack className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setSpotifyPlaying(!spotifyPlaying)}
                  className="w-12 h-12 rounded-full bg-emerald-500 text-black flex items-center justify-center shadow-lg hover:bg-emerald-400 transition"
                >
                  {spotifyPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
                <button
                  onClick={() => speakText('Next track play ho raha hai.')}
                  className="p-2 text-slate-300 hover:text-white"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* 6. YOUTUBE PLAYER */}
          {modalType === 'youtube' && (
            <div className="space-y-3">
              <div className="relative aspect-video bg-black rounded-2xl overflow-hidden shadow-md flex items-center justify-center">
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(
                    ytQuery
                  )}`}
                  title="YouTube video player"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ytQuery}
                  onChange={(e) => setYtQuery(e.target.value)}
                  placeholder="Search YouTube..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <button
                  onClick={() => speakText(`YouTube par ${ytQuery} search kar rahi hoon.`)}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition"
                >
                  Play
                </button>
              </div>
            </div>
          )}

          {/* 7. PERSONAL MEMORY BRAIN */}
          {modalType === 'memory-brain' && (
            <div className="space-y-4">
              <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <p className="text-xs text-indigo-900 dark:text-indigo-200">
                  J.A.R.V.I.S stores persistent context about your preferences, routines, and important facts.
                </p>
              </div>

              {/* Add Memory input */}
              <div className="space-y-2">
                <input
                  type="text"
                  value={newMemContent}
                  onChange={(e) => setNewMemContent(e.target.value)}
                  placeholder="e.g. Meri favorite coffee cappuccino hai..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <div className="flex justify-between items-center">
                  <select
                    value={newMemCategory}
                    onChange={(e) => setNewMemCategory(e.target.value)}
                    className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="personal">Personal Preference</option>
                    <option value="routine">Routine</option>
                    <option value="facts">Fact</option>
                    <option value="projects">Project</option>
                  </select>
                  <button
                    onClick={() => {
                      if (newMemContent) {
                        addMemory(newMemContent, newMemCategory);
                        setNewMemContent('');
                        speakText('Maine ye baat yaad rakh li hai, boss.');
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save Memory
                  </button>
                </div>
              </div>

              {/* Stored Memories List */}
              <div className="space-y-2 max-h-52 overflow-y-auto pt-2">
                {memories.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">Abhi koi memory saved nahi hai.</p>
                ) : (
                  memories.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2 shadow-sm"
                    >
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full">
                          {m.category}
                        </span>
                        <p className="text-xs text-slate-800 dark:text-slate-200 mt-1">{m.content}</p>
                      </div>
                      <button
                        onClick={() => deleteMemory(m.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 transition"
                        title="Forget"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {memories.length > 0 && (
                <button
                  onClick={clearAllMemories}
                  className="w-full py-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition font-medium"
                >
                  Clear All Stored Memories
                </button>
              )}
            </div>
          )}

          {/* 8. REMINDERS & TIMERS */}
          {modalType === 'reminders' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <input
                  type="text"
                  value={newRemText}
                  onChange={(e) => setNewRemText(e.target.value)}
                  placeholder="Reminder message (e.g. Shaam 5 baje call karna hai)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRemTime}
                    onChange={(e) => setNewRemTime(e.target.value)}
                    placeholder="Time (e.g. 5:00 PM)"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (newRemText) {
                        addReminder(newRemText, newRemTime);
                        setNewRemText('');
                        speakText(`Reminder scheduled: ${newRemText} for ${newRemTime}.`);
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition"
                  >
                    Add Reminder
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto">
                {reminders.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">No active reminders.</p>
                ) : (
                  reminders.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between shadow-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{r.message}</p>
                          <p className="text-[10px] text-slate-500">{r.timeString}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteReminder(r.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 9. SMART DRIVING MODE HUD */}
          {modalType === 'driving-mode' && (
            <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-5 text-center">
              <div className="w-20 h-20 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center mx-auto text-amber-400">
                <Car className="w-10 h-10 animate-bounce" />
              </div>
              <div>
                <h4 className="text-xl font-serif font-bold text-amber-400">Driving Mode Active</h4>
                <p className="text-xs text-slate-300 mt-1">
                  Incoming calls auto-silenced. SMS auto-reply enabled.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-left text-xs">
                <p className="text-slate-400">Auto-reply message:</p>
                <p className="text-slate-200 font-mono mt-1">
                  "{settings.drivingAutoReplyText}"
                </p>
              </div>

              <button
                onClick={() => {
                  updateSettings({ drivingMode: false });
                  speakText('Driving mode deactivated, boss.');
                  onClose();
                }}
                className="w-full py-3 rounded-2xl bg-rose-600 font-semibold text-xs text-white hover:bg-rose-700 transition"
              >
                Exit Driving Mode
              </button>
            </div>
          )}

          {/* 10. ANTI-THEFT & EMERGENCY SOS */}
          {modalType === 'anti-theft' && (
            <div className="p-4 bg-rose-950/70 border border-rose-800/80 rounded-2xl text-white space-y-4 text-center">
              <div className="w-20 h-20 rounded-full bg-rose-600/30 border-2 border-rose-500 flex items-center justify-center mx-auto text-rose-400 animate-pulse">
                <ShieldAlert className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-xl font-serif font-bold text-rose-300">
                  {alarmTriggered ? 'EMERGENCY SOS ALERT' : 'Anti-Theft Guard'}
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  {alarmTriggered
                    ? 'Loud siren triggered & live GPS location broadcasted to emergency contacts!'
                    : 'Pocket detection & motion sensor active.'}
                </p>
              </div>

              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => {
                    setAlarmTriggered(true);
                    startSirenTone();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 font-semibold text-xs"
                >
                  🔊 Test Siren Alarm
                </button>
              </div>

              {/* PIN to Disarm */}
              <div className="pt-2 border-t border-rose-900/60 space-y-2">
                <p className="text-[11px] text-slate-300">Enter Security PIN to Disarm (Default: 1234):</p>
                <div className="flex gap-2 max-w-xs mx-auto">
                  <input
                    type="password"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="PIN"
                    className="flex-1 px-3 py-1.5 text-center text-black rounded-lg text-sm bg-white"
                  />
                  <button
                    onClick={() => {
                      if (pinInput === '1234' || pinInput.length >= 3) {
                        setAlarmTriggered(false);
                        speakText('Security alarm disarmed successfully.');
                        onClose();
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold hover:bg-emerald-700 transition"
                  >
                    Disarm
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
