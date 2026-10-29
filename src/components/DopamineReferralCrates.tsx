import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Gift,
  Zap,
  DollarSign,
  Lock,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Trophy,
  Flame,
  Share2,
  Crown,
  Shield,
  Layers,
} from 'lucide-react';
import { api } from '../services/api';
import { playFeedback } from '../services/sound';
import { triggerHaptic } from '../utils/telegram';
import { getActiveTelegramId } from '../services/telegram';
import toast from 'react-hot-toast';

export interface CrateTier {
  tierId: number;
  tierName: string;
  requiredReferrals: number;
  badge: string;
  icon: string;
  guaranteedDrop: string;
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

// Built-in Default Tiers (High-fidelity fallbacks to guarantee immediate stunning render)
const DEFAULT_CRATE_TIERS: CrateTier[] = [
  {
    tierId: 1,
    tierName: 'Starter Core',
    requiredReferrals: 1,
    badge: '1 INVITE',
    icon: '📦',
    guaranteedDrop: '1k - 5k Power',
    teaserDrop: '🔥 1k-5k Power Hook!',
    rarityLabel: 'STARTER',
    accentColor: '#06b6d4',
    borderColor: 'border-cyan-400',
    glowColor: 'rgba(6, 182, 212, 0.5)',
    isUnlocked: false,
    isClaimed: false,
    canClaim: false,
    progress: 0,
  },
  {
    tierId: 2,
    tierName: 'Cyber Matrix',
    requiredReferrals: 6,
    badge: '6 INVITES',
    icon: '⚡',
    guaranteedDrop: '500 - 1,000 Power',
    teaserDrop: '⚡ High Mining Power',
    rarityLabel: 'CYBER',
    accentColor: '#8b5cf6',
    borderColor: 'border-purple-400',
    glowColor: 'rgba(139, 92, 246, 0.5)',
    isUnlocked: false,
    isClaimed: false,
    canClaim: false,
    progress: 0,
  },
  {
    tierId: 3,
    tierName: 'Golden Reactor',
    requiredReferrals: 15,
    badge: '15 INVITES',
    icon: '🥇',
    guaranteedDrop: '250 - 500 Power',
    teaserDrop: '⚡ Rare Hashrate Boost',
    rarityLabel: 'RARE',
    accentColor: '#f59e0b',
    borderColor: 'border-amber-400',
    glowColor: 'rgba(245, 158, 11, 0.55)',
    isUnlocked: false,
    isClaimed: false,
    canClaim: false,
    progress: 0,
  },
  {
    tierId: 4,
    tierName: 'Titan Overclock',
    requiredReferrals: 35,
    badge: '35 INVITES',
    icon: '💎',
    guaranteedDrop: '100 - 250 Power',
    teaserDrop: '⚡ Hashrate Booster',
    rarityLabel: 'EPIC',
    accentColor: '#3b82f6',
    borderColor: 'border-blue-400',
    glowColor: 'rgba(59, 130, 246, 0.55)',
    isUnlocked: false,
    isClaimed: false,
    canClaim: false,
    progress: 0,
  },
  {
    tierId: 5,
    tierName: 'Sovereign Vault',
    requiredReferrals: 75,
    badge: '75 INVITES',
    icon: '👑',
    guaranteedDrop: '100 - 250 Power',
    teaserDrop: '⚡ Vault Hashrate',
    rarityLabel: 'LEGENDARY',
    accentColor: '#ec4899',
    borderColor: 'border-pink-400',
    glowColor: 'rgba(236, 72, 153, 0.6)',
    isUnlocked: false,
    isClaimed: false,
    canClaim: false,
    progress: 0,
  },
  {
    tierId: 6,
    tierName: 'Apex God',
    requiredReferrals: 150,
    badge: '150 INVITES',
    icon: '🔥',
    guaranteedDrop: 'Up to 15k Power',
    teaserDrop: '👑 15,000 Power Apex',
    rarityLabel: 'APEX GOD',
    accentColor: '#ef4444',
    borderColor: 'border-rose-400',
    glowColor: 'rgba(239, 68, 68, 0.7)',
    isUnlocked: false,
    isClaimed: false,
    canClaim: false,
    progress: 0,
  },
];

// Clean tier name: eliminates redundant numbers or trailing 'Crate' so names fit effortlessly
const getCleanTierName = (name: string): string => {
  if (!name) return 'Crate';
  return name
    .replace(/^(\d+\s*)/, '')
    .replace(/\s+Crate$/i, '')
    .trim();
};

// 3D-Styled Cybernetic Crate Visual Component
const CrateVisual: React.FC<{
  tierId: number;
  accentColor: string;
  glowColor: string;
  canClaim?: boolean;
  isClaimed?: boolean;
  size?: 'sm' | 'md' | 'lg';
}> = ({ tierId, accentColor, glowColor, canClaim, isClaimed, size = 'md' }) => {
  const sizeMap = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  };

