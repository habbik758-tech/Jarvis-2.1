import React from 'react';
import {
  MapPin,
  Calendar,
  Battery,
  HardDrive,
  Cpu,
  Eye,
  MessageSquare,
  Sparkles,
  RefreshCw,
  Zap,
  Globe,
} from 'lucide-react';
import { useAssistant } from '../context/AssistantContext';
import { VoiceOrb } from '../components/VoiceOrb';

interface HomeScreenProps {
  onOpenVoiceModal: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onOpenVoiceModal }) => {
  const {
    batteryLevel,
    isCharging,
    locationInfo,
    refreshLocation,
    openModal,
    settings,
  } = useAssistant();

  // Current Day & Date formatted
  const today = new Date();
  const dayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const dayNumber = today.toLocaleDateString('en-US', { day: '2-digit' });

  return (
    <div className="space-y-6 pb-20 max-w-lg mx-auto px-4">
      {/* Central Glowing Voice Orb */}
      <VoiceOrb onTapQuickInput={onOpenVoiceModal} />

      {/* SECTION 1: STHAANA EVM KAALENDARA (Location & Calendar) */}
      <div className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 font-sans px-1">
          STHAANA EVM KAALENDARA
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Location Card */}
          <div className="sm:col-span-2 jarvis-card rounded-3xl p-4 flex items-center justify-between transition-all hover:shadow-lg">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <MapPin className="w-3.5 h-3.5" />
                <span>CURRENT LOCATION</span>
              </div>
              <h4 className="text-xl font-serif font-bold text-slate-800 dark:text-slate-100">
                {locationInfo.city || 'Location unavailable'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>{locationInfo.state}</span>
                <span className="text-indigo-500 font-medium">• {locationInfo.temp}</span>
                <span>• {locationInfo.condition}</span>
              </p>
            </div>

            <button
              onClick={refreshLocation}
              title="Refresh GPS"
              className="p-2.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Today Date Card */}
          <div className="jarvis-card rounded-3xl p-4 flex items-center justify-between sm:flex-col sm:justify-center sm:text-center transition-all hover:shadow-lg">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 sm:mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>TODAY</span>
            </div>

            <div className="flex items-center gap-2 sm:flex-col sm:gap-0">
              <span className="text-xs font-serif italic text-indigo-600 dark:text-indigo-400">
                {dayName}
              </span>
              <span className="text-2xl sm:text-3xl font-serif font-bold text-slate-800 dark:text-slate-100 bg-indigo-50 dark:bg-indigo-950/70 px-2.5 py-0.5 rounded-2xl border border-indigo-200/50 dark:border-indigo-800/60">
                {dayNumber}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: PRANAALEE (System Statistics: Battery, RAM, Storage) */}
      <div className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 font-sans px-1">
          PRANAALEE
        </h3>

        <div className="jarvis-card rounded-3xl p-4">
          <div className="grid grid-cols-3 gap-3 text-center divide-x divide-slate-200/60 dark:divide-slate-800">
            {/* Battery */}
            <div className="space-y-1.5 px-2">
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Battery</p>
              <p className="text-lg font-serif font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1">
                {batteryLevel}%
              </p>
              <div className="w-full bg-slate-200/70 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${batteryLevel}%` }}
                />
              </div>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-0.5">
                <Zap className="w-3 h-3" />
                {isCharging ? 'chaarji\'ga' : 'battery ok'}
              </p>
            </div>

            {/* RAM */}
            <div className="space-y-1.5 px-2">
              <p className="text-[11px] text-slate-400 dark:text-slate-500">RAM</p>
              <p className="text-lg font-serif font-bold text-slate-800 dark:text-slate-100">
                2 GB
              </p>
              <div className="w-full bg-slate-200/70 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full w-[35%] rounded-full" />
              </div>
              <p className="text-[10px] text-slate-400">8 GB Max</p>
            </div>

            {/* Storage */}
            <div className="space-y-1.5 px-2">
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Storage</p>
              <p className="text-lg font-serif font-bold text-slate-800 dark:text-slate-100">
                27 GB
              </p>
              <div className="w-full bg-slate-200/70 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full w-[55%] rounded-full" />
              </div>
              <p className="text-[10px] text-slate-400">47 GB Max</p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: SAHAAYAKA KRIYAAEÑ (Quick Actions matching Screenshot 4) */}
      <div className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 font-sans px-1">
          SAHAAYAKA KRIYAAEÑ
        </h3>

        <div className="jarvis-card rounded-3xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-md">
          {/* Action 0: Live Google Search, News & Deep Research */}
          <button
            onClick={() => openModal('research', { tab: 'search' })}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/60 group-hover:scale-105 transition">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <span>live google search & research</span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                    LIVE
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  Google Search Grounding, Live India/Odisha News & Deep Research
                </p>
              </div>
            </div>
            <span className="text-slate-400 group-hover:translate-x-1 transition text-sm">›</span>
          </button>

          {/* Action 1: Smart Antardrishti (Vision) */}
          <button
            onClick={() => openModal('camera')}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/60 group-hover:scale-105 transition">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
                  smaarta antardrishti
                </h4>
                <p className="text-[11px] text-slate-400">
                  Real-time CameraX and visual intelligence
                </p>
              </div>
            </div>
            <span className="text-slate-400 group-hover:translate-x-1 transition text-sm">›</span>
          </button>

          {/* Action 2: Voice Chat Session */}
          <button
            onClick={onOpenVoiceModal}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 border border-pink-200/50 dark:border-pink-800/60 group-hover:scale-105 transition">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100">
                  vaartalaapa satra
                </h4>
                <p className="text-[11px] text-slate-400">
                  Interactive voice and natural Hindi conversation
                </p>
              </div>
            </div>
            <span className="text-slate-400 group-hover:translate-x-1 transition text-sm">›</span>
          </button>
        </div>
      </div>
    </div>
  );
};
