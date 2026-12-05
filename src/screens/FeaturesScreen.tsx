import React, { useState } from 'react';
import {
  Mic,
  Flashlight,
  Camera,
  Eye,
  Smartphone,
  Hand,
  Car,
  PhoneIncoming,
  MessageSquare,
  MessageCircle,
  Settings,
  ShieldAlert,
  ListOrdered,
  Info,
  Music,
  PlaySquare,
  Languages,
  Search,
  ArrowUpDown,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { FEATURES_LIST } from '../data/featuresData';
import { FeatureItem } from '../types';
import { useAssistant } from '../context/AssistantContext';

interface FeaturesScreenProps {
  onOpenVoiceModal: () => void;
}

export const FeaturesScreen: React.FC<FeaturesScreenProps> = ({ onOpenVoiceModal }) => {
  const { openModal, toggleFlashlight, speakText } = useAssistant();
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  // Map icon name string to Lucide component
  const getIcon = (name: string) => {
    switch (name) {
      case 'Mic': return Mic;
      case 'Flashlight': return Flashlight;
      case 'Camera': return Camera;
      case 'Eye': return Eye;
      case 'Smartphone': return Smartphone;
      case 'Hand': return Hand;
      case 'Car': return Car;
      case 'PhoneIncoming': return PhoneIncoming;
      case 'MessageSquare': return MessageSquare;
      case 'MessageCircle': return MessageCircle;
      case 'Settings': return Settings;
      case 'ShieldAlert': return ShieldAlert;
      case 'ListOrdered': return ListOrdered;
      case 'Info': return Info;
      case 'Music': return Music;
      case 'PlaySquare': return PlaySquare;
      case 'Languages': return Languages;
      case 'Search': return Search;
      case 'ArrowUpDown': return ArrowUpDown;
      case 'Clock': return Clock;
      default: return Info;
    }
  };

  const handleFeatureClick = (feature: FeatureItem) => {
    switch (feature.id) {
      case 'voice-assistant':
      case 'multilingual-translation':
        onOpenVoiceModal();
        break;

      case 'flashlight-control':
        openModal('flashlight');
        break;

      case 'camera-selfie':
        openModal('camera', { mode: 'selfie' });
        break;

      case 'realtime-scene':
      case 'screen-vision':
        openModal('camera', { mode: 'photo' });
        break;

      case 'smart-driving-mode':
        openModal('driving-mode');
        break;

      case 'incoming-call-control':
        openModal('incoming-call', { contactName: 'Rahul Sharma', phoneNumber: '+91 98765 43210' });
        break;

      case 'whatsapp-chat-call':
        openModal('whatsapp');
        break;

      case 'phone-call-sms':
        openModal('sms');
        break;

      case 'anti-theft-security':
        openModal('anti-theft');
        break;

      case 'personal-memory-brain':
        openModal('memory-brain');
        break;

      case 'spotify-music':
        openModal('spotify');
        break;

      case 'youtube-video-player':
        openModal('youtube');
        break;

      case 'reminders-and-timer':
        openModal('reminders');
        break;

      case 'google-web-search':
        openModal('research', { tab: 'search' });
        break;

      case 'live-news-intelligence':
        openModal('research', { tab: 'news', category: 'India' });
        break;

      case 'deep-research-mode':
        openModal('research', { tab: 'deep_research' });
        break;

      default:
        speakText(`${feature.titleHi} active hai, boss.`);
        break;
    }
  };

  const categories = ['ALL', 'CORE', 'UTILITY', 'MEDIA', 'VISION', 'CALLS', 'SOCIAL', 'SECURITY'];

  const filteredFeatures =
    filterCategory === 'ALL'
      ? FEATURES_LIST
      : FEATURES_LIST.filter((f) => f.category === filterCategory);

  return (
    <div className="space-y-4 pb-28 max-w-lg mx-auto px-4 pt-2">
      {/* Header */}
      <div className="space-y-1">
        <p className="text-[11px] uppercase tracking-widest text-slate-400 font-sans">
          J.A.R.V.I.S 2.0 CAPABILITIES
        </p>
        <h2 className="text-3xl font-serif font-bold text-slate-800 dark:text-slate-100">
          Features
        </h2>
        <p className="text-xs font-serif italic text-slate-500 dark:text-slate-400">
          Reconstructed native APK tools & intelligence
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px]">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-3 py-1 rounded-full whitespace-nowrap border transition ${
              filterCategory === cat
                ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Feature Cards matching Screenshots 1 & 2 */}
      <div className="space-y-2.5">
        {filteredFeatures.map((feature) => {
          const Icon = getIcon(feature.iconName);

          return (
            <button
              key={feature.id}
              onClick={() => handleFeatureClick(feature)}
              className="w-full p-3.5 jarvis-card rounded-2xl flex items-center justify-between text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/80 transition-all duration-200 group active:scale-[0.99] shadow-sm"
            >
              <div className="flex items-center gap-3.5">
                {/* Icon in soft pastel container */}
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800/90 flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:scale-110 transition">
                  <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>

                <div>
                  <h4 className="font-serif font-semibold text-sm text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                    {feature.titleHi}
                  </h4>
                  <p className="text-[11px] text-slate-400 font-sans">
                    {feature.titleEn}
                  </p>
                </div>
              </div>

              {/* Category Badge & Arrow matching Screenshot 1 & 2 */}
              <div className="flex items-center gap-2">
                <span
                  className={`text-[9px] uppercase tracking-wider font-semibold font-mono px-2.5 py-0.5 rounded-full border ${feature.badgeColor}`}
                >
                  {feature.category}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