  const iconSizeMap = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
    lg: 'w-10 h-10',
  };

  // Distinct Cyber Emblem according to Tier
  const renderEmblem = () => {
    switch (tierId) {
      case 1:
        return <Gift className={`${iconSizeMap[size]} text-cyan-300 drop-shadow-[0_0_8px_#06b6d4]`} />;
      case 2:
        return <Zap className={`${iconSizeMap[size]} text-purple-300 drop-shadow-[0_0_8px_#8b5cf6]`} />;
      case 3:
        return <Trophy className={`${iconSizeMap[size]} text-amber-300 drop-shadow-[0_0_8px_#f59e0b]`} />;
      case 4:
        return <Shield className={`${iconSizeMap[size]} text-blue-300 drop-shadow-[0_0_8px_#3b82f6]`} />;
      case 5:
        return <Crown className={`${iconSizeMap[size]} text-pink-300 drop-shadow-[0_0_8px_#ec4899]`} />;
      case 6:
      default:
        return <Flame className={`${iconSizeMap[size]} text-rose-300 drop-shadow-[0_0_10px_#ef4444] animate-pulse`} />;
    }
  };

  return (
    <div className={`relative flex items-center justify-center ${sizeMap[size]}`}>
      {/* Radiant Ambient Halo */}
      <div
        className={`absolute inset-0 rounded-2xl blur-md transition-all duration-300 ${
          canClaim ? 'animate-pulse scale-110 opacity-80' : isClaimed ? 'opacity-20' : 'opacity-40'
        }`}
        style={{ background: accentColor }}
      />

      {/* 3D Chest Container */}
      <div
        className={`relative z-10 w-full h-full rounded-2xl flex items-center justify-center transition-all duration-300 ${
          canClaim
            ? 'animate-bounce shadow-lg border-2'
            : isClaimed
            ? 'border border-emerald-500/30'
            : 'border'
        }`}
        style={{
          background: isClaimed
            ? 'linear-gradient(135deg, #091224 0%, #050914 100%)'
            : `linear-gradient(135deg, ${accentColor}25 0%, #0c142b 60%, #060a17 100%)`,
          borderColor: canClaim ? '#ffffff' : isClaimed ? '#10b981' : `${accentColor}55`,
          boxShadow: canClaim
            ? `0 0 20px ${accentColor}, inset 0 1px 2px rgba(255,255,255,0.6)`
            : `0 4px 12px rgba(0,0,0,0.5)`,
        }}
      >
        {/* Shimmer sweep line for ready chests */}
        {canClaim && (
          <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[scanline_2s_infinite]" />
          </div>
        )}

        {/* Crate Emblem */}
        <div className="relative z-10 flex items-center justify-center">
          {renderEmblem()}
        </div>

        {/* Claimed Checkmark Overlay */}
        {isClaimed && (
          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border border-emerald-300 flex items-center justify-center shadow-md">
            <CheckCircle2 className="w-3.5 h-3.5 text-white" />
          </div>
        )}
      </div>
    </div>
  );
};

interface DopamineReferralCratesProps {
  referralLink: string;
  onRewardClaimed?: (newPower: number, newUsd: number) => void;
  compact?: boolean;
}

