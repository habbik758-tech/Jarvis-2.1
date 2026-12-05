export interface SearchSource {
  title: string;
  url: string;
  source?: string;
  publishedAt?: string;
  snippet?: string;
}

export interface ResearchBreakdown {
  beginnerExplanation?: string;
  advancedExplanation?: string;
  backgroundContext?: string;
  factsAndTechnicalDetails?: string[];
  viewpointsComparison?: string;
  practicalExamples?: string[];
  uncertainOrDisputed?: string;
}

export interface GroundingInfo {
  isLiveGrounded: boolean;
  mode: 'search' | 'news' | 'deep_research' | 'realtime' | 'general_knowledge';
  searchQueries: string[];
  summary: string;
  detailedExplanation: string;
  sources: SearchSource[];
  relatedQuestions: string[];
  lastUpdated: string;
  category?: string;
  researchBreakdown?: ResearchBreakdown;
  cached?: boolean;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: string;
  category: 'India' | 'World' | 'Technology' | 'Science' | 'Education' | 'Business' | 'Sports' | 'Odisha';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  toolsExecuted?: Array<{
    name: string;
    args: any;
    result?: string;
  }>;
  groundingInfo?: GroundingInfo;
  audioPlaying?: boolean;
}

export interface MemoryItem {
  id: string;
  category: 'personal' | 'routine' | 'facts' | 'projects' | 'preferences';
  content: string;
  created_at: string;
  user_confirmed?: boolean;
}

export interface ReminderItem {
  id: string;
  message: string;
  timeString: string;
  created_at: string;
  is_active: boolean;
}

export interface ContactItem {
  id: string;
  name: string;
  phone: string;
  relationship?: string;
  isEmergency?: boolean;
}

export interface AssistantSettings {
  nickname: string;
  language: 'Hinglish' | 'Hindi' | 'English';
  ttsSpeed: number;
  ttsPitch: number;
  wakeWordEnabled: boolean;
  activeVoiceTimeout: number; // in seconds, default 15
  drivingMode: boolean;
  drivingAutoReplySMS: boolean;
  drivingAutoReplyText: string;
  incomingCallControl: boolean;
  screenAwarenessEnabled: boolean;
  adaptiveSampling: boolean;
  selectedDisplay: number;
  jpegQuality: number;
  darkMode: boolean;
  enabledTools: Record<string, boolean>;
}

export interface FeatureItem {
  id: string;
  titleHi: string;
  titleEn: string;
  category: 'CORE' | 'UTILITY' | 'MEDIA' | 'VISION' | 'NAVIGATION' | 'CALLS' | 'SOCIAL' | 'SECURITY';
  iconName: string;
  description: string;
  badgeColor: string;
}

export type AssistantState = 'idle' | 'listening' | 'processing' | 'speaking' | 'executing' | 'error';
