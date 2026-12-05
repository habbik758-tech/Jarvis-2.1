import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Mic,
  Send,
  Volume2,
  Sparkles,
  Globe,
  ExternalLink,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { useAssistant } from '../../context/AssistantContext';

interface VoiceAssistantModalProps {
  onClose: () => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({ onClose }) => {
  const {
    history,
    sendMessage,
    startVoiceListening,
    stopVoiceListening,
    isListening,
    isContinuousActive,
    liveTranscript,
    isSpeaking,
    stopSpeaking,
    speakText,
    state,
    statusMessage,
    openModal,
    setLatestResearchResult,
  } = useAssistant();

  const [inputVal, setInputVal] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, liveTranscript, state]);

  const handleSend = () => {
    if (inputVal.trim()) {
      sendMessage(inputVal.trim());
      setInputVal('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const suggestions = [
    'Jarvis, aaj ki news batao',
    'Odisha ki latest news batao',
    'India ki latest news batao',
    'Technology news batao',
    'World news batao',
    'Quantum AI par full research karo',
    'Hey Jarvis',
    'Byy Jarvis',
    'Torch on karo',
    'Rahul ko phone lagao',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#030b12] border border-cyan-400/50 shrink-0 shadow-sm">
              <video
                src="/assets/aistudio/VID-20261205-WA0001_73a6acf4.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                J.A.R.V.I.S Assistant
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {statusMessage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                onClose();
                openModal('research');
              }}
              className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold flex items-center gap-1 hover:bg-emerald-100 transition"
              title="Open Live Google Search & Deep Research Hub"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Research Hub</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Character Video Stage */}
        <div
          className={`relative w-full h-36 bg-[#030b12] border-b border-slate-200/60 dark:border-slate-800 overflow-hidden shrink-0 transition-all ${
            isSpeaking
              ? 'ring-2 ring-inset ring-emerald-400/60'
              : isListening || isContinuousActive
              ? 'ring-2 ring-inset ring-cyan-400/60'
              : ''
          }`}
        >
          <video
            src="/assets/aistudio/VID-20261205-WA0001_73a6acf4.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Conversation Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/30 dark:bg-slate-950/20">
          {history.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-bl-none'
                }`}
              >
                {/* Live Google Search Grounded Badge */}
                {msg.groundingInfo && (
                  <div className="mb-2 pb-1.5 border-b border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      {msg.groundingInfo.isLiveGrounded
                        ? 'LIVE GOOGLE SEARCH GROUNDED'
                        : 'GENERAL KNOWLEDGE'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {msg.groundingInfo.lastUpdated}
                    </span>
                  </div>
                )}

                <p className="whitespace-pre-wrap">{msg.content}</p>

                {/* Detailed explanation preview if deep research */}
                {msg.groundingInfo?.detailedExplanation &&
                  msg.groundingInfo.detailedExplanation !== msg.content && (
                    <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-44 overflow-y-auto">
                      {msg.groundingInfo.detailedExplanation}
                    </div>
                  )}

                {/* Verified Source Links inside Chat */}
                {msg.groundingInfo?.sources && msg.groundingInfo.sources.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/70 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <span>Verified Sources ({msg.groundingInfo.sources.length})</span>
                      <button
                        onClick={() => {
                          setLatestResearchResult(msg.groundingInfo || null);
                          onClose();
                          openModal('research');
                        }}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-sans normal-case"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>Full Research View</span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      {msg.groundingInfo.sources.slice(0, 4).map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-2 rounded-xl bg-slate-50 dark:bg-slate-900/90 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/50 border border-slate-200/70 dark:border-slate-700/70 text-[11px] transition"
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                            <span className="truncate">{src.source || 'Live Web'}</span>
                            <span className="text-slate-400 shrink-0 flex items-center gap-0.5">
                              {src.publishedAt} <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {src.title}
                          </p>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Follow-up Questions */}
                {msg.groundingInfo?.relatedQuestions &&
                  msg.groundingInfo.relatedQuestions.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap gap-1">
                      {msg.groundingInfo.relatedQuestions.slice(0, 3).map((rq, rIdx) => (
                        <button
                          key={rIdx}
                          onClick={() => sendMessage(rq)}
                          className="text-[10px] px-2.5 py-1 rounded-full bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800 hover:bg-indigo-100 transition text-left"
                        >
                          ↳ {rq}
                        </button>
                      ))}
                    </div>
                  )}

                {/* Tool Badges */}
                {msg.toolsExecuted && msg.toolsExecuted.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap gap-1">
                    {msg.toolsExecuted.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 font-mono"
                      >
                        ⚡ {t.name}: {t.result || 'executed'}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* TTS Audio button for assistant */}
              {msg.role === 'assistant' && (
                <button
                  onClick={() => speakText(msg.content)}
                  className="mt-1 text-[11px] text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition px-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Replay voice
                </button>
              )}
            </div>
          ))}

          {/* Live speech transcription / thinking indicator */}
          {isListening && liveTranscript && (
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl px-4 py-2 bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-300/40 text-xs italic animate-pulse">
                {liveTranscript}...
              </div>
            </div>
          )}

          {state === 'processing' && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 italic py-1">
              <Sparkles className="w-4 h-4 text-indigo-500 animate-spin" />
              J.A.R.V.I.S live web & intelligence check kar rahi hai...
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-3 py-1.5 border-t border-slate-100 dark:border-slate-800 flex gap-1.5 overflow-x-auto text-[11px]">
          {suggestions.map((s, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(s)}
              className="px-2.5 py-1 rounded-full whitespace-nowrap bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 transition"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <button
            onClick={isContinuousActive || isListening ? stopVoiceListening : startVoiceListening}
            className={`p-3 rounded-full transition shadow-md ${
              isContinuousActive || isListening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-200'
            }`}
            title={isContinuousActive || isListening ? 'Stop continuous mode (Byy Jarvis)' : 'Start continuous mode (Hey Jarvis)'}
          >
            <Mic className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message J.A.R.V.I.S in Hinglish / Hindi...`}
            className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-indigo-500 text-xs sm:text-sm text-slate-800 dark:text-slate-100 outline-none transition"
          />

          <button
            onClick={handleSend}
            disabled={!inputVal.trim()}
            className="p-3 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