export const DopamineReferralCrates: React.FC<DopamineReferralCratesProps> = ({
  referralLink,
  onRewardClaimed,
  compact = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [loading, setLoading] = useState(true);
  const [freshReferrals, setFreshReferrals] = useState(0);
  const [tiers, setTiers] = useState<CrateTier[]>(DEFAULT_CRATE_TIERS);
  const [nextTier, setNextTier] = useState<CrateTier | null>(DEFAULT_CRATE_TIERS[0]);
  const [remainingForNext, setRemainingForNext] = useState(1);
  const [recentWins, setRecentWins] = useState<any[]>([
    { username: '@ton_miner', reward: '+1,000 Power', timeAgo: 'Just now' },
    { username: '@alex_crypto', reward: '+500 Power', timeAgo: '2m ago' },
    { username: '@whale_88', reward: '🔥 +15,000 Power!', timeAgo: '4m ago' },
    { username: '@smm_king', reward: '+5,000 Power', timeAgo: '7m ago' },
    { username: '@decentral_ai', reward: '💎 0.001 GRAM', timeAgo: '11m ago' },
  ]);

  // Modal / Roulette state
  const [isOpeningModal, setIsOpeningModal] = useState(false);
  const [activeTierToOpen, setActiveTierToOpen] = useState<CrateTier | null>(null);
  const [unboxPhase, setUnboxPhase] = useState<'charging' | 'spinning' | 'revealed'>('charging');
  const [openingReward, setOpeningReward] = useState<CrateReward | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [reelItems, setReelItems] = useState<any[]>([]);

  const loadCratesStatus = async () => {
    try {
      const data = await api.getReferralCrates();
      if (data && data.tiers && data.tiers.length > 0) {
        setFreshReferrals(data.freshReferrals || 0);
        setTiers(data.tiers);
        setNextTier(data.nextTier || null);
        setRemainingForNext(data.remainingForNext ?? 0);
        if (data.recentGlobalWins && data.recentGlobalWins.length > 0) {
          setRecentWins(data.recentGlobalWins);
        }
      }
    } catch (e) {
      console.warn('Failed to load referral crates status:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCratesStatus();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadCratesStatus();
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Web Audio procedural ticker sound for roulette
  const playTickSound = (freq = 900) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.035);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.035);
    } catch (_) {}
  };

  const playFanfareSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.1);
        osc.stop(ctx.currentTime + idx * 0.1 + 0.4);
      });
    } catch (_) {}
  };

  // Launch Unboxing Experience
  const handleOpenCrate = async (tier: CrateTier) => {
    if (!tier.canClaim || claiming) return;

    setActiveTierToOpen(tier);
    setIsOpeningModal(true);
    setUnboxPhase('charging');
    setClaiming(true);
    triggerHaptic('heavy');
    playFeedback('tap');

    try {
      const res = await api.openReferralCrate(tier.tierId);
      if (!res?.success) {
        toast.error(res?.error || 'Failed to open crate');
        setIsOpeningModal(false);
        setClaiming(false);
        return;
      }

      const reward = res.reward;
      setOpeningReward(reward);

      // Generate suspense roulette reel strip (35 cards)
      const reelPool = [
        { title: '+1,000 Power', icon: '⚡', color: '#06b6d4', badge: 'STARTER' },
        { title: '+5,000 Power', icon: '⚡', color: '#38bdf8', badge: 'BIG HOOK' },
        { title: '+500 Power', icon: '⚡', color: '#8b5cf6', badge: 'CYBER' },
        { title: '+250 Power', icon: '⚡', color: '#f59e0b', badge: 'REACTOR' },
        { title: '0.001 GRAM', icon: '💎', color: '#a855f7', badge: 'CRYPTO' },
        { title: '0.01 USDT', icon: '💵', color: '#34d399', badge: 'CASH' },
        { title: '1.00 USDT', icon: '💰', color: '#10b981', badge: 'JACKPOT' },
        { title: '👑 15,000 POWER', icon: '🔥', color: '#ef4444', badge: 'APEX GOD' },
      ];

      const strip: any[] = [];
      for (let i = 0; i < 35; i++) {
        const rand = reelPool[Math.floor(Math.random() * reelPool.length)];
        strip.push({ ...rand, id: `strip-${i}` });
      }

      // Slot 28 is the landing target
      strip[28] = {
        title: reward.summaryText || `${reward.rewardPower} Power`,
        icon: reward.rewardPower >= 15000 ? '👑' : reward.rewardUsdt > 0 ? '💵' : '⚡',
        color: reward.rarityColor || '#06b6d4',
        badge: reward.rarityLabel || 'WINNER',
        isWinning: true,
      };

      setReelItems(strip);

      // Start Roulette Spinning
      setTimeout(() => {
        setUnboxPhase('spinning');

        // Play ticker sounds during spin
        let tickCount = 0;
        const tickInterval = setInterval(() => {
          playTickSound(700 + (tickCount % 5) * 60);
          tickCount++;
          if (tickCount > 25) clearInterval(tickInterval);
        }, 120);

        // Slow down and land on winning card
        setTimeout(() => {
          setUnboxPhase('revealed');
          playFanfareSound();
          triggerHaptic('success');

          // Trigger Confetti explosion
          try {
            confetti({
              particleCount: 80,
              spread: 75,
              origin: { y: 0.6 },
              colors: ['#38bdf8', '#f59e0b', '#10b981', '#ec4899', '#ffffff'],
            });
          } catch (_) {}

          // Refresh user data & stats
          loadCratesStatus();
          if (onRewardClaimed) {
            onRewardClaimed(res.newPower, res.newUsdBalance);
          }
          setClaiming(false);
        }, 3200);
      }, 700);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to claim crate reward');
      setIsOpeningModal(false);
      setClaiming(false);
    }
  };

  const handleShareToTelegram = () => {
    playFeedback('tap');
    const shareText = encodeURIComponent(
      `🎁 Grab 500 Power + Free Crypto Lootbox on Tesla Mining! Start mining hashrate and open your mystery box: `
    );
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${shareText}`;
    if ((window as any).Telegram?.WebApp?.openTelegramLink) {
      (window as any).Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  // Find any ready-to-claim crate
  const claimableCrate = tiers.find((t) => t.canClaim);

  return (
    <div className="w-full space-y-3 mb-4 select-none font-sans">
      {/* ── 1. LIVE DROPS BROADCAST TICKER ── */}
      <div className="w-full bg-[#080d1c]/90 border border-[#1a284c] rounded-2xl p-1.5 overflow-hidden shadow-inner flex items-center gap-2 backdrop-blur-md">
        <span className="text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-rose-500/25 to-pink-500/25 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1.5 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
          LIVE DROPS
        </span>
        <div className="flex-1 overflow-x-auto no-scrollbar whitespace-nowrap text-[10px] font-cyber text-slate-300">
          <div className="inline-flex gap-4 animate-marquee">
            {recentWins.map((w, idx) => (
              <span key={idx} className="inline-flex items-center gap-1.5">
                <span className="text-cyan-400 font-bold">{w.username}</span>
                <span className="text-slate-400">won</span>
                <span className="text-amber-300 font-black">{w.reward}</span>
                <span className="text-slate-500 text-[9px]">• {w.timeAgo}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── 2. HERO MYSTERY CRATE ROADMAP CARD ── */}
      <div className="relative rounded-3xl p-3.5 sm:p-4 overflow-hidden border border-cyan-500/40 shadow-2xl bg-gradient-to-br from-[#0c152d] via-[#091024] to-[#060a17]">
        {/* Ambient Glows */}
        <div className="absolute -top-16 -right-16 w-52 h-52 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-52 h-52 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Top Badges: Campaign Tag & Fresh Referral Count */}
        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 flex items-center gap-1 shadow-sm">
              <Flame className="w-3 h-3 text-amber-400 animate-bounce" />
              1 INVITE = 1 BOX
            </span>
            <span className="text-[9px] font-bold text-slate-400 hidden xs:inline">Campaign</span>
          </div>

          <div className="bg-[#0e1935] border border-cyan-500/30 px-2.5 py-1 rounded-xl flex items-center gap-1.5 shadow-sm">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-black text-white font-cyber">{freshReferrals}</span>
            <span className="text-[9px] text-cyan-300 font-bold uppercase">New Invites</span>
          </div>
        </div>

        {/* Heading & Subtitle */}
        <div className="relative z-10 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="text-sm xs:text-base font-black text-white tracking-wide font-cyber">
              Mystery Crate Roadmap
            </h2>
            <span className="text-[9px] xs:text-[10px] bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-black px-1.5 py-0.2 rounded-md font-cyber shadow-sm">
              UP TO 15K POWER
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
            Invite friends to unlock progressive crates loaded with{' '}
            <strong className="text-amber-300">Mining Power</strong>,{' '}
            <strong className="text-emerald-300">USDT</strong>, and{' '}
            <strong className="text-cyan-300">GRAM</strong>!
          </p>
        </div>

        {/* ── 3. ACTIVE SPOTLIGHT BANNER (Ready to Open or Next Unlock) ── */}
        {claimableCrate ? (
          <div className="relative z-10 bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-blue-500/20 border-2 border-cyan-400 rounded-2xl p-3 mb-2 flex items-center justify-between gap-2.5 shadow-lg shadow-cyan-500/20 animate-pulse">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <CrateVisual
                tierId={claimableCrate.tierId}
                accentColor={claimableCrate.accentColor}
                glowColor={claimableCrate.glowColor}
                canClaim={true}
                size="sm"
              />
              <div className="flex flex-col text-left overflow-hidden">
                <span className="text-[9px] font-black text-amber-300 uppercase tracking-wider flex items-center gap-1 font-cyber">
                  <Sparkles className="w-3 h-3 text-amber-400 animate-spin" />
                  CRATE READY TO UNBOX!
                </span>
                <span className="text-xs font-black text-white truncate font-cyber">
                  {getCleanTierName(claimableCrate.tierName)} Crate
                </span>
                <span className="text-[9px] font-bold text-cyan-300 font-cyber">
                  {claimableCrate.guaranteedDrop}
                </span>
              </div>
            </div>

            <button
              onClick={() => handleOpenCrate(claimableCrate)}
              disabled={claiming}
              className="px-3.5 py-2.5 bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400 text-slate-950 font-black rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1 shrink-0 shadow-lg active:scale-95 transition-all cursor-pointer border border-white/60 font-cyber"
            >
              <Gift className="w-3.5 h-3.5 animate-bounce" />
              <span>UNBOX NOW!</span>
            </button>
          </div>
        ) : nextTier ? (
          <div className="relative z-10 bg-[#070b16]/95 border border-[#1e2c50] rounded-2xl p-2.5 mb-2 shadow-inner">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span className="text-[10px] font-black text-amber-300 uppercase tracking-wide font-cyber">
                  Next Unlock in {remainingForNext} Invite{remainingForNext > 1 ? 's' : ''}!
                </span>
              </div>
              <span className="text-[9px] font-bold text-cyan-400 font-cyber">
                {nextTier.guaranteedDrop}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-hidden flex-1">
                <CrateVisual
                  tierId={nextTier.tierId}
                  accentColor={nextTier.accentColor}
                  glowColor={nextTier.glowColor}
                  size="sm"
                />
                <div className="flex flex-col text-left overflow-hidden flex-1">
                  <span className="text-xs font-black text-white truncate font-cyber">
                    {getCleanTierName(nextTier.tierName)} Crate
                  </span>
                  <div className="w-full bg-slate-900/90 rounded-full h-1.5 mt-1 border border-slate-700/50 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, (freshReferrals / nextTier.requiredReferrals) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleShareToTelegram}
                className="px-3 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 shadow-md active:scale-95 transition-all cursor-pointer font-cyber"
              >
                <Share2 className="w-3 h-3" />
                <span>INVITE NOW</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Compact Toggle Button (Expand/Collapse in Earn section) */}
        {compact && (
          <button
            type="button"
            onClick={() => {
              playFeedback('tap');
              triggerHaptic('light');
              setIsExpanded(!isExpanded);
            }}
            className="w-full mt-1 py-2 px-3 rounded-xl bg-[#091226] hover:bg-[#0f1d3d] active:scale-98 border border-cyan-500/30 flex items-center justify-between text-cyan-300 font-black text-[11px] transition-all cursor-pointer shadow-md group relative z-10 font-cyber"
          >
            <span className="flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-12 transition-transform" />
              <span>
                {isExpanded ? 'Hide Crates Roadmap' : 'View Full 6-Crate Roadmap (1 → 150 Invites)'}
              </span>
            </span>
            <span className="flex items-center gap-1 text-[10px] text-cyan-400 font-mono">
              <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
              )}
            </span>
          </button>
        )}

        {/* ── 4. THE 6-CRATE MILESTONE CARDS (Vertical, Zero-Truncation, Pure Eye Candy!) ── */}
        {isExpanded && (
          <>
            <div className="grid grid-cols-2 gap-2 relative z-10 mt-3">
              {tiers.map((tier) => {
                const cleanName = getCleanTierName(tier.tierName);
                const progressPct = Math.min(
                  100,
                  Math.round((tier.progress / tier.requiredReferrals) * 100)
                );

                return (
                  <div
                    key={tier.tierId}
                    className={`relative rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between transition-all duration-200 border ${
                      tier.canClaim
                        ? 'bg-gradient-to-b from-[#14234d] to-[#0c1633] border-cyan-300 shadow-lg shadow-cyan-500/25 scale-[1.01]'
                        : tier.isClaimed
                        ? 'bg-[#080d1c]/80 border-[#1c2847] opacity-80'
                        : 'bg-[#090f22]/95 border-[#18233f] hover:border-[#263761]'
                    }`}
                    style={{
                      boxShadow: tier.canClaim
                        ? `0 0 18px ${tier.glowColor}`
                        : '0 4px 12px rgba(0,0,0,0.3)',
                    }}
                  >
                    {/* Top Row: Rarity Badge & Lock Status */}
                    <div className="flex items-center justify-between gap-1 mb-1.5 w-full">
                      <span
                        className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md font-cyber shadow-sm"
                        style={{
                          background: tier.canClaim
                            ? tier.accentColor
                            : `${tier.accentColor}25`,
                          color: tier.canClaim ? '#fff' : tier.accentColor,
                          border: `1px solid ${tier.accentColor}40`,
                        }}
                      >
                        {tier.rarityLabel}
                      </span>

                      {tier.isClaimed ? (
                        <span className="text-[9px] font-black text-emerald-400 flex items-center gap-0.5 font-cyber">
                          <CheckCircle2 className="w-3 h-3" /> Opened
                        </span>
                      ) : tier.isUnlocked ? (
                        <span className="text-[9px] font-black text-amber-300 animate-bounce font-cyber flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" /> READY
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1 font-mono">
                          <Lock className="w-2.5 h-2.5 text-slate-500" />
                          <span>
                            {tier.progress}/{tier.requiredReferrals}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Center: 3D Glowing Crate Visual */}
                    <div className="py-2 flex items-center justify-center">
                      <CrateVisual
                        tierId={tier.tierId}
                        accentColor={tier.accentColor}
                        glowColor={tier.glowColor}
                        canClaim={tier.canClaim}
                        isClaimed={tier.isClaimed}
                        size="md"
                      />
                    </div>

                    {/* Crate Title & Guaranteed Drop Pill (Never Truncates!) */}
                    <div className="text-center w-full my-1 space-y-1">
                      <h4 className="text-xs sm:text-[13px] font-black text-white tracking-wide font-cyber leading-tight">
                        {cleanName}
                      </h4>

                      <div className="inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded-lg bg-amber-400/10 border border-amber-400/25 text-amber-300 font-cyber font-bold text-[9px] xs:text-[9.5px]">
                        <Zap className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                        <span className="truncate">{tier.guaranteedDrop}</span>
                      </div>
                    </div>

                    {/* Bottom Action: Unbox Button or Clean Progress Bar */}
                    <div className="mt-2 w-full">
                      {tier.canClaim ? (
                        <button
                          onClick={() => handleOpenCrate(tier)}
                          disabled={claiming}
                          className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-md active:scale-95 transition-transform cursor-pointer border border-cyan-300 font-cyber"
                        >
                          <Sparkles className="w-3 h-3 animate-spin" />
                          <span>OPEN NOW!</span>
                        </button>
                      ) : tier.isClaimed ? (
                        <div className="w-full py-1.5 rounded-xl bg-[#0e1730] text-emerald-400 text-center font-bold text-[9px] uppercase border border-emerald-500/20 font-cyber">
                          Claimed ✓
                        </div>
                      ) : (
                        <div className="w-full bg-[#070b18] rounded-xl p-1.5 border border-[#141e38]">
                          <div className="flex items-center justify-between text-[8px] font-mono text-slate-400 px-0.5 mb-1">
                            <span>
                              {tier.progress}/{tier.requiredReferrals} Invites
                            </span>
                            <span className="text-cyan-400 font-bold">{progressPct}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── 5. INFINITE DOPAMINE LOOP CARD ── */}
            <div className="mt-3 relative z-10 p-2.5 rounded-2xl bg-[#060a16] border border-[#18233f] text-center flex items-center justify-between gap-2 shadow-inner">
              <div className="flex items-center gap-2 text-left">
                <span className="text-lg">♾️</span>
                <div>
                  <span className="block text-[10px] font-black text-white uppercase tracking-wider font-cyber">
                    Infinite Dopamine Loop
                  </span>
                  <span className="block text-[9px] text-slate-400">
                    Beyond 150 invites, earn +5,000 Power & 1 USDT for every 50 more friends!
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-1 rounded-lg shrink-0 font-cyber">
                Repeatable
              </span>
            </div>
          </>
        )}
      </div>

      {/* ── 6. FULL SCREEN CASINO ROULETTE UNBOX MODAL ── */}
      {isOpeningModal && activeTierToOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md animate-fadeIn select-none">
          <div className="relative w-full max-w-sm rounded-3xl bg-[#0b1226] border-2 border-cyan-400 p-5 text-white shadow-2xl overflow-hidden text-center">
            {/* Ambient Lighting */}
            <div className="absolute -top-16 -right-16 w-48 h-48 bg-cyan-500/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-purple-500/30 rounded-full blur-3xl pointer-events-none" />

            {/* Modal Header */}
            <div className="relative z-10 mb-4">
              <span className="text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 font-mono">
                {activeTierToOpen.badge} • UNBOXING
              </span>
              <h3 className="text-base font-black text-white mt-1 uppercase tracking-wide font-cyber">
                {getCleanTierName(activeTierToOpen.tierName)} Crate
              </h3>
            </div>

            {/* ── PHASE 1 & 2: CHARGING / ROULETTE REEL ── */}
            {unboxPhase !== 'revealed' ? (
              <div className="relative z-10 py-6">
                {/* 3D Animated Crate Box with Suspense Pulse */}
                <div className="relative w-28 h-28 mx-auto mb-4 flex items-center justify-center">
                  <div className="absolute -inset-2 rounded-3xl bg-cyan-500/30 blur-md animate-pulse" />
                  <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-[#13244e] to-[#0d1631] border-2 border-cyan-400 flex items-center justify-center shadow-2xl animate-bounce">
                    <CrateVisual
                      tierId={activeTierToOpen.tierId}
                      accentColor={activeTierToOpen.accentColor}
                      glowColor={activeTierToOpen.glowColor}
                      canClaim={true}
                      size="lg"
                    />
                  </div>
                </div>

                <div className="space-y-1 mb-4">
                  <span className="text-xs font-black text-cyan-300 uppercase tracking-widest block animate-pulse font-cyber">
                    {unboxPhase === 'charging' ? '⚡ CHARGING REEL...' : '🎰 SPINNING FOR LOOT...'}
                  </span>
                  <span className="text-[10px] text-slate-400 block font-mono">
                    Guaranteed: {activeTierToOpen.guaranteedDrop}
                  </span>
                </div>

                {/* Animated Horizontal Strip Container */}
                <div className="relative w-full h-16 bg-[#060a16] border-y-2 border-cyan-500/50 overflow-hidden flex items-center justify-center shadow-inner rounded-xl">
                  {/* Vertical Golden Payline Indicator */}
                  <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-1 bg-amber-400 z-20 shadow-[0_0_10px_#f59e0b]" />
                  <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-0 h-0 border-x-4 border-x-transparent border-t-6 border-t-amber-400 z-20" />
                  <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-0 h-0 border-x-4 border-x-transparent border-b-6 border-b-amber-400 z-20" />

                  {/* Scrolling Cards Strip */}
                  <div
                    className={`flex items-center gap-2 px-4 transition-transform duration-[3200ms] ease-out`}
                    style={{
                      transform:
                        unboxPhase === 'spinning' ? 'translateX(-1900px)' : 'translateX(0px)',
                    }}
                  >
                    {reelItems.map((item, i) => (
                      <div
                        key={i}
                        className="w-28 h-12 rounded-lg bg-[#0e1730] border border-cyan-500/40 shrink-0 flex items-center justify-center gap-1.5 px-2 shadow-sm font-cyber"
                      >
                        <span className="text-base">{item.icon}</span>
                        <div className="flex flex-col text-left overflow-hidden">
                          <span className="text-[9px] font-black text-white truncate max-w-[70px]">
                            {item.title}
                          </span>
                          <span className="text-[7px] font-mono text-cyan-300">{item.badge}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ── PHASE 3: WIN REVEAL CARD ── */
              <div className="relative z-10 py-2 animate-scaleUp">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 p-[2px] shadow-2xl mb-3">
                  <div className="w-full h-full rounded-2xl bg-[#090f24] flex items-center justify-center text-4xl">
                    👑
                  </div>
                </div>

                <span
                  className="text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full font-mono inline-block mb-1"
                  style={{
                    background: openingReward?.rarityColor || '#06b6d4',
                    color: '#fff',
                  }}
                >
                  {openingReward?.rarityLabel || 'WINNER'}
                </span>

                <h2 className="text-xl font-black text-white tracking-wide mb-1 font-cyber">
                  CONGRATULATIONS!
                </h2>
                <p className="text-xs text-amber-300 font-extrabold mb-4 font-cyber">
                  {openingReward?.summaryText}
                </p>

                {/* Won Single Prize Showcase Card */}
                <div className="p-3.5 rounded-2xl bg-[#080d1e] border border-amber-500/40 flex flex-col items-center mb-5 shadow-inner">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1 font-cyber">
                    {openingReward?.rewardPower && openingReward.rewardPower > 0
                      ? '⚡ Mining Hashrate'
                      : openingReward?.rewardUsdt && openingReward.rewardUsdt > 0
                      ? '💵 Cash Balance'
                      : '💎 Crypto Drop'}
                  </span>
                  <span className="text-2xl font-black text-amber-300 font-cyber">
                    {openingReward?.rewardPower && openingReward.rewardPower > 0
                      ? `+${openingReward.rewardPower.toLocaleString()} Power`
                      : openingReward?.rewardUsdt && openingReward.rewardUsdt > 0
                      ? `+$${openingReward.rewardUsdt.toFixed(2)} USDT`
                      : `+${openingReward?.rewardGram || 0.001} GRAM`}
                  </span>
                  <span className="text-[10px] text-emerald-400 font-semibold mt-1">
                    ✓ Credited directly to your account balance!
                  </span>
                </div>

                {/* CTA: Share to Telegram to Unlock Next Tier */}
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setIsOpeningModal(false);
                      handleShareToTelegram();
                    }}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer border border-emerald-300 font-cyber"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>SHARE & UNLOCK NEXT CRATE ➔</span>
                  </button>

                  <button
                    onClick={() => setIsOpeningModal(false)}
                    className="w-full py-2.5 rounded-xl bg-[#141e3a] hover:bg-[#1a274c] text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer font-cyber"
                  >
                    Equip & Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
