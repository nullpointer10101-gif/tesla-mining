import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Users, Copy, Check, Share2, Gift } from 'lucide-react';
import toast from 'react-hot-toast';
import { getActiveTelegramId } from '../services/telegram';

export const DiggoFriendsPage: React.FC = () => {
  const { state, claimReferralEarnings } = useGame();
  const [copied, setCopied] = useState(false);

  const activeUid = getActiveTelegramId();
  const inviteLink = `tg://resolve?domain=teslaFarmbot&start=${activeUid}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success('Invite link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    const text = encodeURIComponent('⚡ Join Tesla Mining! Start mining tokens and turn them into real withdrawable cash! +5,000 Power free:');
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${text}`;
    const tg = (window as any).Telegram?.WebApp;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  return (
    <div className="flex-1 flex flex-col px-4 pt-2 pb-2 max-w-md mx-auto w-full select-none text-white overflow-y-auto">
      {/* Title */}
      <h1 className="text-xl font-black text-center text-white mb-3 tracking-tight font-sans drop-shadow-md">
        Friends & Guild
      </h1>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-2.5 mb-3">
        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 shadow-lg">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Team Diggers</span>
          <span className="text-2xl font-black text-white font-sans mt-0.5 block">
            {state.tier1FriendsCount + state.tier2FriendsCount}
          </span>
          <span className="text-[10px] text-cyan-400 font-bold">10% Farm Bonus</span>
        </div>

        <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 shadow-lg">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Guild Profits</span>
          <span className="text-2xl font-black text-[#facc15] font-sans mt-0.5 block">
            ${state.totalReferralUsdt.toFixed(2)}
          </span>
          <span className="text-[10px] text-emerald-400 font-bold">Total Earned</span>
        </div>
      </div>

      {/* Claim Commission Box */}
      <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3.5 mb-3 space-y-2 shadow-lg">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-300 font-semibold">Unclaimed Guild Pool:</span>
          <span className="font-black text-[#facc15] font-mono">
            +${state.unclaimedReferralUsdt.toFixed(4)} USD
          </span>
        </div>

        <button
          onClick={claimReferralEarnings}
          className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border border-[#fef9c3] text-slate-950 font-black text-xs uppercase tracking-wide shadow-md active:scale-98"
        >
          Collect Guild Commission
        </button>
      </div>

      {/* Invite Link Card */}
      <div className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3.5 space-y-2 mb-3 shadow-lg">
        <span className="text-xs font-bold text-slate-300 uppercase block tracking-wider">
          Your Exclusive Diggo Invite Link
        </span>

        <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#0b0e1a] border border-[#1d263e]">
          <input
            type="text"
            readOnly
            value={inviteLink}
            className="w-full bg-transparent text-xs font-mono text-[#facc15] outline-none px-2 select-all"
          />
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg bg-slate-800 text-white"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleCopy}
            className="py-2 rounded-xl bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Link</span>
          </button>
          <button
            onClick={handleShare}
            className="py-2 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share to TG</span>
          </button>
        </div>
      </div>

      {/* Team Roster */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block px-1">
          Active Team Members ({state.friends.length})
        </span>

        {state.friends.map((friend) => (
          <div
            key={friend.id}
            className="bg-[#14192b]/95 border border-[#263152] rounded-2xl p-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#facc15] text-slate-950 font-black text-xs flex items-center justify-center">
                {friend.username.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="text-xs font-bold text-white block">@{friend.username}</span>
                <span className="text-[10px] text-cyan-400 font-mono">
                  {friend.isMining ? '⛏ Mining active' : '💤 Idle'} • {(friend.hashrateGh / 100).toFixed(2)} TH/s
                </span>
              </div>
            </div>

            <span className="text-xs font-black text-[#facc15] font-mono">
              +${friend.commissionEarnedUsdt.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
