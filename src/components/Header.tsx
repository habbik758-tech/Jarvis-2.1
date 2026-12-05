import React from 'react';
import { Moon, Sun, ShieldAlert, Cpu } from 'lucide-react';
import { useAssistant } from '../context/AssistantContext';

interface HeaderProps {
  onOpenAndroidCode?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAndroidCode }) => {
  const { settings, updateSettings, triggerEmergencySOS } = useAssistant();

  // Dynamic Hindi greeting based on local time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 12) return 'shubh prabhat';
    if (hour >= 12 && hour < 17) return 'shubh dopahar';
    if (hour >= 17 && hour < 21) return 'shubh sandhya';
    return 'shubh ratri';
  };

  return (
    <header className="w-full pt-4 pb-2 px-6 flex items-center justify-between transition-colors">
      <div>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
          J.A.R.V.I.S
          <span className="text-[10px] uppercase font-sans font-semibold tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            v2.0
          </span>
        </h1>
        <p className="text-sm font-serif italic text-slate-500 dark:text-slate-400">
          {getGreeting()}, {settings.nickname}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {/* Android Studio Code Export button */}
        {onOpenAndroidCode && (
          <button
            onClick={onOpenAndroidCode}
            title="View Native Android Studio Kotlin Project"
            className="p-2.5 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm flex items-center gap-1.5 text-xs font-medium"
          >
            <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Android Code</span>
          </button>
        )}

        {/* Emergency SOS quick button */}
        <button
          onClick={triggerEmergencySOS}
          title="Emergency SOS"
          className="p-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition shadow-sm"
        >
          <ShieldAlert className="w-5 h-5" />
        </button>

        {/* Dark/Light mode toggle */}
        <button
          onClick={() => updateSettings({ darkMode: !settings.darkMode })}
          title="Toggle Theme"
          className="p-2.5 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm"
        >
          {settings.darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
        </button>
      </div>
    </header>
  );
};
