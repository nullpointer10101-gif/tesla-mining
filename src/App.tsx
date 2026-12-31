import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { ReferralRushCampaign } from './components/ReferralRushCampaign';
import { ReferralRushFloatingButton } from './components/ReferralRushFloatingButton';
import { ChristmasFloatingButton } from './components/ChristmasFloatingButton';
import { ChristmasCampaignModal } from './components/ChristmasCampaignModal';
import { Toaster } from 'react-hot-toast';
import { api } from './services/api';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';
import { getActiveTelegramId } from './services/telegram';
import { useUiStore } from './store/uiStore';
import { AlertTriangle, Wrench } from 'lucide-react';

import { playFeedback } from './services/sound';
import { initAdexiumAutoScheduler } from './services/adexium';

export const App: React.FC = () => {
  // Zustand UI store for active tab navigation
  const { currentTab, setTab, isCrateModalOpen, setCrateModalOpen, isReferralRushOpen, setReferralRushOpen } = useUiStore();
  const [rushAvailableCount, setRushAvailableCount] = useState<number>(0);
  const [isChristmasOpen, setIsChristmasOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('campaign') === 'christmas';
    }
    return false;
  });

  // Admin Panel Open State - STRICTLY disabled for mini app users.
  // Only accessible via secure standalone login or by authorized admin ID
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // System Status: Maintenance & Announcements (NEVER lock out users on transient network errors)
  const [systemStatus, setSystemStatus] = useState<{
    maintenance?: { active: boolean; message: string };
    announcement?: { active: boolean; message: string; type?: string; link?: string };
  }>({
    maintenance: {
      active: false,
      message: '',
    },
  });

  // Track system status silently — ONLY show Under Maintenance when backend explicitly sets active: true
  const statusRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusRetryAttemptRef = useRef<number>(0);

  const checkSystemStatus = useCallback(async () => {
    try {
      const data = await api.getSystemStatus();
      if (data && typeof data === 'object' && 'maintenance' in data) {
        statusRetryAttemptRef.current = 0;
        if (statusRetryTimerRef.current) {
          clearTimeout(statusRetryTimerRef.current);
          statusRetryTimerRef.current = null;
        }
        setSystemStatus(data);
      }
    } catch (e) {
      // Transient timeout/blip/cold boot: keep user inside app and retry silently with backoff
      const attempt = Math.min(statusRetryAttemptRef.current + 1, 4);
      statusRetryAttemptRef.current = attempt;
      const delayMs = Math.min(3000 * Math.pow(2, attempt - 1), 30000);
      console.warn(`System status check failed (silent retry in ${delayMs}ms):`, e);
      if (statusRetryTimerRef.current) clearTimeout(statusRetryTimerRef.current);
      statusRetryTimerRef.current = setTimeout(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        checkSystemStatus();
      }, delayMs);
    }
  }, []);

  useEffect(() => {
    // Check immediately on mount
    checkSystemStatus();
    // Then re-check every 5 minutes; skip when tab is hidden (saves Render bandwidth)
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      checkSystemStatus();
    }, 300000);
    return () => {
      clearInterval(interval);
      if (statusRetryTimerRef.current) {
        clearTimeout(statusRetryTimerRef.current);
        statusRetryTimerRef.current = null;
      }
    };
  }, [checkSystemStatus]);

  // Initialize Telegram WebApp & Automated Adexium Engine (Startup + Every 2 Min, Anti-Spam)
  useEffect(() => {
    initTelegramWebApp();
    initAdexiumAutoScheduler();
    // Silently fetch Referral Rush badge count on boot so unlocked rewards pulse immediately
    api.getReferralCampaign().then((res) => {
      if (res?.stats && typeof res.stats.availableToClaimCount === 'number') {
        setRushAvailableCount(res.stats.availableToClaimCount);
      }
    }).catch(() => { });
  }, []);

  const handleTabChange = (tab: TabType) => {
    // Always change tab first to ensure 100% responsiveness on mobile
    setTab(tab);
    try {
      playFeedback('tab');
    } catch (_) { }
  };

  // Clean production state with persistent local cache to prevent 0 balance / 100 power flash on boot
  const getCachedState = () => {
    if (typeof window !== 'undefined') {
      try {
        const uid = getActiveTelegramId();
        const raw = localStorage.getItem(`tesla_user_cache_${uid}`);
        if (raw) return JSON.parse(raw);
      } catch (e) { }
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

  // 1-Time Channel Verification Modal State (Permanently guarded against flash on deploy/reboot)
  const [showVerification, setShowVerification] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const uid = getActiveTelegramId();
      const alreadyClaimed = localStorage.getItem(`tesla_channel_bonus_claimed_${uid}`) || localStorage.getItem('tesla_channel_bonus_claimed');
      const cached = getCachedState();
      // If already claimed in storage or cached user has power > 100 or deposits, never show verification modal
      if (alreadyClaimed === 'true' || (cached && (cached.power > 100 || cached.totalDepositedUsd > 0 || cached.claimedChannelBonus))) {
        return false;
      }
    }
    return false; // Default to FALSE to eliminate modal flashing before live user data loads
  });

  // Fetch live state from backend for the active Telegram user
  const userRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshUserData = useCallback(async (isRetry = false) => {
    try {
      const data = await api.getUser();
      if (!data || typeof data !== 'object' || data._isPlaceholder || data.retryable) {
        if (!isRetry) {
          if (userRetryTimerRef.current) clearTimeout(userRetryTimerRef.current);
          userRetryTimerRef.current = setTimeout(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            refreshUserData(true);
          }, 3000);
        }
        return;
      }
      if (data && !data._isPlaceholder && !data.retryable) {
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
        const hasClaimed = Boolean(
          data.claimedChannelBonus ||
          (data.power && data.power > 100) ||
          (data.totalDepositedUsd && data.totalDepositedUsd > 0) ||
          localStorage.getItem(`tesla_channel_bonus_claimed_${uid}`) === 'true' ||
          localStorage.getItem('tesla_channel_bonus_claimed') === 'true'
        );
        if (hasClaimed) {
          localStorage.setItem(`tesla_channel_bonus_claimed_${uid}`, 'true');
          localStorage.setItem('tesla_channel_bonus_claimed', 'true');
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
            claimedChannelBonus: hasClaimed,
          }));
        } catch (_) { }
      }
    } catch (e) {
      console.warn('Backend sync error (retrying silently):', e);
      if (!isRetry) {
        if (userRetryTimerRef.current) clearTimeout(userRetryTimerRef.current);
        userRetryTimerRef.current = setTimeout(() => {
          if (typeof document !== 'undefined' && document.hidden) return;
          refreshUserData(true);
        }, 3000);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    refreshUserData().finally(() => {
      if (cancelled) return;
      // Background prefetch referrals & tasks after primary user state is loaded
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
      ]).catch(() => { });
    });

    // Bandwidth saver: poll every 35s, pause when backgrounded
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      refreshUserData();
    }, 35000);

    const onVisible = () => { if (!document.hidden) refreshUserData(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(interval);
      if (userRetryTimerRef.current) {
        clearTimeout(userRetryTimerRef.current);
        userRetryTimerRef.current = null;
      }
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
        } catch (_) { }
        refreshUserData();
      } catch (e) {
        if (triesLeft > 0) {
          setTimeout(() => attemptStart(triesLeft - 1), 2500);
        }
      }
    };

    attemptStart(3);
  };

  // ─── MAINTENANCE GATE ───────────────────────────────────────────────────────
  // Shows ONLY when: (1) admin toggled maintenance ON, OR (2) backend is unreachable.
  // Admin panel route bypasses this so admin can always access controls.
  const isAdminDirectRoute = typeof window !== 'undefined' && (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#/admin' ||
    window.location.hash === '#admin'
  );

  // Shows ONLY when admin has explicitly turned ON maintenance mode in Admin Panel
  const showMaintenance = !isAdminDirectRoute && !isAdminOpen && Boolean(systemStatus.maintenance?.active);

  if (showMaintenance) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#060207] flex items-center justify-center p-0 sm:p-2 md:p-4 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0014] via-[#060207] to-[#060207] pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-[380px] flex flex-col items-center text-center px-6 gap-6">
          {/* Icon */}
          <div className="w-24 h-24 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shadow-2xl">
            <Wrench className="w-11 h-11 text-amber-400" strokeWidth={1.5} />
          </div>

          {/* Badge */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 font-mono text-[11px] font-bold uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Scheduled Maintenance
          </span>

          {/* Headline */}
          <div className="space-y-3">
            <h1 className="text-2xl font-black text-white tracking-wide leading-tight">
              Under Maintenance
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              {systemStatus.maintenance?.message ||
                'Tesla Mining is currently undergoing scheduled maintenance. All balances and hashrates are safely preserved.'}
            </p>
          </div>

          {/* Support & Retry */}
          <div className="w-full border-t border-white/5 pt-4 flex flex-col gap-3">
            <button
              onClick={() => {
                checkSystemStatus();
                refreshUserData();
              }}
              className="w-full py-3 px-4 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <span>🔄</span>
              <span>Retry Connection</span>
            </button>
            <p className="text-xs text-zinc-500">
              For support, contact us on Telegram:
            </p>
            <a
              href="https://t.me/TeslaOfficalSupport"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#12141a] border border-zinc-700/60 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <span>✈️</span>
              <span>@TeslaOfficalSupport</span>
            </a>
          </div>
        </div>

        <Toaster position="top-center" />
      </div>
    );
  }
  // ─────────────────────────────────────────────────────────────────────────────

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
        className="hidden sm:block absolute inset-0 bg-cover bg-center filter brightness-[0.25] pointer-events-none"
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

        {/* 2b. (Maintenance handled as full-screen gate above App render — see showMaintenance) */}

        {/* 3. Main View Port - Adapts dynamically: seamless single-screen on standard screens, smooth scrolling on compact devices */}
        <main className={`flex-1 min-h-0 w-full flex flex-col relative overscroll-contain ${currentTab === 'ai' ? 'overflow-y-auto sm:overflow-hidden px-0 py-0 scrollbar-none' : 'overflow-y-auto px-2 xs:px-3 sm:px-3.5 py-1.5 pb-24 sm:pb-28 scroll-smooth'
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

      {/* Permanently Visible Floating Referral Rush Campaign Button */}
      {!isReferralRushOpen && (
        <ReferralRushFloatingButton
          onClick={() => setReferralRushOpen(true)}
          availableCount={rushAvailableCount}
        />
      )}

      {/* Floating 7-Day Santa Claus Christmas 50% ROI Campaign Button */}
      {!isChristmasOpen && !isReferralRushOpen && (
        <ChristmasFloatingButton onClick={() => setIsChristmasOpen(true)} />
      )}

      {/* Christmas 7-Day 50% ROI Campaign Modal */}
      <ChristmasCampaignModal
        isOpen={isChristmasOpen}
        onClose={() => setIsChristmasOpen(false)}
        onInvest={() => {
          setTab('payout');
        }}
      />

      {/* Independent Referral Rush Campaign Interface */}
      <ReferralRushCampaign
        isOpen={isReferralRushOpen}
        onClose={() => setReferralRushOpen(false)}
        onSummaryUpdate={(count) => setRushAvailableCount(count)}
      />
    </div>
  );
};

export default App;
