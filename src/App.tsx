import React, { useState, useEffect, useCallback } from 'react';
import { HudTop } from './components/HudTop';
import { BottomNav, TabType } from './components/BottomNav';
import { UpgradePage } from './pages/UpgradePage';
import { EarnPage } from './pages/EarnPage';
import { AiPage } from './pages/AiPage';
import { TasksPage } from './pages/TasksPage';
import { PayoutPage } from './pages/PayoutPage';
import { GlobalGameBackground } from './components/GlobalGameBackground';
import { LanguageModal } from './components/LanguageModal';
import { Toaster } from 'react-hot-toast';
import { api } from './services/api';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';
import { useUiStore } from './store/uiStore';

export const App: React.FC = () => {
  // Zustand UI store for active tab navigation
  const { currentTab, setTab } = useUiStore();

  // Initialize Telegram WebApp for 100% mobile mini app compatibility
  useEffect(() => {
    initTelegramWebApp();
  }, []);

  const handleTabChange = (tab: TabType) => {
    triggerHaptic('selection');
    setTab(tab);
  };

  // User State:
  // If user opens inside real Telegram, initialize with 0 fresh balance and 10,000 starter power
  const isRealTg = Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp?.initDataUnsafe?.user?.id);
  const [usdBalance, setUsdBalance] = useState<number>(isRealTg ? 0.0 : 0.1519);
  const [tokens, setTokens] = useState<number>(isRealTg ? 0.0 : 265.94757);
  const [power, setPower] = useState<number>(isRealTg ? 10000 : 55915);
  const [isAgentActive, setIsAgentActive] = useState<boolean>(true);
  const [agentExpiresAt, setAgentExpiresAt] = useState<number>(Date.now() + (6 * 3600 * 1000));
  const [totalDepositedUsd, setTotalDepositedUsd] = useState<number>(0);
  const [totalReinvestedUsd, setTotalReinvestedUsd] = useState<number>(0);

  // Fetch live state from backend for the active Telegram user
  const refreshUserData = useCallback(async () => {
    try {
      const data = await api.getUser();
      if (data) {
        setUsdBalance(data.usdBalance ?? (isRealTg ? 0.0 : 0.1519));
        setTokens(data.totalTokens ?? data.tokens ?? (isRealTg ? 0.0 : 265.94757));
        setPower(data.power ?? (isRealTg ? 10000 : 55915));
        setIsAgentActive(Boolean(data.isAgentActive));
        setTotalDepositedUsd(data.totalDepositedUsd ?? 0);
        setTotalReinvestedUsd(data.totalReinvestedUsd ?? 0);
        if (data.agentExpiresAt) {
          setAgentExpiresAt(data.agentExpiresAt);
        }
      }
    } catch (e) {
      console.warn('Backend sync error:', e);
    }
  }, [isRealTg]);

  useEffect(() => {
    refreshUserData();
    // Poll backend every 10 seconds to sync
    const interval = setInterval(refreshUserData, 10000);
    return () => clearInterval(interval);
  }, [refreshUserData]);

  const handleStartAgent = async () => {
    try {
      const res = await api.startAgent();
      setIsAgentActive(true);
      if (res?.agentExpiresAt) {
        setAgentExpiresAt(res.agentExpiresAt);
      }
      refreshUserData();
    } catch (e) {
      setIsAgentActive(true);
      setAgentExpiresAt(Date.now() + 6 * 3600 * 1000);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#060207] flex items-center justify-center p-0 sm:p-4 overflow-hidden relative">
      {/* Full Screen Desktop Atmospheric Backdrop */}
      <div
        className="hidden sm:block absolute inset-0 bg-cover bg-center filter brightness-[0.3] blur-md scale-105 pointer-events-none"
        style={{ backgroundImage: `url('/src/assets/scene/tesla_core_scene.jpg')` }}
      />
      <div className="hidden sm:block absolute inset-0 bg-[#060207]/80 pointer-events-none" />

      {/* The Telegram Mini App Container */}
      <div className="w-full max-w-[430px] h-[100dvh] sm:h-[880px] max-h-[100dvh] sm:max-h-[920px] bg-[#09030c] text-white flex flex-col overflow-hidden select-none relative shadow-[0_0_80px_rgba(239,68,68,0.3)] sm:rounded-[36px] sm:border sm:border-red-500/30">
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 2500,
            style: {
              background: '#0d152a',
              color: '#fff',
              border: '1px solid #1f2d52',
              borderRadius: '16px',
              fontSize: '12px',
              fontWeight: 'bold',
            },
          }}
        />

        {/* Global Interface Language Selection Modal */}
        <LanguageModal />

        {/* 1. Global Static 3D Cyber Tunnel Background */}
        <GlobalGameBackground />

        {/* 2. Top HUD - Safe-area aware, 12px padding */}
        <HudTop
          usdBalance={usdBalance}
          onOpenDeposit={() => handleTabChange('payout')}
          onRefresh={refreshUserData}
        />

        {/* 3. Main View Port - Fills space without scroll on AI, scrollable on forms */}
        <main className={`flex-1 min-h-0 w-full flex flex-col relative z-10 overscroll-contain ${
          currentTab === 'ai' ? 'overflow-hidden px-0 py-0' : 'overflow-y-auto px-3 py-1 pb-3'
        }`}>
          {currentTab === 'upgrade' && (
            <UpgradePage
              usdBalance={usdBalance}
              power={power}
              onSuccess={refreshUserData}
              onOpenDeposit={() => handleTabChange('payout')}
            />
          )}

          {currentTab === 'earn' && <EarnPage />}

          {currentTab === 'ai' && (
            <AiPage
              tokens={tokens}
              power={power}
              isAgentActive={isAgentActive}
              agentExpiresAt={agentExpiresAt}
              onStartAgent={handleStartAgent}
              onUpgradeAgent={() => handleTabChange('upgrade')}
              onSuccess={refreshUserData}
              onExpire={() => {
                setIsAgentActive(false);
                refreshUserData();
              }}
            />
          )}

          {currentTab === 'tasks' && (
            <TasksPage
              totalDepositedUsd={totalDepositedUsd}
              totalReinvestedUsd={totalReinvestedUsd}
              onOpenDeposit={() => handleTabChange('payout')}
            />
          )}

          {currentTab === 'payout' && (
            <PayoutPage
              usdBalance={usdBalance}
              power={power}
              onSuccess={refreshUserData}
            />
          )}
        </main>

        {/* 4. Bottom Navigation */}
        <BottomNav currentTab={currentTab} onChangeTab={handleTabChange} />
      </div>
    </div>
  );
};

export default App;
