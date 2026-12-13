import React, { useState, useEffect, useCallback } from 'react';
import {
  Gift,
  Zap,
  Lock,
  CheckCircle2,
  Sparkles,
  Trophy,
  Flame,
  Share2,
  Crown,
  Shield,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { api } from '../services/api';
import { triggerHaptic } from '../utils/telegram';
import { useLanguage } from '../i18n/LanguageContext';
import toast from 'react-hot-toast';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface CrateTier {
  tierId: number;
  tierName: string;
  requiredReferrals: number;
  badge: string;
  icon: string;
  guaranteedDrop: string;
  minPower?: number;
  maxPower?: number;
  teaserDrop: string;
  rarityLabel: string;
  accentColor: string;
  borderColor: string;
  glowColor: string;
  isUnlocked: boolean;
  isClaimed: boolean;
  canClaim: boolean;
  progress: number;
}

export interface CrateReward {
  tierId: number;
  tierName: string;
  rarityLabel: string;
  rarityColor: string;
  rewardPower: number;
  rewardUsdt: number;
  rewardGram: number;
  summaryText: string;
}

// ─── Static defaults ──────────────────────────────────────────────────────────

const DEFAULT_TIERS: CrateTier[] = [
  { tierId: 1, tierName: 'Starter Core',    requiredReferrals: 1,   badge: '1 INVITE',    icon: '📦', guaranteedDrop: '100 - 500 Power',      minPower: 100,  maxPower: 500,  teaserDrop: '⚡ 100–500 Power',   rarityLabel: 'STARTER',  accentColor: '#06b6d4', borderColor: 'border-cyan-400',   glowColor: 'rgba(6,182,212,0.4)',   isUnlocked: false, isClaimed: false, canClaim: false, progress: 0 },
  { tierId: 2, tierName: 'Cyber Matrix',    requiredReferrals: 6,   badge: '6 INVITES',   icon: '⚡', guaranteedDrop: '250 - 750 Power',      minPower: 250,  maxPower: 750,  teaserDrop: '⚡ 250–750 Power',   rarityLabel: 'CYBER',    accentColor: '#8b5cf6', borderColor: 'border-purple-400', glowColor: 'rgba(139,92,246,0.4)', isUnlocked: false, isClaimed: false, canClaim: false, progress: 0 },
  { tierId: 3, tierName: 'Golden Reactor',  requiredReferrals: 15,  badge: '15 INVITES',  icon: '🥇', guaranteedDrop: '500 - 1,250 Power',    minPower: 500,  maxPower: 1250, teaserDrop: '⚡ 500–1,250 Power', rarityLabel: 'RARE',     accentColor: '#f59e0b', borderColor: 'border-amber-400',  glowColor: 'rgba(245,158,11,0.4)', isUnlocked: false, isClaimed: false, canClaim: false, progress: 0 },
  { tierId: 4, tierName: 'Titan Overclock', requiredReferrals: 35,  badge: '35 INVITES',  icon: '💎', guaranteedDrop: '750 - 2,000 Power',    minPower: 750,  maxPower: 2000, teaserDrop: '⚡ 750–2,000 Power', rarityLabel: 'EPIC',     accentColor: '#3b82f6', borderColor: 'border-blue-400',   glowColor: 'rgba(59,130,246,0.4)', isUnlocked: false, isClaimed: false, canClaim: false, progress: 0 },
  { tierId: 5, tierName: 'Sovereign Vault', requiredReferrals: 75,  badge: '75 INVITES',  icon: '👑', guaranteedDrop: '1,500 - 3,500 Power',  minPower: 1500, maxPower: 3500, teaserDrop: '⚡ 1,500–3,500 Power', rarityLabel: 'LEGENDARY', accentColor: '#ec4899', borderColor: 'border-pink-400', glowColor: 'rgba(236,72,153,0.4)', isUnlocked: false, isClaimed: false, canClaim: false, progress: 0 },
  { tierId: 6, tierName: 'Apex God',        requiredReferrals: 150, badge: '150 INVITES', icon: '🔥', guaranteedDrop: '2,500 - 5,000 Power',  minPower: 2500, maxPower: 5000, teaserDrop: '👑 2,500–5,000 Power', rarityLabel: 'APEX GOD', accentColor: '#ef4444', borderColor: 'border-rose-400',  glowColor: 'rgba(239,68,68,0.4)',  isUnlocked: false, isClaimed: false, canClaim: false, progress: 0 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const cleanName = (name: string) =>
  name.replace(/^\d+\s*/, '').replace(/\s+Crate$/i, '').trim() || 'Crate';

// ─── Crate Icon (no animations) ──────────────────────────────────────────────

const CrateIcon: React.FC<{ tierId: number; color: string; claimed?: boolean }> = ({
  tierId, color, claimed,
}) => {
  const icons: Record<number, React.ReactNode> = {
    1: <Gift className="w-8 h-8" style={{ color }} />,
    2: <Zap  className="w-8 h-8" style={{ color }} />,
    3: <Trophy className="w-8 h-8" style={{ color }} />,
    4: <Shield className="w-8 h-8" style={{ color }} />,
    5: <Crown  className="w-8 h-8" style={{ color }} />,
    6: <Flame  className="w-8 h-8" style={{ color }} />,
  };
  return (
    <div
      className="relative w-16 h-16 rounded-2xl flex items-center justify-center border-2 shrink-0"
      style={{
        borderColor: claimed ? '#334155' : color,
        background: 'linear-gradient(135deg,#101c3a 0%,#070c1c 100%)',
        boxShadow: claimed ? 'none' : `0 0 14px ${color}66`,
        opacity: claimed ? 0.6 : 1,
      }}
    >
      {icons[tierId] ?? <Gift className="w-8 h-8 text-cyan-300" />}
      {claimed && (
        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center border border-emerald-300">
          <CheckCircle2 className="w-3 h-3 text-white" />
        </span>
      )}
    </div>
  );
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  referralLink: string;
  onRewardClaimed?: (newPower: number, newUsd: number) => void;
  compact?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export const DopamineReferralCrates: React.FC<Props> = ({
  referralLink,
  onRewardClaimed,
  compact = false,
}) => {
  const { t } = useLanguage();
  // ── state ──────────────────────────────────────────────────────────────────
  const [tiers, setTiers]                 = useState<CrateTier[]>(DEFAULT_TIERS);
  const [freshReferrals, setFreshReferrals] = useState(0);
  const [remainingForNext, setRemainingForNext] = useState(1);
  const [nextTier, setNextTier]           = useState<CrateTier | null>(DEFAULT_TIERS[0]);
  const [recentWins, setRecentWins]       = useState([
    { username: '@ton_miner',   reward: '⚡ +100 Power',   timeAgo: 'Just now' },
    { username: '@alex_crypto', reward: '⚡ +250 Power',   timeAgo: '2m ago'   },
    { username: '@whale_88',    reward: '🔥 +5,000 Power', timeAgo: '4m ago'   },
  ]);

  // carousel index — only one crate visible at a time
  const [idx, setIdx]       = useState(0);
  const [isExpanded, setIsExpanded] = useState(!compact);

  // claim modal
  const [claiming, setClaiming]           = useState(false);
  const [modalTier, setModalTier]         = useState<CrateTier | null>(null);
  const [modalPhase, setModalPhase]       = useState<'confirm' | 'opening' | 'revealed'>('confirm');
  const [reward, setReward]               = useState<CrateReward | null>(null);

  // ── load ───────────────────────────────────────────────────────────────────
  const loadStatus = useCallback(async () => {
    try {
      const data = await api.getReferralCrates();
      if (data?.tiers?.length) {
        setTiers(data.tiers);
        setFreshReferrals(data.freshReferrals ?? 0);
        setNextTier(data.nextTier ?? null);
        setRemainingForNext(data.remainingForNext ?? 0);
        if (data.recentGlobalWins?.length) setRecentWins(data.recentGlobalWins);

        // Auto-jump to first claimable crate
        const firstClaimable = data.tiers.findIndex((t: CrateTier) => t.canClaim);
        if (firstClaimable !== -1) setIdx(firstClaimable);
      }
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    loadStatus();
    const timer = setInterval(() => {
      if (!document.hidden) loadStatus();
    }, 60_000);
    return () => clearInterval(timer);
  }, [loadStatus]);

  // ── open crate ─────────────────────────────────────────────────────────────
  const openCrate = async (tier: CrateTier) => {
    if (!tier.canClaim || claiming) return;
    setClaiming(true);
    setModalTier(tier);
    setModalPhase('opening');
    triggerHaptic('heavy');

    try {
      const res = await api.openReferralCrate(tier.tierId);
      if (!res?.success) {
        toast.error(res?.error ?? 'Failed to open crate');
        setClaiming(false);
        setModalTier(null);
        return;
      }
      setReward(res.reward);
      setModalPhase('revealed');
      triggerHaptic('success');
      await loadStatus();
      onRewardClaimed?.(res.newPower, res.newUsdBalance);
    } catch (err: any) {
      toast.error(err?.response?.data?.error ?? 'Failed to claim crate reward');
      setClaiming(false);
      setModalTier(null);
    } finally {
      if (modalPhase !== 'revealed') setClaiming(false);
    }
  };

  const closeModal = () => {
    setModalTier(null);
    setModalPhase('confirm');
    setReward(null);
    setClaiming(false);
  };

  // ── share ──────────────────────────────────────────────────────────────────
  const share = () => {
    const text = encodeURIComponent(
      '🎁 Grab 500 Power + Free Crypto Lootbox on Tesla Mining! '
    );
    const url = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${text}`;
    if ((window as any).Telegram?.WebApp?.openTelegramLink) {
      (window as any).Telegram.WebApp.openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  // ── derived ────────────────────────────────────────────────────────────────
  const claimedCount     = tiers.filter(t => t.isClaimed).length;
  const claimableCount   = tiers.filter(t => t.canClaim).length;
  const currentTier      = tiers[idx] ?? tiers[0];
  const progressPct      = currentTier
    ? Math.min(100, Math.round((currentTier.progress / currentTier.requiredReferrals) * 100))
    : 0;

  const prev = () => setIdx(i => (i > 0 ? i - 1 : tiers.length - 1));
  const next = () => setIdx(i => (i < tiers.length - 1 ? i + 1 : 0));

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="w-full space-y-2.5 select-none">

      {/* ── LIVE TICKER ──────────────────────────────────────────────────── */}
      <div
        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl overflow-hidden"
        style={{ background: 'rgba(7,12,27,0.95)', border: '1px solid rgba(6,182,212,0.2)' }}
      >
        <span
          className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1"
          style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block" />
          LIVE
        </span>
        <div className="flex-1 overflow-hidden whitespace-nowrap text-[10px] text-slate-300">
          <div className="inline-flex gap-6" style={{ animation: 'marquee 18s linear infinite' }}>
            {[...recentWins, ...recentWins].map((w, i) => (
              <span key={i} className="inline-flex items-center gap-1.5">
                <span className="text-cyan-400 font-bold">{w.username}</span>
                <span className="text-slate-500">won</span>
                <span className="text-amber-300 font-bold">{w.reward}</span>
                <span className="text-slate-600 text-[9px]">· {w.timeAgo}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── HEADER CARD ──────────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-3.5 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg,#0e1836 0%,#060c1f 100%)', border: '1px solid rgba(6,182,212,0.3)' }}
      >
        {/* stats row */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span
              className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg"
              style={{ background: 'rgba(6,182,212,0.15)', color: '#67e8f9', border: '1px solid rgba(6,182,212,0.3)' }}
            >
              CRATE ROADMAP
            </span>
            <span
              className="text-[9px] font-bold px-2 py-0.5 rounded-lg"
              style={{ background: 'rgba(16,185,129,0.1)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.25)' }}
            >
              {claimedCount}/{tiers.length} Opened
            </span>
          </div>
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-lg"
            style={{ background: 'rgba(14,25,53,0.9)', border: '1px solid rgba(6,182,212,0.3)' }}
          >
            <Zap className="w-3 h-3 text-amber-400" />
            <span className="text-xs font-black text-white">{freshReferrals}</span>
            <span className="text-[9px] text-cyan-300 font-bold uppercase">{t.invitesLabel || 'Invites'}</span>
          </div>
        </div>

        {/* title */}
        <div className="mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-black text-white tracking-wide">{t.mysteryCrateRoadmap || 'Mystery Crate Roadmap'}</h2>
            <span
              className="text-[9px] font-black px-2 py-0.5 rounded"
              style={{ background: 'linear-gradient(90deg,#f59e0b,#f97316)', color: '#0a0a0a' }}
            >
              UP TO 5,000 POWER
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
            Invite friends to unlock progressive crates with <strong className="text-amber-300">Mining Power</strong>!
          </p>
        </div>

        {/* claimable alert */}
        {claimableCount > 0 && (
          <div
            className="flex items-center justify-between gap-2 p-2.5 rounded-xl mb-3"
            style={{ background: 'rgba(6,182,212,0.08)', border: '2px solid rgba(6,182,212,0.5)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[9px] font-black text-amber-300 uppercase tracking-wide">
                  {claimableCount === 1 ? 'CRATE READY!' : `${claimableCount} CRATES READY!`}
                </p>
                <p className="text-[10px] font-bold text-white truncate">{cleanName(tiers.find(t=>t.canClaim)?.tierName ?? '')}</p>
              </div>
            </div>
            <button
              onClick={() => {
                const ci = tiers.findIndex(t => t.canClaim);
                if (ci !== -1) { setIdx(ci); }
                triggerHaptic('light');
              }}
              className="shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-black text-white uppercase tracking-wide active:scale-95"
              style={{ background: 'linear-gradient(90deg,#f59e0b,#06b6d4)', border: '1px solid rgba(255,255,255,0.3)' }}
            >
              VIEW
            </button>
          </div>
        )}

        {/* next unlock progress */}
        {claimableCount === 0 && nextTier && (
          <div
            className="p-2.5 rounded-xl mb-3"
            style={{ background: 'rgba(7,11,24,0.95)', border: '1px solid rgba(30,44,80,0.8)' }}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-black text-amber-300 uppercase">
                {remainingForNext} more invite{remainingForNext !== 1 ? 's' : ''} to unlock
              </span>
              <span className="text-[9px] font-bold text-cyan-400">{nextTier.guaranteedDrop}</span>
            </div>
            <div className="flex items-center gap-2">
              <CrateIcon tierId={nextTier.tierId} color={nextTier.accentColor} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-black text-white truncate">{cleanName(nextTier.tierName)}</span>
                  <span className="text-[9px] font-mono text-slate-400 shrink-0 ml-1">
                    {freshReferrals}/{nextTier.requiredReferrals}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.9)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100,(freshReferrals/nextTier.requiredReferrals)*100)}%`,
                      background: `linear-gradient(90deg,${nextTier.accentColor},#3b82f6)`,
                    }}
                  />
                </div>
              </div>
            </div>
            <button
              onClick={share}
              className="mt-2.5 w-full py-2 rounded-xl text-[10px] font-black text-white uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95"
              style={{ background: 'linear-gradient(90deg,#06b6d4,#3b82f6)', border: '1px solid rgba(6,182,212,0.4)' }}
            >
              <Share2 className="w-3.5 h-3.5" />
              INVITE & UNLOCK
            </button>
          </div>
        )}

        {/* expand/collapse toggle (compact mode) */}
        {compact && (
          <button
            type="button"
            onClick={() => { triggerHaptic('light'); setIsExpanded(e => !e); }}
            className="w-full mt-1 py-2 px-3 rounded-xl flex items-center justify-between text-[11px] font-bold active:scale-[0.98]"
            style={{ background: 'rgba(9,18,38,0.9)', border: '1px solid rgba(6,182,212,0.25)', color: '#67e8f9' }}
          >
            <span className="flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5 text-amber-400" />
              {isExpanded ? 'Hide Crate Roadmap' : 'Show 6-Crate Roadmap'}
            </span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}

        {/* ── ONE-BY-ONE CRATE CAROUSEL ───────────────────────────────────── */}
        {isExpanded && tiers.length > 0 && (
          <div className="mt-3">
            {/* dot indicators */}
            <div className="flex items-center justify-center gap-1.5 mb-3">
              {tiers.map((t, i) => (
                <button
                  key={t.tierId}
                  onClick={() => setIdx(i)}
                  className="rounded-full transition-all"
                  style={{
                    width: i === idx ? '20px' : '7px',
                    height: '7px',
                    background: i === idx
                      ? tiers[i].accentColor
                      : t.isClaimed ? 'rgba(16,185,129,0.6)' : 'rgba(51,65,85,0.8)',
                  }}
                />
              ))}
            </div>

            {/* single crate card */}
            <div
              className="relative rounded-2xl p-4"
              style={{
                background: currentTier.isClaimed
                  ? 'rgba(8,13,28,0.7)'
                  : `linear-gradient(145deg,rgba(14,24,56,0.95) 0%,rgba(7,11,26,0.98) 100%)`,
                border: `2px solid ${currentTier.canClaim ? currentTier.accentColor : currentTier.isClaimed ? '#1c2847' : 'rgba(30,44,80,0.7)'}`,
                boxShadow: currentTier.canClaim ? `0 0 20px ${currentTier.glowColor}` : '0 4px 16px rgba(0,0,0,0.4)',
              }}
            >
              {/* top row */}
              <div className="flex items-center justify-between gap-1 mb-3">
                <span
                  className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md"
                  style={{
                    background: currentTier.canClaim ? currentTier.accentColor : `${currentTier.accentColor}20`,
                    color: currentTier.canClaim ? '#fff' : currentTier.accentColor,
                    border: `1px solid ${currentTier.accentColor}50`,
                  }}
                >
                  {currentTier.rarityLabel}
                </span>
                {currentTier.isClaimed ? (
                  <span className="text-[9px] font-black text-emerald-400 flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" /> Opened
                  </span>
                ) : currentTier.canClaim ? (
                  <span className="text-[9px] font-black text-amber-300 flex items-center gap-0.5">
                    <Sparkles className="w-3 h-3" /> READY
                  </span>
                ) : (
                  <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-slate-500" />
                    {currentTier.progress}/{currentTier.requiredReferrals}
                  </span>
                )}
              </div>

              {/* crate visual centered */}
              <div className="flex flex-col items-center py-3">
                <CrateIcon
                  tierId={currentTier.tierId}
                  color={currentTier.accentColor}
                  claimed={currentTier.isClaimed}
                />
                <h4 className="text-sm font-black text-white mt-3 tracking-wide">{cleanName(currentTier.tierName)}</h4>
                <div
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg mt-1"
                  style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)' }}
                >
                  <Zap className="w-2.5 h-2.5 text-amber-400" />
                  <span className="text-[9px] font-bold text-amber-300">{currentTier.guaranteedDrop}</span>
                </div>
                <span className="text-[9px] text-slate-500 mt-1">{currentTier.badge}</span>
              </div>

              {/* progress bar (locked) */}
              {!currentTier.canClaim && !currentTier.isClaimed && (
                <div className="mb-3">
                  <div className="flex items-center justify-between text-[8px] font-mono text-slate-400 mb-1">
                    <span>{currentTier.progress}/{currentTier.requiredReferrals} Invites</span>
                    <span style={{ color: currentTier.accentColor }}>{progressPct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.9)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${progressPct}%`,
                        background: `linear-gradient(90deg,${currentTier.accentColor},#3b82f6)`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* action button */}
              <div className="mt-1">
                {currentTier.canClaim ? (
                  <button
                    onClick={() => { setModalTier(currentTier); setModalPhase('confirm'); }}
                    disabled={claiming}
                    className="w-full py-3 rounded-xl text-white font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-60"
                    style={{
                      background: `linear-gradient(90deg,${currentTier.accentColor},#3b82f6)`,
                      border: `1px solid ${currentTier.accentColor}80`,
                    }}
                  >
                    <Gift className="w-4 h-4" />
                    OPEN CRATE
                  </button>
                ) : currentTier.isClaimed ? (
                  <div
                    className="w-full py-2 rounded-xl text-center text-[9px] font-bold uppercase"
                    style={{ background: 'rgba(14,23,48,0.8)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.2)' }}
                  >
                    ✓ Claimed
                  </div>
                ) : (
                  <button
                    onClick={share}
                    className="w-full py-2.5 rounded-xl text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95"
                    style={{ background: 'linear-gradient(90deg,#0ea5e9,#6366f1)', border: '1px solid rgba(14,165,233,0.4)' }}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    INVITE TO UNLOCK
                  </button>
                )}
              </div>
            </div>

            {/* prev / next nav */}
            <div className="flex items-center justify-between mt-3 px-1">
              <button
                onClick={prev}
                className="flex items-center gap-1 text-[10px] font-bold text-slate-400 active:text-white active:scale-95 py-1 px-2 rounded-lg"
                style={{ border: '1px solid rgba(51,65,85,0.6)' }}
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <span className="text-[10px] text-slate-500 font-mono">
                {idx + 1} / {tiers.length}
              </span>
              <button
                onClick={next}
                className="flex items-center gap-1 text-[10px] font-bold text-slate-400 active:text-white active:scale-95 py-1 px-2 rounded-lg"
                style={{ border: '1px solid rgba(51,65,85,0.6)' }}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── CLAIM MODAL ──────────────────────────────────────────────────── */}
      {modalTier && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(0,0,0,0.82)' }}
          onClick={e => { if (e.target === e.currentTarget && modalPhase !== 'opening') closeModal(); }}
        >
          <div
            className="w-full max-w-md max-h-[88dvh] overflow-y-auto scrollbar-none rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 text-center"
            style={{
              background: 'linear-gradient(170deg,#0b1226 0%,#060c1e 100%)',
              border: '2px solid rgba(6,182,212,0.4)',
              paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
            }}
          >
            {/* CONFIRM phase */}
            {modalPhase === 'confirm' && modalTier && (
              <>
                <div className="flex justify-center mb-4">
                  <CrateIcon tierId={modalTier.tierId} color={modalTier.accentColor} />
                </div>
                <span
                  className="text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-block mb-2"
                  style={{ background: `${modalTier.accentColor}25`, color: modalTier.accentColor, border: `1px solid ${modalTier.accentColor}50` }}
                >
                  {modalTier.badge} · {modalTier.rarityLabel}
                </span>
                <h3 className="text-base font-black text-white mb-1 tracking-wide">
                  {cleanName(modalTier.tierName)} Crate
                </h3>
                <p className="text-[11px] text-slate-400 mb-5">
                  Guaranteed <strong className="text-amber-300">{modalTier.guaranteedDrop}</strong>
                </p>
                <button
                  onClick={() => openCrate(modalTier)}
                  disabled={claiming}
                  className="w-full py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest text-white active:scale-95 disabled:opacity-60 mb-2"
                  style={{
                    background: `linear-gradient(90deg,${modalTier.accentColor},#3b82f6)`,
                    border: `1px solid ${modalTier.accentColor}80`,
                  }}
                >
                  ⚡ OPEN CRATE
                </button>
                <button
                  onClick={closeModal}
                  className="w-full py-2.5 rounded-xl text-slate-400 text-xs font-bold uppercase"
                  style={{ background: 'rgba(20,30,58,0.8)' }}
                >
                  Cancel
                </button>
              </>
            )}

            {/* OPENING phase */}
            {modalPhase === 'opening' && modalTier && (
              <>
                <div className="py-6 flex flex-col items-center gap-4">
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center"
                    style={{
                      background: `${modalTier.accentColor}20`,
                      border: `2px solid ${modalTier.accentColor}`,
                      boxShadow: `0 0 24px ${modalTier.glowColor}`,
                    }}
                  >
                    <CrateIcon tierId={modalTier.tierId} color={modalTier.accentColor} />
                  </div>
                  <div>
                    <p className="text-xs font-black text-cyan-300 uppercase tracking-widest">
                      Opening crate...
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">Please wait</p>
                  </div>
                  {/* simple spinner */}
                  <div
                    className="w-6 h-6 rounded-full border-2 border-t-transparent"
                    style={{ borderColor: `${modalTier.accentColor} transparent transparent transparent`, animation: 'spin 0.7s linear infinite' }}
                  />
                </div>
              </>
            )}

            {/* REVEALED phase */}
            {modalPhase === 'revealed' && reward && modalTier && (
              <>
                <div className="py-2 flex flex-col items-center">
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4"
                    style={{
                      background: `${modalTier.accentColor}20`,
                      border: `2px solid ${modalTier.accentColor}`,
                      boxShadow: `0 0 28px ${modalTier.glowColor}`,
                    }}
                  >
                    <span className="text-4xl">⚡</span>
                  </div>

                  <span
                    className="text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full mb-2 inline-block"
                    style={{ background: reward.rarityColor || '#06b6d4', color: '#fff' }}
                  >
                    {reward.rarityLabel}
                  </span>

                  <h2 className="text-xl font-black text-white tracking-wide">CONGRATULATIONS!</h2>
                  <p className="text-xs text-amber-300 font-bold mt-1 mb-4">{reward.summaryText}</p>

                  <div
                    className="w-full p-4 rounded-2xl flex flex-col items-center mb-5"
                    style={{ background: 'rgba(8,13,30,0.9)', border: '1px solid rgba(245,158,11,0.3)' }}
                  >
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">
                      ⚡ Mining Power Credited
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-amber-300">
                      +{(reward.rewardPower || 0).toLocaleString()} Power
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold mt-1.5">
                      ✓ Added to your mining power!
                    </span>
                  </div>

                  <button
                    onClick={() => { closeModal(); share(); }}
                    className="w-full py-3.5 rounded-2xl text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 mb-2"
                    style={{ background: 'linear-gradient(90deg,#10b981,#06b6d4)', border: '1px solid rgba(16,185,129,0.4)' }}
                  >
                    <Share2 className="w-4 h-4" /> INVITE & UNLOCK NEXT
                  </button>
                  <button
                    onClick={closeModal}
                    className="w-full py-2.5 rounded-xl text-slate-400 text-xs font-bold uppercase"
                    style={{ background: 'rgba(20,30,58,0.8)' }}
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── KEYFRAMES (injected once) ─────────────────────────────────────── */}
      <style>{`
        @keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
    </div>
  );
};
