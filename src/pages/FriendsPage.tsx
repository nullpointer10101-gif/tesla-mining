import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Users, Copy, Check, Share2, Gift, DollarSign, Coins, Zap, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { getActiveTelegramId } from '../services/telegram';

export const FriendsPage: React.FC = () => {
  const { state, claimReferralEarnings } = useGame();
  const [copied, setCopied] = useState(false);

  const activeUid = getActiveTelegramId();
  const inviteLink = `tg://resolve?domain=teslaFarmbot&start=${activeUid}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success('Referral link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareTelegram = () => {
    const text = encodeURIComponent(
      `⚡ Start mining Tesla tokens and convert them to real cash! Get +5,000 Power free:`
    );
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${text}`;
    const tg = (window as any).Telegram?.WebApp;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  const totalFriends = state.tier1FriendsCount + state.tier2FriendsCount;
  const canClaim = state.unclaimedReferralTokens > 0 || state.unclaimedReferralUsdt > 0;

  return (
    <div className="flex flex-col px-4 pb-24 pt-3 max-w-md mx-auto w-full">
      {/* Title */}
      <div className="mb-3">
        <h1 className="text-lg font-black text-white tracking-tight flex items-center gap-1.5">
          <Users className="w-5 h-5 text-cyan-400" />
          <span>Refer & Earn Network</span>
        </h1>
        <p className="text-xs text-slate-400">
          Earn 10% Tier 1 + 3% Tier 2 compute dividends from your team
        </p>
      </div>

      {/* Referral Stats Summary Card */}
      <div className="glass-card rounded-3xl p-4 border border-cyan-500/20 bg-gradient-to-b from-slate-900 via-slate-900/90 to-[#070d1d] mb-4 shadow-xl">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
              Total Friends
            </span>
            <div className="text-2xl font-black text-white font-mono mt-0.5">
              {totalFriends}{' '}
              <span className="text-xs text-slate-400 font-normal">
                ({state.tier1FriendsCount} L1 • {state.tier2FriendsCount} L2)
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
              Total Earned
            </span>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
              ${state.totalReferralUsdt.toFixed(2)}{' '}
              <span className="text-xs text-emerald-400 font-bold">USDT</span>
            </div>
          </div>
        </div>

        {/* Claimable Commission Vault */}
        <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Unclaimed Referral Pool:</span>
            <div className="flex items-center gap-2 font-mono font-bold">
              <span className="text-cyan-400">+{state.unclaimedReferralTokens} $NEURON</span>
              <span className="text-emerald-400">+${state.unclaimedReferralUsdt.toFixed(2)} USDT</span>
            </div>
          </div>

          <button
            onClick={claimReferralEarnings}
            disabled={!canClaim}
            className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
              canClaim
                ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 active:scale-98'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/60'
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>CLAIM REFERRAL COMMISSION</span>
          </button>
        </div>
      </div>

      {/* Referral Link & Share Buttons */}
      <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 mb-4 space-y-2.5">
        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
          Your Exclusive Invite Link
        </span>

        <div className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-950 border border-slate-800">
          <input
            type="text"
            readOnly
            value={inviteLink}
            className="w-full bg-transparent text-xs font-mono text-cyan-300 outline-none px-2 select-all"
          />
          <button
            onClick={handleCopy}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleCopy}
            className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
          <button
            onClick={handleShareTelegram}
            className="py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-colors shadow-md shadow-cyan-500/20 active:scale-98"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share to TG</span>
          </button>
        </div>
      </div>

      {/* Commission Rules */}
      <div className="grid grid-cols-2 gap-2 mb-4 text-xs font-mono">
        <div className="p-3 rounded-2xl bg-cyan-950/20 border border-cyan-500/30">
          <div className="flex items-center gap-1.5 text-cyan-400 font-bold mb-1">
            <Zap className="w-4 h-4" />
            <span>Tier 1 Friends</span>
          </div>
          <p className="text-[11px] text-slate-300">
            • <span className="font-bold text-white">10%</span> of all farmed tokens
          </p>
          <p className="text-[11px] text-slate-300">
            • <span className="font-bold text-white">10%</span> on USDT node buys
          </p>
          <p className="text-[11px] text-slate-300">
            • <span className="font-bold text-cyan-400">+15 GH/s</span> per active user
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-purple-950/20 border border-purple-500/30">
          <div className="flex items-center gap-1.5 text-purple-400 font-bold mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Tier 2 Friends</span>
          </div>
          <p className="text-[11px] text-slate-300">
            • <span className="font-bold text-white">3%</span> secondary commission
          </p>
          <p className="text-[11px] text-slate-300">
            • Auto-credited to unharvested referral pool
          </p>
        </div>
      </div>

      {/* Friends List */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
          Connected Friends ({state.friends.length})
        </div>

        {state.friends.map((friend) => (
          <div
            key={friend.id}
            className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-800 text-cyan-400 flex items-center justify-center font-bold text-xs border border-slate-700">
                {friend.username.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white">@{friend.username}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                    Tier {friend.tier}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      friend.isMining ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'
                    }`}
                  />
                  <span>{friend.isMining ? 'Mining Active' : 'Idle'}</span>
                  <span>•</span>
                  <span>{friend.hashrateGh} GH/s</span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs font-bold font-mono text-emerald-400">
                +${friend.commissionEarnedUsdt.toFixed(2)}
              </span>
              <span className="text-[10px] text-slate-500 block font-mono">Earned</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
