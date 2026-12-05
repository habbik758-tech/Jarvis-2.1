import React from 'react';
import { History, Volume2, Trash2, ArrowRight } from 'lucide-react';
import { useAssistant } from '../context/AssistantContext';

interface HistoryScreenProps {
  onOpenVoiceModal: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ onOpenVoiceModal }) => {
  const { history, clearHistory, speakText, startVoiceListening } = useAssistant();

  return (
    <div className="space-y-6 pb-24 max-w-lg mx-auto px-4 pt-2">
      {/* Header matching Screenshot 6 */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-400 font-sans">
            HISTORY
          </p>
          <h2 className="text-3xl font-serif font-bold text-slate-800 dark:text-slate-100">
            baata chita
          </h2>
        </div>

        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 transition shadow-sm text-xs flex items-center gap-1.5"
            title="Clear All History"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        )}
      </div>

      {/* Empty State matching Screenshot 6 */}
      {history.length === 0 ? (
        <div className="min-h-[50vh] flex flex-col items-center justify-center text-center space-y-4 px-6">
          <div className="w-20 h-20 rounded-full border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-850 flex items-center justify-center text-slate-400 shadow-sm">
            <History className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-serif font-semibold text-slate-700 dark:text-slate-200">
              abhee taka koee baatacheeta naheen
            </h3>
            <p className="text-xs text-slate-400">
              aarambh karane ke lie "Hello J.A.R.V.I.S" kahein
            </p>
          </div>

          <button
            onClick={startVoiceListening}
            className="mt-2 px-5 py-2 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-serif italic hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 transition flex items-center gap-2"
          >
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            <span>• Voice input ka wait hai •</span>
          </button>
        </div>
      ) : (
        /* Conversation History Timeline */
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-3xl transition-all shadow-sm ${
                item.role === 'user'
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 ml-4'
                  : 'jarvis-card mr-4'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                <span className="font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-sans">
                  {item.role === 'user' ? 'Aap (User)' : 'J.A.R.V.I.S'}
                </span>
                <span>{item.timestamp}</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans">
                {item.content}
              </p>

              {/* Tool Execution Tags */}
              {item.toolsExecuted && item.toolsExecuted.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                  {item.toolsExecuted.map((t, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-700"
                    >
                      ⚡ {t.name}: {t.result}
                    </span>
                  ))}
                </div>
              )}

              {/* Audio Listen Button */}
              {item.role === 'assistant' && (
                <div className="mt-2.5 flex justify-end">
                  <button
                    onClick={() => speakText(item.content)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Suniye
                  </button>
                </div>
              )}
            </div>
          ))}

          {/* Quick Voice Prompt button at bottom */}
          <button
            onClick={onOpenVoiceModal}
            className="w-full mt-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-sm"
          >
            <span>Nayi Baat Cheet Shuru Karein</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
