import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Clock,
  CheckCircle2,
  Share2,
  Flame,
  Gift,
  DollarSign,
  Copy,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { TelegramService, triggerHaptic } from '../services/telegram';
import { playFeedback } from '../services/sound';

export interface StoryTemplate {
  id: string;
  title: string;
  tag: string;
  tagColor: string;
  imageUrl: string;
  fallbackImageUrl: string;
  caption: string;
  stickerText: string;
}

interface DailyStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  telegramId: string;
  onRewardClaimed?: (newBalance: number) => void;
}

export const DailyStoryModal: React.FC<DailyStoryModalProps> = ({
  isOpen,
  onClose,
  telegramId,
  onRewardClaimed,
}) => {
  const [templates, setTemplates] = useState<StoryTemplate[]>([
    {
      id: 'story_flash_deal',
      title: '🎁 Deposit $15 ➔ Get +$5 Free',
      tag: '⚡ FLASH DEAL',
      tagColor: 'from-amber-500 to-orange-500',
      imageUrl: 'https://tesla-mini-app.vercel.app/assets/stories/tesla_story_flash_deal.webp',
      fallbackImageUrl: 'https://tesla-mini-app.vercel.app/assets/stories/tesla_story_flash_deal.jpg',
      caption: '⚡ Tesla Mining Farm: Deposit $15 & get +$5.00 USDT Instant Withdrawable Bonus! Tap link to start 🚀',
      stickerText: 'Claim Free $5 Bonus ➔',
    },
    {
      id: 'story_superminer',
      title: '🤖 Tesla AI Superminer',
      tag: '🔥 10% DAILY',
      tagColor: 'from-cyan-500 to-blue-500',
      imageUrl: 'https://tesla-mini-app.vercel.app/assets/stories/tesla_story_superminer.webp',
      fallbackImageUrl: 'https://tesla-mini-app.vercel.app/assets/stories/tesla_story_superminer.jpg',
      caption: '🚀 Mined +100,000 GH/s on Tesla AI Cloud Hashrate! Cash out anytime from $0.10 USD 👇',
      stickerText: 'Start Mining Free ⚡',
    },
    {
      id: 'story_payout_vault',
      title: '💸 Instant On-Chain Payouts',
      tag: '✅ VERIFIED PROOF',
      tagColor: 'from-emerald-500 to-teal-500',
      imageUrl: 'https://tesla-mini-app.vercel.app/assets/stories/tesla_story_payout_vault.webp',
      fallbackImageUrl: 'https://tesla-mini-app.vercel.app/assets/stories/tesla_story_payout_vault.jpg',
      caption: '💸 Instant crypto payouts direct to wallet from $0.10! See live proofs @TeslaMiningPayouts 🛡️',
      stickerText: 'Withdraw My Balance 💸',
    },
  ]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('story_flash_deal');
  const [storyStatus, setStoryStatus] = useState<any>(null);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(0);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [hasSharedStory, setHasSharedStory] = useState<boolean>(false);

  // Load status and templates
  const loadStatus = async () => {
    try {
      const res = await api.getStoryStatus(telegramId);
      if (res && res.success) {
        setStoryStatus(res.story);
        setTimeRemainingSeconds(res.story.timeRemainingSeconds || 0);
        if (res.story.selectedTemplateId) {
          setSelectedTemplateId(res.story.selectedTemplateId);
        }
      }
    } catch (e) {
      console.warn('Failed to fetch story status:', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadStatus();
      api.getStoryTemplates().then((res) => {
        if (res?.templates && Array.isArray(res.templates) && res.templates.length > 0) {
          setTemplates(res.templates);
        }
      }).catch(() => {});
    }
  }, [isOpen, telegramId]);

  // Real-time ticking timer
  useEffect(() => {
    if (timeRemainingSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev <= 1) {
          loadStatus();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeRemainingSeconds]);

  if (!isOpen) return null;

  const currentTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0];
  const referralLink = `https://t.me/teslaFarmbot?start=${telegramId}`;

  // Format seconds into HH:MM:SS
  const formatTime = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Copy personal bot start link to clipboard
  const handleCopyLink = () => {
    triggerHaptic('light');
    playFeedback('tap');
    try {
      navigator.clipboard.writeText(referralLink);
      toast.success('Bot referral link copied to clipboard!', { icon: '📋' });
    } catch (_) {
      toast.error('Could not copy link');
    }
  };

  // 1-Click Native Telegram Story Share
  const handleShareStory = () => {
    triggerHaptic('medium');
    playFeedback('tap');

    const fullCaption = `${currentTemplate.caption}\n👉 ${referralLink}`;
    const shareMedia = currentTemplate.fallbackImageUrl || currentTemplate.imageUrl;

    const didShareNative = TelegramService.shareToStory(shareMedia, {
      text: fullCaption,
      widget_link: {
        url: referralLink,
        name: currentTemplate.stickerText || '⚡ Open Bot ➔',
      },
    });

    if (didShareNative) {
      toast.success('Telegram Story Creator opened with clickable bot link!', { icon: '🚀' });
      setHasSharedStory(true);
    } else {
      // Fallback: Copy link & open fallback Telegram share link
      try {
        navigator.clipboard.writeText(fullCaption);
      } catch (_) {}
      const fallbackUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(currentTemplate.caption)}`;
      TelegramService.openTelegramLink(fallbackUrl);
      toast.success('Story caption & bot link copied to clipboard!', { icon: '📋' });
      setHasSharedStory(true);
    }
  };

  // Start the 24-hour verification countdown
  const handleStartTimer = async () => {
    triggerHaptic('heavy');
    setIsStarting(true);
    const tId = toast.loading('Initiating 24h verification timer...');

    try {
      const res = await api.startStoryTimer(selectedTemplateId, telegramId);
      if (res && res.success) {
        toast.success('24h timer started! Return tomorrow to claim your $0.03 USDT.', { id: tId, icon: '⏳' });
        playFeedback('success');
        setStoryStatus(res.story);
        setTimeRemainingSeconds(res.story.timeRemainingSeconds || 86400);
      } else {
        toast.error(res?.error || 'Could not start timer', { id: tId });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to start story timer', { id: tId });
    } finally {
      setIsStarting(false);
    }
  };

  // Claim the $0.03 USDT
  const handleClaimReward = async () => {
    triggerHaptic('heavy');
    setIsClaiming(true);
    const tId = toast.loading('Claiming your $0.03 USDT reward...');

    try {
      const res = await api.claimStoryReward(telegramId);
      if (res && res.success) {
        playFeedback('coin');
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 },
        });
        toast.success(`🎉 $0.03 USDT added to your withdrawable balance!`, { id: tId, icon: '💸' });
        setStoryStatus(res.story);
        setTimeRemainingSeconds(0);
        setHasSharedStory(false);
        if (onRewardClaimed && typeof res.newBalance === 'number') {
          onRewardClaimed(res.newBalance);
        }
      } else {
        toast.error(res?.error || 'Claim failed', { id: tId });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to claim reward', { id: tId });
    } finally {
      setIsClaiming(false);
    }
  };

  const isPending = storyStatus?.status === 'PENDING' && timeRemainingSeconds > 0;
  const isClaimable = storyStatus?.status === 'CLAIMABLE' || (storyStatus?.status === 'PENDING' && timeRemainingSeconds <= 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#0F1219] border border-[#232938] rounded-3xl p-4 sm:p-6 shadow-2xl shadow-cyan-950/40 text-white overflow-hidden max-h-[92vh] flex flex-col">
        {/* Glow ambient header */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-gradient-to-b from-cyan-500/20 via-amber-500/10 to-transparent blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#181D2A] border border-[#2B354C] flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2.5 mb-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 via-amber-400 to-rose-500 p-0.5 shadow-lg shadow-cyan-500/30">
              <div className="w-full h-full bg-[#0F1219] rounded-[14px] flex items-center justify-center text-lg">
                📱
              </div>
            </div>
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0F1219] animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-extrabold text-base text-white tracking-wide">
                Daily Story Bounty
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-extrabold text-[10px] tracking-wider">
                +$0.03 USDT
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Post 1 story daily • 24h timer • Claim cash directly
            </p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto space-y-4 pr-0.5 flex-1 select-none">
          {/* Status banner */}
          {isClaimable ? (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-emerald-500/20 border border-emerald-500/50 flex items-center justify-between shadow-lg shadow-emerald-950/40 animate-pulse">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-base shadow">
                  🎁
                </div>
                <div>
                  <div className="font-black text-xs text-emerald-300 uppercase tracking-wide">
                    24h Verification Complete!
                  </div>
                  <div className="text-[11px] text-emerald-100 font-medium">
                    Your $0.03 USDT cash is ready to claim.
                  </div>
                </div>
              </div>
            </div>
          ) : isPending ? (
            <div className="p-3 rounded-2xl bg-[#161B28] border border-amber-500/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
                <div>
                  <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                    24-Hour Timer Active
                  </div>
                  <div className="font-mono font-black text-sm text-white">
                    {formatTime(timeRemainingSeconds)}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-mono">Reward</span>
                <span className="text-xs font-bold text-emerald-400">+$0.03 USDT</span>
              </div>
            </div>
          ) : null}

          {/* Template Selector Carousel */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Choose Story Banner
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                9:16 Vertical HD
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {templates.map((tpl) => {
                const isSelected = tpl.id === selectedTemplateId;
                return (
                  <button
                    key={tpl.id}
                    onClick={() => {
                      if (!isPending) {
                        setSelectedTemplateId(tpl.id);
                        triggerHaptic('light');
                      }
                    }}
                    disabled={isPending}
                    className={`relative rounded-xl overflow-hidden border transition-all text-left flex flex-col cursor-pointer ${
                      isSelected
                        ? 'border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)] scale-[1.02]'
                        : 'border-[#232938] opacity-70 hover:opacity-100 hover:border-slate-600'
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className="w-full aspect-[9/14] bg-slate-900 overflow-hidden relative">
                      <picture>
                        <source srcSet={tpl.imageUrl} type="image/webp" />
                        <img
                          src={tpl.fallbackImageUrl}
                          alt={tpl.title}
                          className="w-full h-full object-cover"
                        />
                      </picture>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                      <span className={`absolute top-1 left-1 px-1 py-0.5 rounded text-[8px] font-black uppercase text-white bg-gradient-to-r ${tpl.tagColor} shadow`}>
                        {tpl.tag}
                      </span>
                    </div>
                    {/* Caption label */}
                    <div className="p-1.5 bg-[#121622] text-[10px] font-bold text-white truncate">
                      {tpl.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Live Story Preview */}
          <div className="relative rounded-2xl overflow-hidden border border-[#232938] bg-[#0c0e15] shadow-inner p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                Live Story Preview
              </span>
              <span className="text-[9px] text-slate-500 font-mono">
                Auto-Includes Your Ref Link
              </span>
            </div>

            <div className="relative w-full aspect-[9/11] max-h-56 rounded-xl overflow-hidden border border-slate-800 shadow-md">
              <picture>
                <source srcSet={currentTemplate.imageUrl} type="image/webp" />
                <img
                  src={currentTemplate.fallbackImageUrl}
                  alt={currentTemplate.title}
                  className="w-full h-full object-cover"
                />
              </picture>

              {/* Story Overlay & Simulated Sticker */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40 flex flex-col justify-between p-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-amber-400 text-black flex items-center justify-center font-bold text-xs shadow">
                    ⚡
                  </div>
                  <span className="text-xs font-bold text-white drop-shadow">Tesla Mining</span>
                  <span className="text-[9px] text-slate-300 ml-auto drop-shadow">Just now</span>
                </div>

                {/* Simulated Link Sticker */}
                <div className="flex flex-col items-center gap-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-500/90 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/40 border border-cyan-200">
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{currentTemplate.stickerText}</span>
                  </div>
                  <p className="text-[10px] text-slate-200 font-medium text-center drop-shadow px-2 line-clamp-2">
                    {currentTemplate.caption}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Copy Bot Link Button */}
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 py-2 px-3 rounded-xl bg-[#141824] hover:bg-[#1a2030] border border-cyan-500/30 text-cyan-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-95 shadow-sm"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="truncate">Copy Direct Bot Link (t.me/teslaFarmbot?start={telegramId})</span>
              </button>
            </div>

            {/* Clickable Bot Notice */}
            <div className="mt-2 p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-[10.5px] text-cyan-200 flex items-start gap-2 leading-relaxed">
              <span className="text-sm shrink-0">💡</span>
              <div>
                <strong className="text-white">How viewers open the bot:</strong> In Telegram, tapping the photo pauses/skips. Viewers open your bot by tapping the blue <strong className="text-amber-300 underline">@teslaFarmbot</strong> link in the caption at the bottom, or the on-screen link sticker!
              </div>
            </div>
          </div>

          {/* How It Works Checklist */}
          <div className="p-3 rounded-2xl bg-[#141824] border border-[#202738] text-[11px] space-y-2">
            <div className="font-bold text-slate-300 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>How to Claim $0.03 USDT Every Day:</span>
            </div>
            <ul className="space-y-1.5 text-slate-400 pl-4 list-decimal text-[10px] leading-relaxed">
              <li>Tap <strong className="text-white">1-Click Share to Story</strong> to open Telegram Story Creator.</li>
              <li>Post the story on your Telegram account (free for all users).</li>
              <li>Tap <strong className="text-white">Start 24h Timer</strong> below to lock in verification.</li>
              <li>After 24 hours, tap <strong className="text-emerald-400 font-bold">Claim $0.03 USDT</strong> directly to your balance!</li>
            </ul>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="pt-3 border-t border-[#1E2536] mt-3 space-y-2">
          {isClaimable ? (
            <button
              onClick={handleClaimReward}
              disabled={isClaiming}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/40 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Gift className="w-4 h-4 fill-slate-950" />
              <span>{isClaiming ? 'Claiming Reward...' : 'Claim $0.03 USDT Now 💸'}</span>
            </button>
          ) : isPending ? (
            <div className="w-full py-3 px-4 rounded-2xl bg-[#141824] border border-amber-500/40 text-center">
              <div className="text-xs font-bold text-amber-300 flex items-center justify-center gap-1.5 mb-0.5">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                <span>Verification in Progress ({formatTime(timeRemainingSeconds)})</span>
              </div>
              <p className="text-[10px] text-slate-400">
                Keep the story active. Your $0.03 USDT will be ready to claim when the timer ends.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <button
                onClick={handleShareStory}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-cyan-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-cyan-500/30 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4 fill-slate-950" />
                <span>1-Click Share to Telegram Story</span>
              </button>

              <button
                onClick={handleStartTimer}
                disabled={isStarting}
                className="w-full py-2.5 rounded-xl bg-[#181D2A] hover:bg-[#202738] border border-[#2B354C] text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isStarting ? 'Starting Timer...' : 'I Have Posted — Start 24h Timer'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
