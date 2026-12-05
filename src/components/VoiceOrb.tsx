import React from 'react';
import { Power, Mic, Loader2, Volume2 } from 'lucide-react';
import { useAssistant } from '../context/AssistantContext';

interface VoiceOrbProps {
  onTapQuickInput?: () => void;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({ onTapQuickInput }) => {
  const {
    state,
    startVoiceListening,
    stopVoiceListening,
    isListening,
    isContinuousActive,
    liveTranscript,
    isSpeaking,
    stopSpeaking,
  } = useAssistant();

  const handleOrbClick = () => {
    if (isContinuousActive || isListening) {
      stopSpeaking();
      stopVoiceListening();
    } else if (isSpeaking) {
      stopSpeaking();
    } else {
      startVoiceListening();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center my-6 text-center select-none">
      {/* Character Video Stage & Pulsing Glow */}
      <div className="relative flex items-center justify-center w-full max-w-[330px] sm:max-w-[360px]">
        {/* Animated aura glow when active */}
        {(isContinuousActive || isListening || isSpeaking || state === 'processing') && (
          <div
            className={`absolute -inset-2 rounded-[2rem] blur-xl opacity-60 pointer-events-none transition-all duration-500 ${
              isListening || isContinuousActive
                ? 'bg-cyan-400/50 animate-pulse'
                : isSpeaking
                ? 'bg-emerald-400/50 animate-pulse'
                : 'bg-indigo-400/50 animate-pulse'
            }`}
          />
        )}

        {/* Interactive Character Video Button */}
        <button
          type="button"
          onClick={handleOrbClick}
          aria-label="Voice Activation"
          className={`relative z-10 w-full aspect-video rounded-3xl overflow-hidden bg-[#030b12] transition-all duration-500 shadow-2xl active:scale-[0.98] group ${
            isListening || isContinuousActive
              ? 'ring-4 ring-cyan-400/80 shadow-cyan-500/40 scale-[1.02]'
              : isSpeaking
              ? 'ring-4 ring-emerald-400/80 shadow-emerald-500/40 scale-[1.02]'
              : state === 'processing'
              ? 'ring-4 ring-indigo-400/80 shadow-indigo-500/40'
              : 'ring-2 ring-cyan-500/30 hover:ring-cyan-400/60 shadow-[0_20px_45px_-15px_rgba(6,182,212,0.35)]'
          }`}
        >
          <video
            src="/assets/aistudio/VID-20261205-WA0001_73a6acf4.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-cover pointer-events-none"
          />

          {/* Subtle state badge in bottom-right corner without obstructing character */}
          <span
            className={`absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
              isListening || isContinuousActive
                ? 'bg-cyan-500/80 border-cyan-300 text-white'
                : isSpeaking
                ? 'bg-emerald-500/80 border-emerald-300 text-white'
                : state === 'processing'
                ? 'bg-indigo-500/80 border-indigo-300 text-white'
                : 'bg-slate-900/65 border-cyan-400/40 text-cyan-200 group-hover:bg-cyan-600/80'
            }`}
          >
            {state === 'processing' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isSpeaking ? (
              <Volume2 className="w-4 h-4 animate-pulse" />
            ) : isListening || isContinuousActive ? (
              <Mic className="w-4 h-4 animate-bounce" />
            ) : (
              <Power className="w-4 h-4" />
            )}
          </span>
        </button>
      </div>

      {/* Title & Pill Badge matching Screenshot 4 */}
      <div className="mt-5 space-y-1.5">
        <h2 className="text-xl font-serif font-semibold tracking-wide text-slate-800 dark:text-slate-100">
          J.A.R.V.I.S Voice Assistant
        </h2>

        {/* Animated wave bars during listening / speaking */}
        {(isContinuousActive || isListening || isSpeaking) && (
          <div className="flex items-center justify-center gap-1 h-8 my-1">
            <span className="w-1 bg-indigo-500 rounded-full animate-wave-bar" style={{ animationDelay: '0ms' }} />
            <span className="w-1 bg-indigo-500 rounded-full animate-wave-bar" style={{ animationDelay: '150ms' }} />
            <span className="w-1 bg-indigo-500 rounded-full animate-wave-bar" style={{ animationDelay: '300ms' }} />
            <span className="w-1 bg-indigo-500 rounded-full animate-wave-bar" style={{ animationDelay: '450ms' }} />
            <span className="w-1 bg-indigo-500 rounded-full animate-wave-bar" style={{ animationDelay: '200ms' }} />
            <span className="w-1 bg-indigo-500 rounded-full animate-wave-bar" style={{ animationDelay: '350ms' }} />
          </div>
        )}

        {liveTranscript && (
          <p className="text-xs italic text-indigo-600 dark:text-indigo-400 px-4">
            "{liveTranscript}"
          </p>
        )}

        <div className="flex items-center justify-center">
          <span
            className={`text-[11px] font-sans px-3 py-0.5 rounded-full border ${
              isContinuousActive
                ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 font-semibold'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300/60 dark:border-slate-700'
            }`}
          >
            {isContinuousActive ? '● CONTINUOUS LIVE MODE ON' : '• sanskaran 2.0 •'}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
          {isContinuousActive ? (
            <span className="text-indigo-600 dark:text-indigo-400 font-medium">
              Lagatar baat chalu hai • Band karne ke liye <span className="font-bold">"Byy J.A.R.V.I.S"</span> bolein
            </span>
          ) : isSpeaking ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              Speaking (Kore Voice)... (Tap orb to stop)
            </span>
          ) : (
            <>
              Activate karne ke liye <span className="font-semibold text-slate-700 dark:text-slate-300">"Hey J.A.R.V.I.S"</span> bolein ya Orb tap karein
            </>
          )}
        </p>
      </div>

      {/* Quick Input Pill matching Screenshot 4 */}
      <button
        onClick={onTapQuickInput}
        className="mt-4 px-6 py-2.5 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700/80 shadow-md text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition flex items-center gap-2 group"
      >
        <span className="w-2 h-2 rounded-full bg-indigo-500 group-hover:animate-ping" />
        <span className="font-serif italic">shuru karne ke liye type karein...</span>
      </button>
    </div>
  );
};
