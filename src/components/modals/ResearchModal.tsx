import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Globe,
  Newspaper,
  BookOpen,
  Volume2,
  VolumeX,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Layers,
  HelpCircle,
  ShieldCheck,
  WifiOff,
  Mic,
} from 'lucide-react';
import { useAssistant } from '../../context/AssistantContext';
import { GroundingInfo, NewsArticle } from '../../types';

interface ResearchModalProps {
  onClose: () => void;
  initialTab?: 'search' | 'news' | 'deep_research';
  initialQuery?: string;
  initialCategory?: string;
}

const NEWS_CATEGORIES = [
  { id: 'India', label: '🇮🇳 India', query: 'India ki latest news batao' },
  { id: 'Odisha', label: '🏛️ Odisha & Local', query: 'Odisha ki latest news batao' },
  { id: 'World', label: '🌍 World', query: 'World news batao' },
  { id: 'Technology', label: '💻 Technology', query: 'Technology news batao' },
  { id: 'Science', label: '🔬 Science', query: 'Science news batao' },
  { id: 'Education', label: '🎓 Education', query: 'Education news batao' },
  { id: 'Business', label: '📈 Business', query: 'Business news batao' },
  { id: 'Sports', label: '🏏 Sports', query: 'Sports news batao' },
];

const QUICK_RESEARCH_PROMPTS = [
  { label: '🇮🇳 India Latest News', mode: 'news' as const, category: 'India', query: 'India ki latest news batao' },
  { label: '🏛️ Odisha Latest News', mode: 'news' as const, category: 'Odisha', query: 'Odisha ki latest news batao' },
  { label: '🔬 Deep Research: Quantum Computing & AI', mode: 'deep_research' as const, query: 'Quantum Computing aur AI par full research karo' },
  { label: '🚀 ISRO Latest Space Missions', mode: 'deep_research' as const, query: 'ISRO ke latest missions ke baare mein detail mein batao' },
  { label: '🌦️ Live Weather New Delhi', mode: 'search' as const, query: 'New Delhi ka live weather aur temperature batao' },
  { label: '🌦️ Live Weather Bhubaneswar', mode: 'search' as const, query: 'Bhubaneswar Odisha ka live weather batao' },
];

