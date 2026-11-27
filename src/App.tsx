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
import { initAdexiumAutoScheduler } from './services/adexium';

export const App: React.FC = () => {
  // Zustand UI store for active tab navigation
  const { currentTab, setTab, isCrateModalOpen, setCrateModalOpen } = useUiStore();

  // Admin Panel Open State - STRICTLY disabled for mini app users.
  // Only accessible via secure standalone login or by authorized admin ID
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // System Status: Maintenance & Announcements
  const [systemStatus, setSystemStatus] = useState<{
    maintenance?: { active: boolean; message: string };
    announcement?: { active: boolean; message: string; type?: string; link?: string };
  }>({
    maintenance: {
      active: false,
      message: '',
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
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      checkSystemStatus();
    }, 60000);
    return () => clearInterval(interval);
  }, [checkSystemStatus]);

  // Initialize Telegram WebApp & Automated Adexium Engine (Startup + Every 2 Min, Anti-Spam)
  useEffect(() => {
    initTelegramWebApp();
    initAdexiumAutoScheduler();
  }, []);

  const handleTabChange = (tab: TabType) => {
    playFeedback('tab');
    setTab(tab);
  };

  // Clean production state with persistent local cache to prevent 0 balance / 100 power flash on boot
  const getCachedState = () => {
    if (typeof window !== 'undefined') {
      try {
        const uid = getActiveTelegramId();
        const raw = localStorage.getItem(`tesla_user_cache_${uid}`);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
    }
    return null;
  };
  const cachedUser = getCachedState();

  const [usdBalance, setUsdBalance] = useState<number>(() => cachedUser?.usdBalance ?? 0.0);
  const [tokens, setTokens] = useState<number>(() => cachedUser?.tokens ?? 0.0);
  const [power, setPower] = useState<number>(() => Math.max(cachedUser?.power ?? 100, 100));
  const [isAgentActive, setIsAgentActive] = useState<boolean>(() => cachedUser?.isAgentActive ?? false);
  const [agentExpiresAt, setAgentExpiresAt] = useState<number>(() => cachedUser?.agentExpiresAt ?? 0);
  const [totalDepositedUsd, setTotalDepositedUsd] = useState<number>(() => cachedUser?.totalDepositedUsd ?? 0);
  const [totalReinvestedUsd, setTotalReinvestedUsd] = useState<number>(() => cachedUser?.totalReinvestedUsd ?? 0);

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
        const incomingTokens = Number(data.totalTokens ?? data.tokens ?? 0.0);
        setTokens(incomingTokens);
        // Never downgrade power — keep the highest value seen
        setPower(prev => Math.max(prev, data.power ?? 100));
        const serverActive = Boolean(data.isAgentActive && data.agentExpiresAt && data.agentExpiresAt > Date.now());
        setIsAgentActive(prev => {
          if (prev && agentExpiresAt > Date.now() && !serverActive) {
            return true;
          }
          return serverActive;
        });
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
        if (serverActive && data.agentExpiresAt) {
          setAgentExpiresAt(data.agentExpiresAt);
        } else if (!serverActive && (!agentExpiresAt || agentExpiresAt <= Date.now())) {
          setAgentExpiresAt(0);
        }

        // Cache persistent user data to eliminate any visual flickering
        try {
          localStorage.setItem(`tesla_user_cache_${uid}`, JSON.stringify({
            usdBalance: data.usdBalance ?? 0.0,
            tokens: incomingTokens,
            power: Math.max(100, data.power ?? 100),
            isAgentActive: serverActive,
            agentExpiresAt: data.agentExpiresAt || 0,
            totalDepositedUsd: data.totalDepositedUsd ?? 0,
            totalReinvestedUsd: data.totalReinvestedUsd ?? 0,
          }));
        } catch (_) {}
      }
    } catch (e) {
      console.warn('Backend sync error:', e);
      // Auto-retry once quickly if server was sleeping on Render cold boot
      setTimeout(() => refreshUserData(), 3000);
    }
  }, []);

  useEffect(() => {
    refreshUserData();

    // Background prefetch referrals & tasks so switching tabs renders in 0ms
    const uid = getActiveTelegramId();
    Promise.allSettled([
      api.getTasks(uid).then((tasks) => {
        if (Array.isArray(tasks)) {
          localStorage.setItem(`tesla_cache_tasks_${uid}`, JSON.stringify(tasks));
        }
      }),
      api.getReferrals(uid).then((refs) => {
        if (refs) {
          if (refs.referralLink && refs.referralLink.includes('startapp=')) {
            refs.referralLink = refs.referralLink.replace('startapp=', 'start=');
          }
          localStorage.setItem(`tesla_cache_referrals_${uid}`, JSON.stringify(refs));
        }
      }),
    ]).catch(() => {});

    // Bandwidth saver: poll every 35s, pause when backgrounded
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      refreshUserData();
    }, 35000);

    const onVisible = () => { if (!document.hidden) refreshUserData(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshUserData]);

  const handleStartAgent = async () => {
    const fallbackExpires = Date.now() + 6 * 3600 * 1000;
    setIsAgentActive(true);
    setAgentExpiresAt(fallbackExpires);

    const attemptStart = async (triesLeft: number): Promise<void> => {
      try {
        const res = await api.startAgent();
        const expiresAt = res?.agentExpiresAt || fallbackExpires;
        setIsAgentActive(true);
        setAgentExpiresAt(expiresAt);
        const uid = getActiveTelegramId();
        try {
          const raw = localStorage.getItem(`tesla_user_cache_${uid}`);
          const prev = raw ? JSON.parse(raw) : {};
          localStorage.setItem(`tesla_user_cache_${uid}`, JSON.stringify({
            ...prev,
            isAgentActive: true,
            agentExpiresAt: expiresAt,
          }));
        } catch (_) {}
        refreshUserData();
      } catch (e) {
        if (triesLeft > 0) {
          setTimeout(() => attemptStart(triesLeft - 1), 2500);
        }
      }
    };

    attemptStart(3);
  };

  // Dedicated Standalone Admin Route Checker
  const isAdminDirectRoute = typeof window !== 'undefined' && (
    window.location.pathname === '/admin' || 
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#/admin' ||
    window.location.hash === '#admin'
  );

  if (isAdminDirectRoute || isAdminOpen) {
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
        <AdminPanel onClose={() => {
          setIsAdminOpen(false);
          if (typeof window !== 'undefined' && isAdminDirectRoute) {
            window.location.href = '/';
          }
        }} />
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

              {/* Official Payout Channel Button */}
              <a
                href="https://t.me/TeslaMiningPayouts"
                target="_blank"
                rel="noreferrer"
                className="mt-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-cyber font-bold text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/30"
              >
                <span>💸 Official Payouts Channel (@TeslaMiningPayouts)</span>
              </a>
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
                // Stop mining session when time expires — user must tap to claim & restart
                setIsAgentActive(false);
                setAgentExpiresAt(0);
                refreshUserData();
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
    </div>
  );
};

export default App;
