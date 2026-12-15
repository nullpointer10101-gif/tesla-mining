import React, { useState, useEffect } from 'react';
import { Link2, Users, Gift, Copy, Check, ChevronRight, Zap, DollarSign, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { getActiveTelegramId } from '../services/telegram';
import { playFeedback } from '../services/sound';
import { DopamineReferralCrates } from '../components/DopamineReferralCrates';

export const EarnPage: React.FC = () => {
  const { t } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<'invite' | 'bonuses'>('invite');
  const [activeLevel, setActiveLevel] = useState<1 | 2 | 3>(1);
  const [copied, setCopied] = useState(false);
  const [referralData, setReferralData] = useState<{
    referralLink: string;
    totalReferrals: number;
    directReferrals?: number;
    verifiedReferrals?: number;
    paidReferrals?: number;
    totalCommissionTokens: number;
    totalCommissionUsd: number;
    levelCounts?: { 1: number; 2: number; 3: number };
    levels: { 1: any[]; 2: any[]; 3: any[] };
  }>(() => {
    const uid = getActiveTelegramId();
    try {
      const cached = localStorage.getItem(`tesla_cache_referrals_${uid}`);
      if (cached) return JSON.parse(cached);
    } catch (_) {}
    return {
      referralLink: `https://t.me/teslaFarmbot?start=${uid}`,
      totalReferrals: 0,
      directReferrals: 0,
      verifiedReferrals: 0,
      paidReferrals: 0,
      totalCommissionTokens: 0,
      totalCommissionUsd: 0,
      levels: {
        1: [],
        2: [],
        3: [],
      },
    };
  });

  useEffect(() => {
    const uid = getActiveTelegramId();
    api.getReferrals(uid).then((data) => {
      if (data) {
        if (data.referralLink && data.referralLink.includes('startapp=')) {
          data.referralLink = data.referralLink.replace('startapp=', 'start=');
        }
        setReferralData(data);
        try {
          localStorage.setItem(`tesla_cache_referrals_${uid}`, JSON.stringify(data));
        } catch (_) {}
      }
    }).catch(() => {});
  }, []);

  const handleCopy = () => {
    playFeedback('coin');
    navigator.clipboard.writeText(referralData.referralLink);
    setCopied(true);
    toast.success(t.copied || 'Referral link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInviteTelegram = () => {
    playFeedback('tap');
    const text = encodeURIComponent('⚡ Join Tesla Mining! Start mining tokens and turn them into withdrawable cash! +5,000 Power free:');
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(referralData.referralLink)}&text=${text}`;
    if ((window as any).Telegram?.WebApp?.openTelegramLink) {
      (window as any).Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  const handleSwitchTab = (tab: 'invite' | 'bonuses') => {
    playFeedback('tab');
    setActiveSubTab(tab);
  };

  const handleSwitchLevel = (lvl: 1 | 2 | 3) => {
    playFeedback('select');
    setActiveLevel(lvl);
  };

  const currentLevelList = (referralData.levels[activeLevel] || [])
    .slice()
    .sort((a, b) => (Number(b.joinedAt) || 0) - (Number(a.joinedAt) || 0))
    .slice(0, 10);

  return (
    <div className="w-full max-w-md mx-auto px-2 sm:px-3 pt-1 pb-6 flex flex-col items-center select-none">
      {/* 1. Header Title */}
      <div className="flex items-center justify-center gap-2 mb-3">
        <h1 className="text-lg sm:text-xl font-black text-white tracking-wide drop-shadow-sm font-cyber">
          {t.navEarn || 'Earn'}
        </h1>
        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 border border-cyan-400/30">
          3-Tier Rewards
        </span>
      </div>

      {/* 2. Subtab Segmented Switcher */}
      <div className="w-full flex items-center bg-[#080d1c]/95 p-1 rounded-2xl border border-[#182444] mb-3.5 shadow-inner">
        <button
          onClick={() => handleSwitchTab('invite')}
          className={`flex-1 py-2 rounded-xl font-black text-xs tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'invite'
              ? 'bg-gradient-to-r from-[#162344] to-[#121c38] text-white shadow-md border border-cyan-500/35'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Gift className="w-3.5 h-3.5 text-cyan-400" />
          <span>{t.inviteAndCrates || 'Invite & Crates'}</span>
        </button>
        <button
          onClick={() => handleSwitchTab('bonuses')}
          className={`flex-1 py-2 rounded-xl font-black text-xs tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'bonuses'
              ? 'bg-gradient-to-r from-[#162344] to-[#121c38] text-white shadow-md border border-cyan-500/35'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t.bonusesTab || 'Bonuses'}</span>
        </button>
      </div>

      {activeSubTab === 'invite' ? (
        <div className="w-full space-y-3.5">
          {/* Dopamine Referral Crate Campaign Roadmap */}
          <DopamineReferralCrates referralLink={referralData.referralLink} compact={true} />

          {/* Team Summary Cards (Responsive 3-col) */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full">
            <div className="bg-gradient-to-b from-[#0b1329] to-[#070b18] border border-cyan-500/25 rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-center shadow-lg text-center min-w-0">
              <div className="flex items-center gap-1 text-slate-400 text-[9px] sm:text-[10px] font-bold uppercase mb-0.5 truncate max-w-full">
                <Users className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="truncate">{t.teamLabel || 'Team'}</span>
              </div>
              <span className="text-sm sm:text-base font-black text-white font-cyber truncate max-w-full">
                {referralData.totalReferrals || 0}
              </span>
              <span className="text-[8px] sm:text-[9px] text-emerald-400 font-bold truncate max-w-full">
                {referralData.verifiedReferrals || referralData.totalReferrals || 0} {t.verifiedLabel || 'Verified'}
              </span>
            </div>

            <div className="bg-gradient-to-b from-[#0b1329] to-[#070b18] border border-amber-500/25 rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-center shadow-lg text-center min-w-0">
              <div className="flex items-center gap-1 text-slate-400 text-[9px] sm:text-[10px] font-bold uppercase mb-0.5 truncate max-w-full">
                <Zap className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{t.power || 'Power'}</span>
              </div>
              <span className="text-sm sm:text-base font-black text-amber-400 font-cyber truncate max-w-full">
                +{((referralData.totalReferrals || 0) * 250).toLocaleString()}
              </span>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-medium truncate max-w-full">
                {t.hashBonusLabel || 'Hash Bonus'}
              </span>
            </div>

            <div className="bg-gradient-to-b from-[#0b1329] to-[#070b18] border border-emerald-500/25 rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-center shadow-lg text-center min-w-0">
              <div className="flex items-center gap-1 text-slate-400 text-[9px] sm:text-[10px] font-bold uppercase mb-0.5 truncate max-w-full">
                <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">{t.earnedLabel || 'Earned'}</span>
              </div>
              <span className="text-sm sm:text-base font-black text-emerald-400 font-cyber truncate max-w-full">
                ${(referralData.totalCommissionUsd || 0).toFixed(2)}
              </span>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-medium truncate max-w-full">
                {t.usdCashLabel || 'USD Cash'}
              </span>
            </div>
          </div>

          {/* Card: Personal Referral Link */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#0c152e] via-[#080e20] to-[#060915] border border-cyan-500/35 rounded-3xl p-3.5 sm:p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-slate-200 font-extrabold text-xs">
                {t.yourPersonalInviteLink || 'Your personal invite link'}
              </label>
              <span className="text-[9px] font-black text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-full">
                {t.powerPerFriend || '+250 Power / Friend'}
              </span>
            </div>

            {/* Input with Link + Copy Button */}
            <div className="flex items-center gap-2 bg-[#050914] border border-[#1a2748] rounded-2xl p-1.5 pl-3 mb-3">
              <span className="text-slate-300 font-cyber text-[11px] sm:text-xs truncate flex-1 min-w-0 select-all">
                {referralData.referralLink}
              </span>
              <button
                onClick={handleCopy}
                aria-label="Copy referral link"
                className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white flex items-center justify-center shrink-0 shadow-md active:scale-95 transition-transform cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            {/* Big 3D Tactile Button: INVITE FRIEND */}
            <button
              onClick={handleInviteTelegram}
              className="w-full py-3 sm:py-3.5 rounded-2xl font-black text-white text-xs sm:text-sm tracking-wider uppercase transition-all duration-150 cursor-pointer border border-cyan-300/50 active:translate-y-0.5 flex items-center justify-center gap-2 font-cyber"
              style={{
                background: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 50%, #0369a1 100%)',
                boxShadow: '0 4px 16px rgba(14,165,233,0.45)',
              }}
            >
              <Link2 className="w-4 h-4" />
              <span className="drop-shadow-sm">{t.inviteUnlockCrates || 'INVITE & UNLOCK CRATES'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Section: Your referrals by level */}
          <div className="space-y-2.5">
            <h3 className="text-slate-300 font-extrabold text-xs text-center tracking-wide">
              {t.yourReferralsByLevel || 'Your referrals by level'}
            </h3>

            {/* Level Selector Pills */}
            <div className="grid grid-cols-3 gap-1 bg-[#080d1c]/95 p-1 rounded-2xl border border-[#182444]">
              {([1, 2, 3] as const).map((lvl) => {
                const count = referralData.levelCounts?.[lvl] ?? (referralData.levels[lvl] || []).length;
                const pct = lvl === 1 ? '15%' : lvl === 2 ? '7%' : '2%';
                return (
                  <button
                    key={lvl}
                    onClick={() => handleSwitchLevel(lvl)}
                    className={`py-1.5 px-1 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1 min-w-0 ${
                      activeLevel === lvl
                        ? 'bg-gradient-to-r from-[#162344] to-[#121c38] text-white shadow-sm border border-cyan-500/35'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="truncate">L{lvl} ({pct})</span>
                    {count > 0 && (
                      <span className="px-1.5 py-0.2 bg-cyan-500/20 text-cyan-300 rounded-full text-[9px] font-bold shrink-0">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Referrals Table */}
            <div className="bg-[#090e1d]/95 border border-[#16213c] rounded-2xl overflow-hidden shadow-xl">
              {/* Header */}
              <div className="flex items-center justify-between px-3 sm:px-3.5 py-2 bg-[#0d1428] border-b border-[#16213c] text-[10px] sm:text-[11px] font-extrabold text-slate-400">
                <span>{t.partnerNode || 'Partner Node'}</span>
                <span>{t.commissionLabel || 'Commission'}</span>
              </div>

              {/* Rows */}
              <div className="divide-y divide-[#141d36]">
                {currentLevelList.length > 0 ? (
                  currentLevelList.map((ref: any, idx: number) => {
                    const tokensReward =
                      ref.commissionEarnedTokens ??
                      Math.floor((ref.commissionEarnedUsd || 0) * 10000);
                    const isPaid = Boolean(ref.isPaid || (ref.depositUsd && ref.depositUsd > 0));
                    return (
                      <div key={idx} className="flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2.5 text-xs hover:bg-[#0c1224]/50 transition-colors">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-xl bg-[#141d33] border border-[#232f52] flex items-center justify-center text-cyan-400 font-bold text-xs shrink-0">
                            {ref.name ? ref.name.charAt(0).toUpperCase() : 'M'}
                          </div>
                          <div className="flex flex-col text-left min-w-0 flex-1">
                            <span className="font-extrabold text-white tracking-wide text-[11px] truncate">
                              {ref.name}
                            </span>
                            <div className="flex items-center gap-1.5 text-[9px] truncate">
                              {isPaid ? (
                                <span className="text-amber-400 font-bold flex items-center gap-0.5 shrink-0">
                                  {t.paidMiner || '💎 Paid Miner'}
                                </span>
                              ) : ref.verified ? (
                                <span className="text-emerald-400 font-bold flex items-center gap-0.5 shrink-0">
                                  <Check className="w-2.5 h-2.5" /> {t.verifiedLabel || 'Verified'}
                                </span>
                              ) : (
                                <span className="text-cyan-400 font-medium shrink-0">{t.activeNode || 'Active Node'}</span>
                              )}
                              {ref.power ? (
                                <span className="text-slate-500 font-mono truncate">• {ref.power} Power</span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-cyber font-black text-cyan-400 block text-[11px] sm:text-xs">
                            +{tokensReward.toLocaleString()} Tokens
                          </span>
                          <span className="text-[9px] text-slate-400">
                            ${((tokensReward / 10000) || (ref.commissionEarnedUsd || 0)).toFixed(2)} USD
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-6 text-center text-slate-500 text-xs flex flex-col items-center gap-1.5">
                    <Users className="w-6 h-6 text-slate-600 mb-0.5" />
                    <span className="font-semibold text-slate-400">{t.noPartnersYet || `No partners in Level ${activeLevel} yet`}</span>
                    <span className="text-[11px] text-slate-500">{t.shareInvitePrompt || 'Share your invite link above to start earning cash & power rewards!'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Bonuses Subtab */
        <div className="w-full space-y-3 pb-3">
          <h2 className="text-[#38bdf8] font-extrabold text-[15px] tracking-wide text-left mb-1">
            {t.earnRewardsTitle || 'Earn Rewards for Inviting Friends!'}
          </h2>

          <div className="bg-[#0b1020] border border-[#1c2948] rounded-2xl p-4 shadow-xl space-y-3.5 text-xs text-slate-300">
            <p className="leading-relaxed">
              {t.earnRewardsBoost || 'Boost your AI Agent power by +250 Power for every partner who joins through your unique link and completes the 1-time channel verification!'}
            </p>

            <div className="p-3 rounded-xl bg-[#060914] border border-[#18233f] text-slate-300 space-y-1">
              <span className="font-extrabold text-white block">{t.botProtectionTitle || 'Bot Protection Notice'}</span>
              <p className="text-[11px] leading-relaxed text-slate-400">
                {t.botProtectionDesc || 'To dismiss bots and keep rewards legitimate, invited partners are counted and the +250 Power bonus is awarded as soon as your friend opens the app, verifies the 2 official channels, and claims their free 500 Power bonus.'}
              </p>
            </div>

            <p className="leading-relaxed">
              {t.firstDepositBonusDesc || 'Get 3,000 Power when your referred friend makes their first deposit — no matter the amount! (external deposits only)'}
            </p>

            <div className="space-y-1.5 pt-1">
              <p className="leading-relaxed">
                {t.ongoingCommissionDesc || 'Plus, earn ongoing commissions from all spending/deposits made by your referrals within the project:'}
              </p>
              <ul className="space-y-1.5 text-slate-200 font-medium pl-1 text-[11px]">
                <li>- {t.level1SpendDesc || '15% of the amount spent by your 1st-level referrals'}</li>
                <li>- {t.level2SpendDesc || '7% of the amount spent by your 2nd-level referrals'}</li>
                <li>- {t.level3SpendDesc || '2% of the amount spent by your 3rd-level referrals'}</li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-[#060914] border border-[#18233f] text-[11px] leading-relaxed text-slate-300">
              {t.rewardsCreditedNote || '*Rewards are credited instantly to your balance, and you can request a payout at any time.'}
            </div>

            <div className="flex items-start gap-2 text-[11px] text-amber-300/90 leading-relaxed pt-1">
              <span className="text-sm">⚠️</span>
              <p>{t.importantFraudNote || 'Important: To prevent fraud, the bonus for inviting a friend is awarded only after they start the Agent in the app.'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