export const ResearchModal: React.FC<ResearchModalProps> = ({
  onClose,
  initialTab = 'search',
  initialQuery = '',
  initialCategory = 'India',
}) => {
  const {
    settings,
    speakText,
    stopSpeaking,
    isSpeaking,
    isListening,
    isContinuousActive,
    startVoiceListening,
    stopVoiceListening,
    liveTranscript,
    latestResearchResult,
    setLatestResearchResult,
    history,
  } = useAssistant();

  const [activeTab, setActiveTab] = useState<'search' | 'news' | 'deep_research'>(
    latestResearchResult?.mode === 'deep_research'
      ? 'deep_research'
      : latestResearchResult?.mode === 'news'
      ? 'news'
      : initialTab
  );
  const [queryInput, setQueryInput] = useState<string>(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    latestResearchResult?.category || initialCategory || 'India'
  );

  // Research state
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [progressStep, setProgressStep] = useState<number>(0);
  const [currentResult, setCurrentResult] = useState<GroundingInfo | null>(latestResearchResult);
  const [researchContext, setResearchContext] = useState<Array<{ role: string; content: string }>>(
    history.slice(-4).map((h) => ({ role: h.role, content: h.content }))
  );
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Live News Feed state
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);
  const [newsSpokenSummary, setNewsSpokenSummary] = useState<string>('');
  const [newsLastUpdated, setNewsLastUpdated] = useState<string>('');
  const [isLoadingNews, setIsLoadingNews] = useState<boolean>(false);

  // Sync with JARVIS's main voice assistant research results & live transcript
  useEffect(() => {
    if (latestResearchResult) {
      setCurrentResult(latestResearchResult);
    }
  }, [latestResearchResult]);

  useEffect(() => {
    if (liveTranscript && liveTranscript.trim()) {
      setQueryInput(liveTranscript);
    }
  }, [liveTranscript]);

  const progressLabels = [
    'Connecting to Gemini & Google Search Grounding...',
    'Searching live web sources & verifying publication dates...',
    'Cross-checking facts, technical details & multiple viewpoints...',
    'Formatting structured answer in ' + settings.language + '...',
  ];

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Progress stepper animation during active search
  useEffect(() => {
    if (!isSearching) {
      setProgressStep(0);
      return;
    }
    const interval = setInterval(() => {
      setProgressStep((prev) => (prev < 3 ? prev + 1 : prev));
    }, 850);
    return () => clearInterval(interval);
  }, [isSearching]);

  // Load live news when switching to the News tab or changing category
  const fetchCategoryNews = async (categoryName: string, autoSpeak = false) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
      return;
    }
    setIsLoadingNews(true);
    try {
      const res = await fetch(
        `/api/news?category=${encodeURIComponent(categoryName)}&language=${encodeURIComponent(
          settings.language
        )}&nickname=${encodeURIComponent(settings.nickname)}`
      );
      const data = await res.json();
      if (Array.isArray(data.articles)) {
        setNewsArticles(data.articles);
        setNewsSpokenSummary(data.spokenSummary || '');
        setNewsLastUpdated(data.lastUpdated || new Date().toLocaleTimeString());
        if (autoSpeak && data.spokenSummary) {
          speakText(data.spokenSummary, false);
        }
      }
    } catch (_e) {
      // Handle error gracefully
    } finally {
      setIsLoadingNews(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'news') {
      fetchCategoryNews(selectedCategory, false);
    }
  }, [activeTab, selectedCategory]);

  // Execute Live Google Search or Deep Research
  const executeSearchOrResearch = async (
    targetQuery: string,
    targetMode: 'search' | 'news' | 'deep_research' = activeTab,
    targetCategory: string = selectedCategory,
    autoSpeak = true
  ) => {
    const trimmed = targetQuery.trim();
    if (!trimmed && targetMode !== 'news') return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
      speakText(
        'Boss, abhi aapka internet connection offline hai. Live Google Search ke liye kripya internet on karein.',
        false
      );
      return;
    }

    setIsSearching(true);
    setProgressStep(0);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed || `${targetCategory} ki latest news batao`,
          mode: targetMode,
          category: targetCategory,
          history: researchContext,
          nickname: settings.nickname,
          language: settings.language,
        }),
      });

      const data: GroundingInfo = await response.json();
      setCurrentResult(data);
      setLatestResearchResult(data);

      // Update follow-up context so subsequent questions retain full context
      setResearchContext((prev) => [
        ...prev.slice(-6),
        { role: 'user', content: trimmed },
        { role: 'assistant', content: data.summary || data.detailedExplanation },
      ]);

      if (autoSpeak && data.summary) {
        speakText(data.summary, false);
      }
    } catch (_err) {
      speakText(
        'Boss, live search server se sampark nahi ho paya. Kripya dobara koshish karein.',
        false
      );
    } finally {
      setIsSearching(false);
    }
  };

  // Run initial query if passed via props
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      executeSearchOrResearch(initialQuery, initialTab, initialCategory, true);
    }
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) return;
    const modeToUse = activeTab === 'deep_research' ? 'deep_research' : 'search';
    executeSearchOrResearch(queryInput, modeToUse, selectedCategory, true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center text-white shadow-md">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  J.A.R.V.I.S Internet Intelligence
                </h3>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Google Search Grounded
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Live Web Search • Verified News (India/Odisha/World) • Deep Research
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-4 pt-2.5 pb-2 border-b border-slate-200 dark:border-slate-800 flex gap-2 bg-slate-50/40 dark:bg-slate-900/40 overflow-x-auto">
          <button
            onClick={() => setActiveTab('search')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'search'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Live Google Search</span>
          </button>

          <button
            onClick={() => setActiveTab('news')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'news'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>Live News Intelligence</span>
          </button>

          <button
            onClick={() => setActiveTab('deep_research')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'deep_research'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Deep Research Mode</span>
          </button>
        </div>

        {/* Search Input Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={
                activeTab === 'deep_research'
                  ? 'Enter any topic for Beginner-to-Advanced Deep Research...'
                  : activeTab === 'news'
                  ? 'Search specific news (e.g. Odisha news, ISRO, Sensex)...'
                  : 'Ask anything live (e.g. Latest news, weather, technology, facts)...'
              }
              className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-indigo-500 transition"
            />
          </div>

          <button
            type="button"
            onClick={isContinuousActive || isListening ? stopVoiceListening : startVoiceListening}
            title={
              isContinuousActive || isListening
                ? 'Stop JARVIS Voice Listening'
                : 'Speak to JARVIS (Single Unified JARVIS Voice)'
            }
            className={`p-2.5 rounded-2xl border transition shrink-0 ${
              isContinuousActive || isListening
                ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border-slate-200 dark:border-slate-700 hover:bg-indigo-50'
            }`}
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={isSearching || !queryInput.trim()}
            className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold transition shadow-sm flex items-center gap-1.5 shrink-0"
          >
            {isSearching ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{activeTab === 'deep_research' ? 'Research' : 'Search'}</span>
          </button>
        </form>

        {/* Offline Connectivity Alert Banner */}
        {isOffline && (
          <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-800 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              Internet connection unavailable. J.A.R.V.I.S never fabricates search results when offline — please reconnect for live Google Search.
            </span>
          </div>
        )}

        {/* Main Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Quick Research Chips when idle */}
          {!isSearching && activeTab !== 'news' && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_RESEARCH_PROMPTS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQueryInput(item.query);
                    if (item.mode === 'news') {
                      setActiveTab('news');
                      setSelectedCategory(item.category || 'India');
                    } else {
                      setActiveTab(item.mode);
                      executeSearchOrResearch(item.query, item.mode, item.category || 'India', true);
                    }
                  }}
                  className="px-3 py-1.5 rounded-full whitespace-nowrap text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/70 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 transition"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {/* LIVE SEARCH / DEEP RESEARCH PROGRESS INDICATOR */}
          {isSearching && (
            <div className="p-5 rounded-3xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-semibold text-xs">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>
                    {activeTab === 'deep_research'
                      ? 'J.A.R.V.I.S Deep Research in Progress...'
                      : 'Searching Live Web with Google Search Grounding...'}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                  Step {progressStep + 1} / 4
                </span>
              </div>

              <div className="w-full bg-indigo-200/60 dark:bg-indigo-900/50 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${((progressStep + 1) / 4) * 100}%` }}
                />
              </div>

              <div className="space-y-1.5 pt-1">
                {progressLabels.map((lbl, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-2 text-[11px] ${
                      i <= progressStep
                        ? 'text-indigo-900 dark:text-indigo-200 font-medium'
                        : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        i < progressStep
                          ? 'text-emerald-500'
                          : i === progressStep
                          ? 'text-indigo-600 animate-pulse'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                    <span>{lbl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: LIVE NEWS INTELLIGENCE HUB */}
          {activeTab === 'news' && !isSearching && (
            <div className="space-y-4">
              {/* Category Selector Pills (India, Odisha, World, Technology, Science, Education, Business, Sports) */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {NEWS_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                      selectedCategory === cat.id
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* News Header & Voice Readout Bar */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-emerald-50 dark:from-indigo-950/50 dark:to-emerald-950/40 border border-indigo-200/70 dark:border-indigo-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-600 text-white font-semibold">
                      LIVE {selectedCategory.toUpperCase()} NEWS
                    </span>
                    {newsLastUpdated && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {newsLastUpdated}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {newsSpokenSummary || `Fetching latest verified ${selectedCategory} headlines...`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() =>
                      isSpeaking
                        ? stopSpeaking()
                        : speakText(
                            newsSpokenSummary || `${selectedCategory} ki latest news tayyar hai.`,
                            false
                          )
                    }
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>Stop JARVIS Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>JARVIS Voice</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => fetchCategoryNews(selectedCategory, true)}
                    title="Refresh Live News"
                    className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoadingNews ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* News Articles List */}
              {isLoadingNews ? (
                <div className="py-12 text-center space-y-2">
                  <RefreshCw className="w-7 h-7 animate-spin text-indigo-600 mx-auto" />
                  <p className="text-xs text-slate-500">
                    Fetching live {selectedCategory} headlines from verified news publishers...
                  </p>
                </div>
              ) : newsArticles.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500">
                    No live articles found right now. Tap refresh or check your internet connection.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {newsArticles.map((art, index) => (
                    <div
                      key={art.id}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/70 px-2.5 py-0.5 rounded-full border border-indigo-200/60 dark:border-indigo-800">
                          #{index + 1} • {art.source}
                        </span>
                        <span className="text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {art.publishedAt}
                        </span>
                      </div>

                      <h4 className="font-serif font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                        {art.title}
                      </h4>

                      {art.summary && art.summary !== art.title && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {art.summary}
                        </p>
                      )}

                      <div className="pt-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              speakText(`${art.source} ki khabar: ${art.title}`, false)
                            }
                            className="text-[11px] font-medium text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Listen
                          </button>

                          <button
                            onClick={() => {
                              setActiveTab('deep_research');
                              setQueryInput(art.title);
                              executeSearchOrResearch(
                                `${art.title} par full research karo`,
                                'deep_research',
                                selectedCategory,
                                true
                              );
                            }}
                            className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                          >
                            <BookOpen className="w-3.5 h-3.5" /> Deep Research
                          </button>
                        </div>

                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <span>Read Full Article</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 1 & TAB 3: LIVE SEARCH & DEEP RESEARCH RESULTS */}
          {activeTab !== 'news' && !isSearching && currentResult && (
            <div className="space-y-4">
              {/* Grounding Status & Timestamp Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  {currentResult.isLiveGrounded ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-semibold flex items-center gap-1 text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>LIVE GOOGLE SEARCH GROUNDED</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-semibold flex items-center gap-1 text-[11px]">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>GENERAL AI KNOWLEDGE (NO LIVE WEB CITATION)</span>
                    </span>
                  )}

                  {currentResult.mode === 'deep_research' && (
                    <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono text-[10px] uppercase font-semibold">
                      DEEP RESEARCH MODE
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Updated: {currentResult.lastUpdated}</span>
                </div>
              </div>

              {/* Search Queries Executed */}
              {currentResult.searchQueries && currentResult.searchQueries.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    SEARCH QUERIES EXECUTED
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {currentResult.searchQueries.map((sq, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-mono px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                      >
                        🔍 "{sq}"
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Answer Summary Card + Voice Playback */}
              <div className="p-4 rounded-3xl bg-gradient-to-br from-indigo-50/90 to-white dark:from-indigo-950/40 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-800/70 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    EXECUTIVE ANSWER SUMMARY ({settings.language})
                  </span>

                  <button
                    onClick={() =>
                      isSpeaking
                        ? stopSpeaking()
                        : speakText(currentResult.summary || currentResult.detailedExplanation, false)
                    }
                    className="px-3 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold flex items-center gap-1 transition shadow-sm"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3 h-3" />
                        <span>Stop JARVIS Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>JARVIS Voice</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  {currentResult.summary}
                </p>
              </div>

              {/* Detailed Explanation Card */}
              <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  DETAILED EXPLANATION & ANALYSIS
                </p>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {currentResult.detailedExplanation}
                </p>
              </div>

              {/* DEEP RESEARCH STRUCTURED BREAKDOWN (Beginner -> Advanced, Context, Facts, Viewpoints, Examples, Disputed) */}
              {currentResult.researchBreakdown && (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-slate-800 dark:text-slate-100 px-1">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    <span>Deep Research Multi-Level Breakdown</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Beginner Level */}
                    {currentResult.researchBreakdown.beginnerExplanation && (
                      <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          🌱 BEGINNER LEVEL (ASAAN BHASHA MEIN)
                        </p>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {currentResult.researchBreakdown.beginnerExplanation}
                        </p>
                      </div>
                    )}

                    {/* Advanced Level */}
                    {currentResult.researchBreakdown.advancedExplanation && (
                      <div className="p-3.5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/70 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                          🔬 ADVANCED & TECHNICAL LEVEL
                        </p>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {currentResult.researchBreakdown.advancedExplanation}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Background & Context */}
                  {currentResult.researchBreakdown.backgroundContext && (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        🏛️ BACKGROUND & CONTEXT
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {currentResult.researchBreakdown.backgroundContext}
                      </p>
                    </div>
                  )}

                  {/* Key Facts & Technical Details */}
                  {currentResult.researchBreakdown.factsAndTechnicalDetails &&
                    currentResult.researchBreakdown.factsAndTechnicalDetails.length > 0 && (
                      <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                          📊 IMPORTANT FACTS, FIGURES & TECHNICAL DETAILS
                        </p>
                        <ul className="space-y-1 text-xs text-slate-800 dark:text-slate-200 list-disc list-inside">
                          {currentResult.researchBreakdown.factsAndTechnicalDetails.map((fact, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {fact}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {/* Viewpoints Comparison & Practical Examples */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentResult.researchBreakdown.viewpointsComparison && (
                      <div className="p-3.5 rounded-2xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/60 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                          ⚖️ DIFFERENT VIEWPOINTS COMPARISON
                        </p>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {currentResult.researchBreakdown.viewpointsComparison}
                        </p>
                      </div>
                    )}

                    {currentResult.researchBreakdown.uncertainOrDisputed && (
                      <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          ⚠️ UNCERTAIN OR DISPUTED INFORMATION
                        </p>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {currentResult.researchBreakdown.uncertainOrDisputed}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Practical Examples */}
                  {currentResult.researchBreakdown.practicalExamples &&
                    currentResult.researchBreakdown.practicalExamples.length > 0 && (
                      <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          💡 PRACTICAL EXAMPLES & APPLICATIONS
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200 list-disc list-inside">
                          {currentResult.researchBreakdown.practicalExamples.map((ex, idx) => (
                            <li key={idx}>{ex}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}

              {/* VERIFIED CLICKABLE SOURCE CARDS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    VERIFIED SOURCES & CITATIONS ({currentResult.sources?.length || 0})
                  </p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Click any card to open original source
                  </span>
                </div>

                {!currentResult.sources || currentResult.sources.length === 0 ? (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    No external web links returned for this response.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentResult.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 transition group flex flex-col justify-between gap-2 shadow-sm"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                              [{idx + 1}] {src.source || 'Web Source'}
                            </span>
                            {src.publishedAt && (
                              <span className="text-slate-400 shrink-0">{src.publishedAt}</span>
                            )}
                          </div>
                          <h5 className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition line-clamp-2">
                            {src.title}
                          </h5>
                          {src.snippet && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              {src.snippet}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-indigo-600 dark:text-indigo-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                          <span className="truncate max-w-[85%]">{src.url}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 group-hover:translate-x-0.5 transition" />
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* RELATED FOLLOW-UP QUESTIONS */}
              {currentResult.relatedQuestions && currentResult.relatedQuestions.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 px-1">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>RELATED FOLLOW-UP QUESTIONS (KEEPS RESEARCH CONTEXT)</span>
                  </p>
                  <div className="space-y-1.5">
                    {currentResult.relatedQuestions.map((rq, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setQueryInput(rq);
                          executeSearchOrResearch(rq, activeTab, selectedCategory, true);
                        }}
                        className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-800 text-left text-xs text-slate-800 dark:text-slate-200 flex items-center justify-between group transition"
                      >
                        <span>{rq}</span>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Empty State when no search has been run yet */}
          {activeTab !== 'news' && !isSearching && !currentResult && (
            <div className="py-10 text-center space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
                <Globe className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h4 className="font-serif font-bold text-base text-slate-800 dark:text-slate-100">
                  Ask J.A.R.V.I.S Anything on the Live Internet
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Powered by Gemini with Google Search Grounding. Get verified facts, live India & Odisha news, weather forecasts, and Beginner-to-Advanced Deep Research with clickable citations.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
