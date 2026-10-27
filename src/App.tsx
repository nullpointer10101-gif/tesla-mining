import React, { useState, useEffect, useCallback } from 'react';
import { HudTop } from './components/HudTop';
import { BottomNav, TabType } from './components/BottomNav';
import { UpgradePage } from './pages/UpgradePage';
import { EarnPage } from './pages/EarnPage';
import { AiPage } from './pages/AiPage';
import { TasksPage } from './pages/TasksPage';
import { PayoutPage } from './pages/PayoutPage';
import { AdminPanel } from './pages/AdminPanel';
import { GlobalGameBackground } from './components/GlobalGameBackground';
import { LanguageModal } from './components/LanguageModal';
import { ChannelVerificationModal } from './components/ChannelVerificationModal';
import { ReferralCratesModal } from './components/ReferralCratesModal';
import { Toaster } from 'react-hot-toast';
import { api } from './services/api';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';
import { getActiveTelegramId } from './services/telegram';
import { useUiStore } from './store/uiStore';
import { AlertTriangle, ShieldCheck, Zap } from 'lucide-react';

import { playFeedback } from './services/sound';

export const App: React.FC = () => {
  // Zustand UI store for active tab navigation
  const { currentTab, setTab, isCrateModalOpen, setCrateModalOpen } = useUiStore();

  // Admin Panel Open State (detect from URL ?admin=true or hash #admin or path /admin)
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return (
        params.get('admin') === 'true' ||
        window.location.hash === '#admin' ||
        window.location.pathname.startsWith('/admin')
      );
    }
    return false;
  });

  // System Status: Maintenance & Announcements
  const [systemStatus, setSystemStatus] = useState<{
    maintenance?: { active: boolean; message: string };
    announcement?: { active: boolean; message: string; type?: string; link?: string };
  }>({
    maintenance: {
      active: true,
      message: '⚡ Tesla Mining Supercluster is currently undergoing server migration and infrastructure upgrades. All user balances, hashrates, and referral data are securely preserved. We will be back online shortly!',
    },
  });

  const checkSystemStatus = useCallback(async () => {
    try {
      const data = await api.getSystemStatus();
      if (data) setSystemStatus(data);
    } catch (e) {
      console.warn('System status check error:', e);
    }
  }, []);

  useEffect(() => {
    checkSystemStatus();
    const interval = setInterval(checkSystemStatus, 12000);
    return () => clearInterval(interval);
  }, [checkSystemStatus]);

  // URL Hash/Query listener for admin navigation
  useEffect(() => {
    const handleUrlCheck = () => {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('admin') === 'true' ||
        window.location.hash === '#admin' ||
        window.location.pathname.startsWith('/admin')
      ) {
        setIsAdminOpen(true);
      }
    };
    window.addEventListener('popstate', handleUrlCheck);
    window.addEventListener('hashchange', handleUrlCheck);
    return () => {
      window.removeEventListener('popstate', handleUrlCheck);
      window.removeEventListener('hashchange', handleUrlCheck);
    };
  }, []);

  // Initialize Telegram WebApp for 100% mobile mini app compatibility
  useEffect(() => {
    initTelegramWebApp();
  }, []);

  const handleTabChange = (tab: TabType) => {
    playFeedback('tab');
    setTab(tab);
  };

  // Clean production state: Every user starts with 0 USD, 0 Tokens, 100 Starter Power
  const [usdBalance, setUsdBalance] = useState<number>(0.0);
  const [tokens, setTokens] = useState<number>(0.0);
  const [power, setPower] = useState<number>(100);
  const [isAgentActive, setIsAgentActive] = useState<boolean>(true);
  const [agentExpiresAt, setAgentExpiresAt] = useState<number>(Date.now() + (6 * 3600 * 1000));
  const [totalDepositedUsd, setTotalDepositedUsd] = useState<number>(0);
  const [totalReinvestedUsd, setTotalReinvestedUsd] = useState<number>(0);

  // 1-Time Channel Verification Modal State
  const [showVerification, setShowVerification] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const uid = getActiveTelegramId();
      const alreadyClaimed = localStorage.getItem(`tesla_channel_bonus_claimed_${uid}`);
      return !alreadyClaimed;
    }
    return true;
  });

  // Fetch live state from backend for the active Telegram user
  const refreshUserData = useCallback(async () => {
    try {
      const data = await api.getUser();
      if (data) {
        setUsdBalance(data.usdBalance ?? 0.0);
        setTokens(data.totalTokens ?? data.tokens ?? 0.0);
        // Never downgrade power — keep the highest value seen
        setPower(prev => Math.max(prev, data.power ?? 100));
        // Mining is always active — server auto-restarts sessions
        setIsAgentActive(true);
        setTotalDepositedUsd(data.totalDepositedUsd ?? 0);
        setTotalReinvestedUsd(data.totalReinvestedUsd ?? 0);
        const uid = data.telegramId || getActiveTelegramId();
        const hasClaimed = Boolean(data.claimedChannelBonus) || localStorage.getItem(`tesla_channel_bonus_claimed_${uid}`) === 'true';
        if (hasClaimed) {
          localStorage.setItem(`tesla_channel_bonus_claimed_${uid}`, 'true');
          setShowVerification(false);
        } else {
          setShowVerification(true);
        }
        if (data.agentExpiresAt) {
          setAgentExpiresAt(data.agentExpiresAt);
          // If session has already expired, auto-restart it silently
          if (data.agentExpiresAt <= Date.now()) {
            api.startAgent().catch(() => {});
          }
        }
      }
    } catch (e) {
      console.warn('Backend sync error:', e);
    }
  }, []);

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

  if (isAdminOpen) {
    return (
      <div className="w-screen h-screen overflow-y-auto bg-[#0D0E12] text-white">
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 2500,
            style: {
              background: '#16181F',
              color: '#fff',
              border: '1px solid #27272A',
              borderRadius: '12px',
              fontSize: '12px',
            },
          }}
        />
        <AdminPanel onClose={() => setIsAdminOpen(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#060207] flex items-center justify-center p-0 sm:p-2 md:p-4 overflow-hidden relative">
      {/* Full Screen Desktop Atmospheric Backdrop */}
      <div
        className="hidden sm:block absolute inset-0 bg-cover bg-center filter brightness-[0.3] blur-md scale-105 pointer-events-none"
        style={{ backgroundImage: `url('/src/assets/scene/tesla_core_scene.jpg')` }}
      />
      <div className="hidden sm:block absolute inset-0 bg-[#060207]/80 pointer-events-none" />

      {/* The Telegram Mini App Container - Perfectly responsive on small phones, tablets, and desktops */}
      <div className="w-full max-w-full sm:max-w-[440px] md:max-w-[460px] h-[100dvh] sm:h-[min(880px,calc(100dvh-1rem))] md:h-[min(900px,calc(100dvh-2rem))] max-h-[100dvh] sm:max-h-[min(920px,calc(100dvh-1rem))] bg-[#09030c] text-white flex flex-col overflow-hidden select-none relative shadow-[0_0_80px_rgba(239,68,68,0.3)] sm:rounded-[32px] md:rounded-[36px] sm:border sm:border-red-500/30">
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

        {/* 1-Time Channel Verification & 500 Power Landing Modal */}
        <ChannelVerificationModal
          isOpen={showVerification}
          onClaimSuccess={() => {
            setShowVerification(false);
            refreshUserData();
          }}
        />

        {/* Global Referral Crate Campaign Modal (Accessible from anywhere) */}
        <ReferralCratesModal
          isOpen={isCrateModalOpen}
          onClose={() => setCrateModalOpen(false)}
          onRewardClaimed={() => refreshUserData()}
        />

        {/* 1. Global Static 3D Cyber Tunnel Background */}
        <GlobalGameBackground />

        {/* 2. Top HUD - Safe-area aware, responsive padding */}
        <HudTop
          usdBalance={usdBalance}
          onOpenDeposit={() => handleTabChange('payout')}
          onRefresh={refreshUserData}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onOpenCrates={() => setCrateModalOpen(true)}
          announcement={systemStatus.announcement}
        />

        {/* 2b. Maintenance Mode Screen (if enabled by admin and admin panel is closed) */}
        {systemStatus.maintenance?.active && !isAdminOpen && (
          <div className="absolute inset-0 z-40 bg-[#060207]/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in select-none">
            {/* Glowing Icon */}
            <div className="relative">
              <div className="absolute -inset-4 rounded-full bg-amber-500/20 blur-xl animate-pulse" />
              <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-center shadow-[0_0_40px_rgba(245,158,11,0.3)] relative z-10">
                <AlertTriangle className="w-10 h-10 text-amber-400 animate-pulse" />
              </div>
            </div>

            {/* Headline & Description */}
            <div className="space-y-2 max-w-xs">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px] font-bold uppercase tracking-wider">
                ⚡ Infrastructure Upgrade
              </span>
              <h2 className="text-xl font-black font-cyber tracking-wider text-white">
                UNDER MAINTENANCE
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                {systemStatus.maintenance.message ||
                  'Tesla Mining Supercluster is currently undergoing cloud server migration and infrastructure upgrades. All mining balances and hashrates are securely preserved. We will be back online shortly!'}
              </p>
            </div>

            {/* Live Security Badges */}
            <div className="pt-2 flex flex-col gap-2 w-full max-w-xs">
              <div className="p-2.5 rounded-2xl bg-[#091224] border border-cyan-500/20 text-[11px] font-cyber text-cyan-300 flex items-center justify-center gap-1.5 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span>Balances & Hashrates: 100% Preserved</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#070b16] border border-white/[0.08] text-[11px] font-mono text-emerald-400 flex items-center justify-center gap-1.5">
                <span>⚡ Mining Sessions: Continuing in Background</span>
              </div>

              {/* News Channel Button */}
              <a
                href="https://t.me/tesla_news"
                target="_blank"
                rel="noreferrer"
                className="mt-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-cyber font-bold text-xs shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>📢 Follow Migration Updates (@tesla_news)</span>
              </a>

              {/* Administrator Bypass */}
              <button
                onClick={() => setIsAdminOpen(true)}
                className="mt-1 py-2 px-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-500 hover:text-slate-300 font-mono text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-800"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Administrator Bypass
              </button>
            </div>
          </div>
        )}

        {/* 3. Main View Port - Adapts dynamically: seamless single-screen on standard screens, smooth scrolling on compact devices */}
        <main className={`flex-1 min-h-0 w-full flex flex-col relative z-10 overscroll-contain ${
          currentTab === 'ai' ? 'overflow-y-auto sm:overflow-hidden px-0 py-0 scrollbar-none' : 'overflow-y-auto px-2 xs:px-3 sm:px-3.5 py-1.5 pb-24 sm:pb-28 scroll-smooth'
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
                // Auto-restart mining when session expires — never show stopped state
                handleStartAgent();
              }}
            />
          )}

          {currentTab === 'tasks' && (
            <TasksPage
              totalDepositedUsd={totalDepositedUsd}
              totalReinvestedUsd={totalReinvestedUsd}
              onOpenDeposit={() => handleTabChange('payout')}
              onSuccess={refreshUserData}
            />
          )}

          {currentTab === 'payout' && (
            <PayoutPage
              usdBalance={usdBalance}
              power={power}
              totalDepositedUsd={totalDepositedUsd}
              onSuccess={refreshUserData}
            />
          )}
        </main>

        {/* 4. Bottom Navigation */}
        <BottomNav currentTab={currentTab} onChangeTab={handleTabChange} />

      </div>

      {/* 5. Enterprise Tesla Mining Admin Panel (Full Desktop / Laptop Viewport) */}
      {isAdminOpen && (
        <AdminPanel onClose={() => setIsAdminOpen(false)} />
      )}
    </div>
  );
};

export default App;
