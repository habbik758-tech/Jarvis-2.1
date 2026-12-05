/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AssistantProvider, useAssistant } from './context/AssistantContext';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { HomeScreen } from './screens/HomeScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { FeaturesScreen } from './screens/FeaturesScreen';
import { VoiceAssistantModal } from './components/modals/VoiceAssistantModal';
import { CameraModal } from './components/modals/CameraModal';
import { DeviceActionsModal } from './components/modals/DeviceActionsModal';
import { ResearchModal } from './components/modals/ResearchModal';
import { AndroidCodeExportModal } from './components/AndroidCodeExportModal';

function MainApp() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [showAndroidCode, setShowAndroidCode] = useState<boolean>(false);

  const {
    activeModal,
    closeModal,
    modalPayload,
    flashlightOn,
    settings,
  } = useAssistant();

  return (
    <div
      className={`min-h-screen relative flex flex-col transition-colors duration-200 ${
        settings.darkMode
          ? 'dark bg-[#05070b] text-white'
          : 'bg-[#f0f4f9] text-black'
      } ${flashlightOn ? 'ring-8 ring-amber-300 ring-inset' : ''}`}
    >
      {/* Flashlight Screen Glow Effect */}
      {flashlightOn && (
        <div className="fixed inset-0 pointer-events-none z-30 bg-amber-200/20 backdrop-brightness-125" />
      )}

      {/* Top Header */}
      <Header onOpenAndroidCode={() => setShowAndroidCode(true)} />

      {/* Main Tab Screen */}
      <main className="flex-1 w-full max-w-lg mx-auto overflow-y-auto">
        {currentTab === 'home' && (
          <HomeScreen onOpenVoiceModal={() => setShowVoiceModal(true)} />
        )}
        {currentTab === 'history' && (
          <HistoryScreen onOpenVoiceModal={() => setShowVoiceModal(true)} />
        )}
        {currentTab === 'settings' && (
          <SettingsScreen onOpenAndroidCode={() => setShowAndroidCode(true)} />
        )}
        {currentTab === 'features' && (
          <FeaturesScreen onOpenVoiceModal={() => setShowVoiceModal(true)} />
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <BottomNav currentTab={currentTab} onSelectTab={setCurrentTab} />

      {/* Active Voice Interaction Modal */}
      {showVoiceModal && (
        <VoiceAssistantModal onClose={() => setShowVoiceModal(false)} />
      )}

      {/* Camera & Vision Modal */}
      {activeModal === 'camera' && (
        <CameraModal
          onClose={closeModal}
          initialMode={modalPayload?.mode || 'photo'}
        />
      )}

      {/* Live Google Search, News & Deep Research Modal */}
      {activeModal === 'research' && (
        <ResearchModal
          onClose={closeModal}
          initialTab={modalPayload?.tab || 'search'}
          initialQuery={modalPayload?.query || ''}
          initialCategory={modalPayload?.category || 'India'}
        />
      )}

      {/* Device Actions Modals (Call, WhatsApp, SMS, Torch, Spotify, YouTube, Reminders, Memory, Driving, SOS) */}
      {activeModal && activeModal !== 'camera' && activeModal !== 'research' && (
        <DeviceActionsModal
          modalType={activeModal}
          payload={modalPayload}
          onClose={closeModal}
        />
      )}

      {/* Android Studio Kotlin Project Export Modal */}
      {showAndroidCode && (
        <AndroidCodeExportModal onClose={() => setShowAndroidCode(false)} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AssistantProvider>
      <MainApp />
    </AssistantProvider>
  );
}
