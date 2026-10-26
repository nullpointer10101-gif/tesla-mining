import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Gift, Zap, DollarSign, Lock, CheckCircle2, ChevronRight, ChevronDown, ChevronUp, Sparkles, Trophy, Flame, Share2, Volume2, VolumeX, Eye } from 'lucide-react';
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
  const [tiers, setTiers] = useState<CrateTier[]>([]);
  const [nextTier, setNextTier] = useState<CrateTier | null>(null);
  const [remainingForNext, setRemainingForNext] = useState(0);
  const [recentWins, setRecentWins] = useState<any[]>([]);

  // Modal / Roulette state
  const [isOpeningModal, setIsOpeningModal] = useState(false);
  const [activeTierToOpen, setActiveTierToOpen] = useState<CrateTier | null>(null);
  const [unboxPhase, setUnboxPhase] = useState<'charging' | 'spinning' | 'revealed'>('charging');
  const [openingReward, setOpeningReward] = useState<CrateReward | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [reelItems, setReelItems] = useState<any[]>([]);
  const [reelOffset, setReelOffset] = useState(0);

  const loadCratesStatus = async () => {
    try {
      const data = await api.getReferralCrates();
      if (data) {
        setFreshReferrals(data.freshReferrals || 0);
        setTiers(data.tiers || []);
        setNextTier(data.nextTier || null);
        setRemainingForNext(data.remainingForNext || 0);
        setRecentWins(data.recentGlobalWins || []);
      }
    } catch (e) {
      console.warn('Failed to load referral crates status:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCratesStatus();
    const interval = setInterval(loadCratesStatus, 15000);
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
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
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

      // Generate suspense roulette reel strip (35 cards) - Mostly Power!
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

  return (
    <div className="w-full space-y-3 mb-4 select-none">
      {/* ── 1. LIVE RECENT WINS TICKER (Social Proof Dopamine) ── */}
      <div className="w-full bg-[#070b16] border border-[#1b2746] rounded-2xl p-1.5 overflow-hidden shadow-inner flex items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
          LIVE DROPS
        </span>
        <div className="flex-1 overflow-x-auto no-scrollbar whitespace-nowrap text-[10px] font-mono text-slate-300">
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

      {/* ── 2. HERO CAMPAIGN BANNER ── */}
      <div className="relative rounded-3xl p-4 overflow-hidden border border-cyan-500/40 shadow-2xl bg-gradient-to-br from-[#0c152d] via-[#091024] to-[#060a17]">
        {/* Ambient Glows */}
        <div className="absolute -top-12 -right-12 w-44 h-44 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-44 h-44 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Tag & Fresh Counter */}
        <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-400 animate-bounce" />
              1 INVITE = 1 BOX
            </span>
            <span className="text-[9px] font-bold text-slate-400">Fresh Campaign</span>
          </div>

          <div className="bg-[#0e1935] border border-cyan-500/30 px-2.5 py-1 rounded-xl flex items-center gap-1.5 shadow-sm">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-black text-white font-cyber">{freshReferrals}</span>
            <span className="text-[9px] text-cyan-300 font-bold uppercase">New Invites</span>
          </div>
        </div>

        {/* Headline */}
        <h2 className="text-sm xs:text-base font-black text-white tracking-wide leading-tight mb-1 relative z-10 flex items-center gap-1.5">
          <span>Mystery Crate Roadmap</span>
          <span className="text-[10px] bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-black px-1.5 py-0.2 rounded-md">
            UP TO 15K POWER
          </span>
        </h2>
        <p className="text-[11px] text-slate-300 leading-relaxed mb-3 relative z-10">
          Invite friends to unlock progressive crates loaded with <strong className="text-amber-300">Mining Power</strong>, <strong className="text-emerald-300">USDT</strong>, and <strong className="text-cyan-300">GRAM</strong>!
        </p>

        {/* Dynamic Claimable Alert or Urgency Bar */}
        {tiers.some((t) => t.canClaim) ? (
          <div className="relative z-10 bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-blue-500/20 border-2 border-cyan-400 rounded-2xl p-2.5 mb-2 flex items-center justify-between gap-2 shadow-lg animate-pulse">
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                CRATE UNLOCKED & READY!
              </span>
              <span className="text-xs font-black text-white">
                {tiers.find((t) => t.canClaim)?.tierName} ({tiers.find((t) => t.canClaim)?.guaranteedDrop})
              </span>
            </div>

            <button
              onClick={() => {
                const c = tiers.find((t) => t.canClaim);
                if (c) handleOpenCrate(c);
              }}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400 text-slate-950 font-black rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1 shrink-0 shadow-lg active:scale-95 transition-all cursor-pointer border border-white/50"
            >
              <Gift className="w-3.5 h-3.5 animate-bounce" />
              <span>UNBOX NOW!</span>
            </button>
          </div>
        ) : nextTier ? (
          <div className="relative z-10 bg-[#070b16]/90 border border-amber-500/30 rounded-2xl p-2.5 mb-2 flex items-center justify-between gap-2 shadow-inner">
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-extrabold text-amber-300 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Next Unlock in {remainingForNext} Invite{remainingForNext > 1 ? 's' : ''}!
              </span>
              <span className="text-[11px] font-black text-white">
                {nextTier.tierName} ({nextTier.guaranteedDrop})
              </span>
            </div>

            <button
              onClick={handleShareToTelegram}
              className="px-3 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <Share2 className="w-3 h-3" />
              <span>INVITE NOW</span>
            </button>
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
            className="w-full mt-1 py-2 px-3 rounded-xl bg-[#091226] hover:bg-[#0f1d3d] active:scale-98 border border-cyan-500/30 flex items-center justify-between text-cyan-300 font-black text-[11px] transition-all cursor-pointer shadow-md group relative z-10"
          >
            <span className="flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-12 transition-transform" />
              <span>{isExpanded ? 'Hide Crates Roadmap' : 'View Full 6-Crate Roadmap (1 → 150 Invites)'}</span>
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

        {/* ── 3. MILESTONE CARDS GRID (Roadmap 1 -> 150) ── */}
        {isExpanded && (
          <>
            <div className="grid grid-cols-2 gap-2 relative z-10 mt-3">
              {tiers.map((tier) => {
                return (
                  <div
                    key={tier.tierId}
                    className={`relative rounded-2xl p-2.5 flex flex-col justify-between transition-all duration-200 border ${
                      tier.canClaim
                        ? 'bg-gradient-to-b from-[#13234d] to-[#0c1633] border-cyan-400 shadow-lg shadow-cyan-500/20 scale-101 animate-pulse'
                        : tier.isClaimed
                        ? 'bg-[#080d1c]/80 border-[#1c2847] opacity-75'
                        : 'bg-[#090f22]/90 border-[#18233f]'
                    }`}
                    style={{
                      boxShadow: tier.canClaim ? `0 0 16px ${tier.glowColor}` : 'none',
                    }}
                  >
                    {/* Top Badge & Target */}
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span
                        className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md font-mono"
                        style={{
                          background: tier.canClaim ? tier.accentColor : '#16213c',
                          color: tier.canClaim ? '#fff' : '#94a3b8',
                        }}
                      >
                        {tier.badge}
                      </span>

                      {tier.isClaimed ? (
                        <span className="text-[9px] font-bold text-emerald-400 flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Opened
                        </span>
                      ) : tier.isUnlocked ? (
                        <span className="text-[9px] font-black text-cyan-300 animate-bounce">
                          READY!
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-slate-500 flex items-center gap-0.5 font-mono">
                          <Lock className="w-2.5 h-2.5" /> {tier.progress}/{tier.requiredReferrals}
                        </span>
                      )}
                    </div>

                    {/* Crate Visual & Name (Clean, wrap naturally, NO ellipsis truncation) */}
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border ${
                          tier.canClaim
                            ? 'bg-gradient-to-tr from-cyan-600 to-blue-600 border-cyan-300 shadow-md animate-bounce'
                            : 'bg-[#0f1935] border-[#223157]'
                        }`}
                      >
                        {tier.icon}
                      </div>
                      <div className="flex flex-col text-left overflow-hidden min-w-0">
                        <span className="text-[11px] font-black text-white leading-tight">
                          {tier.tierName}
                        </span>
                        <span className="text-[9px] font-bold text-amber-400 font-mono">
                          {tier.guaranteedDrop}
                        </span>
                      </div>
                    </div>

                    {/* Action / Progress Button */}
                    {tier.canClaim ? (
                      <button
                        onClick={() => handleOpenCrate(tier)}
                        disabled={claiming}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-md active:scale-95 transition-transform cursor-pointer border border-cyan-300"
                      >
                        <Sparkles className="w-3 h-3 animate-spin" />
                        <span>OPEN NOW!</span>
                      </button>
                    ) : tier.isClaimed ? (
                      <div className="w-full py-1.5 rounded-xl bg-[#0e1730] text-emerald-400 text-center font-bold text-[9px] uppercase border border-emerald-500/20">
                        Opened ✓
                      </div>
                    ) : (
                      <div className="w-full bg-[#070b18] rounded-xl p-1 border border-[#141e38]">
                        <div className="flex items-center justify-between text-[8px] font-mono text-slate-400 px-1 mb-0.5">
                          <span>{tier.progress}/{tier.requiredReferrals} Invites</span>
                          <span className="text-cyan-400 font-bold">{Math.min(100, Math.round((tier.progress / tier.requiredReferrals) * 100))}%</span>
                        </div>
                        <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
                            style={{
                              width: `${Math.min(100, (tier.progress / tier.requiredReferrals) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* ── 4. INFINITE LOOP NOTICE ── */}
            <div className="mt-3 relative z-10 p-2.5 rounded-2xl bg-[#060a16] border border-[#18233f] text-center flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-left">
                <span className="text-base">♾️</span>
                <div>
                  <span className="block text-[10px] font-black text-white uppercase tracking-wider">
                    Infinite Dopamine Loop
                  </span>
                  <span className="block text-[9px] text-slate-400">
                    Beyond 150 invites, earn +5,000 Power & 1 USDT for every 50 more friends!
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-1 rounded-lg shrink-0">
                Repeatable
              </span>
            </div>
          </>
        )}
      </div>

      {/* ── 5. FULL SCREEN DOPAMINE CASINO ROULETTE UNBOX MODAL ── */}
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
              <h3 className="text-base font-black text-white mt-1 uppercase tracking-wide">
                {activeTierToOpen.tierName}
              </h3>
            </div>

            {/* ── PHASE 1 & 2: CHARGING / ROULETTE REEL ── */}
            {unboxPhase !== 'revealed' ? (
              <div className="relative z-10 py-6">
                {/* 3D Animated Crate Box with Suspense Pulse */}
                <div className="relative w-28 h-28 mx-auto mb-4 flex items-center justify-center">
                  <div className="absolute -inset-2 rounded-3xl bg-cyan-500/30 blur-md animate-pulse" />
                  <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-[#13244e] to-[#0d1631] border-2 border-cyan-400 flex items-center justify-center text-5xl shadow-2xl animate-bounce">
                    {activeTierToOpen.icon}
                  </div>
                </div>

                <div className="space-y-1 mb-4">
                  <span className="text-xs font-black text-cyan-300 uppercase tracking-widest block animate-pulse">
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
                      transform: unboxPhase === 'spinning' ? 'translateX(-1900px)' : 'translateX(0px)',
                    }}
                  >
                    {reelItems.map((item, i) => (
                      <div
                        key={i}
                        className="w-28 h-12 rounded-lg bg-[#0e1730] border border-cyan-500/40 shrink-0 flex items-center justify-center gap-1.5 px-2 shadow-sm"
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

                <h2 className="text-xl font-black text-white tracking-wide mb-1">
                  CONGRATULATIONS!
                </h2>
                <p className="text-xs text-amber-300 font-extrabold mb-4 font-cyber">
                  {openingReward?.summaryText}
                </p>

                {/* Won Single Prize Showcase Card */}
                <div className="p-3.5 rounded-2xl bg-[#080d1e] border border-amber-500/40 flex flex-col items-center mb-5 shadow-inner">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1">
                    {openingReward?.rewardPower && openingReward.rewardPower > 0
                      ? '⚡ Mining Hashrate'
                      : openingReward?.rewardUsdt && openingReward.rewardUsdt > 0
                      ? '💵 Cash Balance'
                      : '💎 Crypto Drop'}
                  </span>
                  <span className="text-2xl font-black text-amber-300 font-mono">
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
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer border border-emerald-300"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>SHARE & UNLOCK NEXT CRATE ➔</span>
                  </button>

                  <button
                    onClick={() => setIsOpeningModal(false)}
                    className="w-full py-2.5 rounded-xl bg-[#141e3a] hover:bg-[#1a274c] text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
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
