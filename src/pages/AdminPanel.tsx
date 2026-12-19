import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, api } from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import {
  Share2,
  Zap,
  Lock,
  Radio,
  Users as UsersIcon,
  Wallet,
  ArrowDownToLine,
  Sliders,
  LogOut,
  RefreshCw,
  Search,
  Plus,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  Copy,
  Check,
  Send,
  Eye,
  Trash2,
  UserX,
  UserCheck,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Award,
  DollarSign,
  AlertTriangle,
  Activity,
  Database,
  Layers,
  Edit,
  Megaphone,
  Menu,
} from 'lucide-react';
import {
  AdminUser,
  DepositRecord,
  PayoutRecord,
  MathSettings,
  OverviewData,
} from '../components/admin/AdminTypes';
import { DeepUserModal } from '../components/admin/modals/DeepUserModal';
import { AdjustUserModal } from '../components/admin/modals/AdjustUserModal';
import { ManualDepositModal } from '../components/admin/modals/ManualDepositModal';
import { PayoutActionModal } from '../components/admin/modals/PayoutActionModal';
import { AutoMirrorWidget } from '../components/admin/AutoMirrorWidget';
import { ReferralCampaignView } from '../components/admin/views/ReferralCampaignView';

// STRICT SECURITY: Master receiving wallets locked permanently
export const LOCKED_MASTER_WALLETS = [
  {
    id: 'TON',
    network: 'TON Network',
    symbol: 'GRAM / TON',
    address: 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',
    badge: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    memoRequired: true,
  },
  {
    id: 'BSC',
    network: 'BNB Smart Chain (BEP20)',
    symbol: 'USDT / BNB',
    address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    memoRequired: false,
  },
  {
    id: 'TRON',
    network: 'Tron Network (TRC20)',
    symbol: 'USDT / TRX',
    address: 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
    badge: 'bg-red-500/10 text-red-400 border-red-500/30',
    memoRequired: false,
  },
  {
    id: 'SOLANA',
    network: 'Solana Network',
    symbol: 'SOL / USDT',
    address: 'Bpq8Z5oYmXMvu33aLGC8M9dBrj9AdX8qXZxXgtzYnXT2',
    badge: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    memoRequired: false,
  },
  {
    id: 'BASE',
    network: 'Base Network',
    symbol: 'ETH / USDC',
    address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
    badge: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    memoRequired: false,
  },
];

export const PREBUILT_TEMPLATES = [
  // ── 1. CHRISTMAS 10-DAY EVENT (2X IN 2 DAYS) ─────────────────────────────
  {
    "id": "christmas_50_roi_2days",
    "title": "🎅 Santa 10-Day Event: 100% ROI (2X in 2 Days)",
    "category": "XMAS 100% ROI",
    "tagColor": "text-red-400 bg-red-500/10 border-red-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/santa_christmas_promo.jpg",
    "message": "🎅 <b>SANTA 100% ROI VAULT — 2X IN 2 DAYS!</b> ✨\n\n⏳ <b>10-Day Christmas Event</b> • FCFS 1st 30,000 Users\n\n💰 <b>$50</b> ➔ $100\n💰 <b>$100</b> ➔ $200\n💰 <b>$250</b> ➔ $500\n👑 <b>$500</b> ➔ $1,000\n👑 <b>$1,000</b> ➔ $2,000\n\n✅ All coins auto-verified\n💎 Proofs: @TeslaMiningPayouts 👇",
    "button1Text": "🎁 Open Santa 2X Vault ➔",
    "button1Url": "https://tesla-mining.pages.dev/?campaign=christmas",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "🎁 Open Santa 2X Vault ➔",
    "buttonUrl": "https://tesla-mining.pages.dev/?campaign=christmas"
  },
  {
    "id": "christmas_whale_1k_vault",
    "title": "👑 Santa Whale Vault: $100 – $1,000 (2X in 2D)",
    "category": "XMAS VIP",
    "tagColor": "text-amber-400 bg-amber-500/10 border-amber-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/santa_christmas_promo.jpg",
    "message": "👑 <b>SANTA WHALE VAULT — 2X IN 2 DAYS!</b> 🚀\n\n⚡ Invest in <b>USDT, TON, ETH, BNB, TRX or SOL</b>:\n\n🔥 <b>$100</b> ➔ $200\n🔥 <b>$500</b> ➔ $1,000\n💎 <b>$1,000</b> ➔ $2,000\n\n⏳ Ends in 10 Days • Proofs: @TeslaMiningPayouts 👇",
    "button1Text": "🚀 Claim 2X in 2 Days ➔",
    "button1Url": "https://tesla-mining.pages.dev/?campaign=christmas",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "🚀 Claim 2X in 2 Days ➔",
    "buttonUrl": "https://tesla-mining.pages.dev/?campaign=christmas"
  },

  // ── 2. ACHIEVEMENTS & 3-MONTH LIVE MILESTONES ──────────────────────────────
  {
    "id": "achievement_50k_miners",
    "title": "🎉 Congrats! 50,000+ Miners Milestone Reached",
    "category": "ACHIEVEMENT",
    "tagColor": "text-amber-400 bg-amber-500/10 border-amber-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/tesla_gigafactory_planet.jpg",
    "message": "🎉🏆 <b>CONGRATS! 50,000+ MINERS ACHIEVED!</b> 🚀\n\nThank you to our growing global community — <b>50,000+ verified members</b> are now mining daily!\n\n✅ <b>Live Status:</b> 100% Online &amp; Paying\n⚡ <b>Start / Upgrade:</b> From just $5.00\n💎 <b>Live Proofs:</b> @TeslaMiningPayouts\n\nOpen your miner &amp; celebrate with daily rewards 👇",
    "button1Text": "🎉 Open My Miner ➔",
    "button1Url": "https://tesla-mining.pages.dev",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "🎉 Open My Miner ➔",
    "buttonUrl": "https://tesla-mining.pages.dev"
  },
  {
    "id": "achievement_3_months_live",
    "title": "🏆 3+ Months Live & Still Paying Every Day!",
    "category": "3-MONTH LIVE",
    "tagColor": "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/bitcoin_ledger_payout.jpg",
    "message": "🏆✅ <b>3+ MONTHS LIVE — STILL PAYING DAILY!</b> 💎\n\nWhile hype apps disappear in days, <b>Tesla Mining</b> has been running live for <b>3+ months</b> with real payouts every single day!\n\n💸 <b>Min Cashout:</b> Only $0.10\n🔐 <b>6 Networks:</b> TON, USDT, BNB, ETH, Base &amp; SOL\n💎 <b>Verify Anytime:</b> @TeslaMiningPayouts\n\nStart small with $5 or scale up your daily income 👇",
    "button1Text": "⚡ Start / Upgrade ($5+) ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=deposit",
    "button2Text": "💎 3-Month TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "⚡ Start / Upgrade ($5+) ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=deposit"
  },
  {
    "id": "achievement_payout_milestone",
    "title": "💎 Community Goal Completed — Non-Stop Payouts",
    "category": "ACHIEVEMENT",
    "tagColor": "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/tesla_supercharger_night.jpg",
    "message": "💎👏 <b>COMMUNITY MILESTONE COMPLETED!</b> ⚡\n\nHundreds of on-chain withdrawals delivered across <b>TON, USDT, BNB, ETH &amp; SOL</b> — fast, transparent, and verifiable!\n\n🔥 <b>Daily Yield:</b> 10% Daily on active hashrate\n💸 <b>Withdrawals:</b> Direct to your wallet from $0.10\n\nCheck live receipts or boost your speed now 👇",
    "button1Text": "💸 Open Payouts ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=payout",
    "button2Text": "💎 Live TX Channel",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "💸 Open Payouts ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=payout"
  },

  // ── 3. TRUST & LIVE PAYOUTS ──────────────────────────────────────────────
  {
    "id": "legit_verify_first_5",
    "title": "✅ Verify On-Chain First — Start From $5",
    "category": "TRUST & PROOF",
    "tagColor": "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/ethereum_security.jpg",
    "message": "✅ <b>CHECK THE BLOCKCHAIN BEFORE YOU DEPOSIT.</b> 💎\n\nEvery withdrawal is posted with a real TX hash in @TeslaMiningPayouts.\n\n⚡ Start small with <b>$5 USDT</b> (<b>50,000 GH/s</b> → <b>$0.50/day</b>)\n💸 Withdraw anytime from <b>$0.10</b> 👇",
    "button1Text": "⚡ Start With $5 ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=deposit",
    "button2Text": "💎 View Live TXs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "⚡ Start With $5 ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=deposit"
  },
  {
    "id": "legit_live_payouts",
    "title": "💸 Real On-Chain Payouts Live Now",
    "category": "LIVE PAYOUTS",
    "tagColor": "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/crypto_trading_chart.jpg",
    "message": "💸 <b>PAYOUTS ARE PROCESSING ON-CHAIN RIGHT NOW!</b> ⚡\n\n💎 All USDT, TON &amp; BNB withdrawals are verifiable in @TeslaMiningPayouts.\n\n🪙 Minimum cashout is just <b>$0.10</b> ✅ 👇",
    "button1Text": "💸 Open Payouts ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=payout",
    "button2Text": "💎 Check TX Channel",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "💸 Open Payouts ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=payout"
  },
  {
    "id": "legit_support_and_chains",
    "title": "🛡️ Multi-Chain Auto-Verify & 24/7 Support",
    "category": "TRUST & SUPPORT",
    "tagColor": "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/elon_interview_stage.jpg",
    "message": "🔐 <b>DEPOSITS AUTO-VERIFY ACROSS 6 NETWORKS!</b> ✅\n\n⚡ <b>TON, BSC (BEP20), TRON, Base, ETH &amp; Solana</b>\n\n💬 Need help? Message only @TeslaOfficalSupport\n⚠️ <i>We never ask for seed phrases or passwords.</i> 👇",
    "button1Text": "💬 Official Support",
    "button1Url": "https://t.me/TeslaOfficalSupport",
    "button2Text": "⚡ Open App",
    "button2Url": "https://tesla-mining.pages.dev",
    "buttonText": "💬 Official Support",
    "buttonUrl": "https://t.me/TeslaOfficalSupport"
  },

  // ── 4. INVESTMENT PLANS (SORTED $10 -> $25 -> $50 -> $100) ────────────────
  {
    "id": "legit_transparent_10_plan",
    "title": "⚡ $10 Miner = 100,000 GH/s ($1.00/Day)",
    "category": "PLAN • $10",
    "tagColor": "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/bitcoin_gold_coin.jpg",
    "message": "⚡ <b>SIMPLE, TRANSPARENT MINING MATH.</b> 📈\n\n🪙 <b>$1 = 10,000 GH/s</b> mining power\n🔥 Put in <b>$10</b> → <b>100,000 GH/s</b> → <b>$1.00/day</b> ($30/mo)\n\n✅ No hidden lockups — withdraw from <b>$0.10</b> 💸 👇",
    "button1Text": "⚡ Upgrade 100,000 GH/s ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=deposit",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "⚡ Upgrade 100,000 GH/s ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=deposit"
  },
  {
    "id": "legit_gigafactory_node_25",
    "title": "🚀 $25 Node = 250,000 GH/s ($2.50/Day)",
    "category": "PLAN • $25",
    "tagColor": "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/tesla_gigafactory_aerial.jpg",
    "message": "🚀 <b>STEP UP TO 250,000 GH/S ($2.50/DAY)!</b> 📈\n\n⚡ <b>$25 USDT</b> activates <b>250,000 GH/s</b> — mining <b>$75.00/month</b> automatically.\n\n💎 Verify live withdrawals anytime in @TeslaMiningPayouts 👇",
    "button1Text": "🚀 Activate 250k GH/s ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=deposit",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "🚀 Activate 250k GH/s ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=deposit"
  },
  {
    "id": "legit_pro_50_rig",
    "title": "🔥 $50 Pro Rig — 500,000 GH/s ($5.00/Day)",
    "category": "PLAN • $50",
    "tagColor": "text-purple-400 bg-purple-500/10 border-purple-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/elon_ted_keynote.jpg",
    "message": "🔥 <b>SCALE UP TO 500,000 GH/S ($5.00/DAY)!</b> 👑\n\n⚡ <b>$50</b> activates <b>500,000 GH/s</b> ($150/month) across TON, USDT, Base, ETH &amp; Solana.\n\n💎 Track every payout live in @TeslaMiningPayouts 📈 👇",
    "button1Text": "🔥 Activate 500k GH/s ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=deposit",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "🔥 Activate 500k GH/s ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=deposit"
  },
  {
    "id": "legit_cybertruck_100_cluster",
    "title": "👑 $100 Cluster = 1,000,000 GH/s ($10/Day)",
    "category": "PLAN • $100",
    "tagColor": "text-purple-400 bg-purple-500/10 border-purple-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/tesla_cybertruck_foundation.jpg",
    "message": "👑 <b>1,000,000 GH/S CLUSTER ($10.00/DAY)!</b> ⚡\n\n🪙 <b>$100</b> gives you <b>1,000,000 GH/s</b> ($300/month) of dedicated mining power.\n\n💸 Withdraw profits anytime from <b>$0.10</b> across TON, USDT, ETH, Base &amp; Solana 👇",
    "button1Text": "👑 Launch 1M GH/s ➔",
    "button1Url": "https://tesla-mining.pages.dev?mode=deposit",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "👑 Launch 1M GH/s ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?mode=deposit"
  },

  // ── 5. FREE CRYPTO, RETENTION & REINVEST ─────────────────────────────────
  {
    "id": "legit_referral_rush",
    "title": "🔥 Referral Rush — Earn Up to 5.00 GRAM",
    "category": "FREE CRYPTO",
    "tagColor": "text-amber-400 bg-amber-500/10 border-amber-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/starship_night_launch.jpg",
    "message": "🔥 <b>EARN CRYPTO WITH ZERO DEPOSIT!</b> 💎\n\n👥 Share your Referral Rush link — when friends join &amp; finish 3 quick promoter tasks, you unlock up to <b>5.00 GRAM</b> (paid in USDT or GRAM) 💸 👇",
    "button1Text": "🔥 Open Referral Rush ➔",
    "button1Url": "https://tesla-mining.pages.dev/?campaign=referral-rush",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "🔥 Open Referral Rush ➔",
    "buttonUrl": "https://tesla-mining.pages.dev/?campaign=referral-rush"
  },
  {
    "id": "legit_free_daily_tasks",
    "title": "⚡ Free Daily Power in Tasks (+1,000 GH/s)",
    "category": "FREE BOOST",
    "tagColor": "text-sky-400 bg-sky-500/10 border-sky-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/datacenter_servers.jpg",
    "message": "⚡ <b>BOOST YOUR MINER FOR FREE EVERY DAY!</b> ✨\n\n📺 Open <b>Tasks</b> and watch quick ads for <b>+25 Power</b> each (up to <b>40 ads = +1,000 Power/day</b>) at $0 cost 🪙 👇",
    "button1Text": "⚡ Open Free Tasks ➔",
    "button1Url": "https://tesla-mining.pages.dev?tab=tasks",
    "button2Text": "🚀 Deposit Power",
    "button2Url": "https://tesla-mining.pages.dev?mode=deposit",
    "buttonText": "⚡ Open Free Tasks ➔",
    "buttonUrl": "https://tesla-mining.pages.dev?tab=tasks"
  },
  {
    "id": "legit_daily_story_bounty",
    "title": "📣 Share Daily Story — Earn Free $0.03 USDT",
    "category": "DAILY BOUNTY",
    "tagColor": "text-amber-400 bg-amber-500/10 border-amber-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/mobile_trading_apps.jpg",
    "message": "📣 <b>GET PAID FOR SHARING ONE TELEGRAM STORY!</b> ✨\n\n💰 Post today's Tesla Mining story from the app and earn free withdrawable <b>$0.03 USDT</b> directly to your balance 👇",
    "button1Text": "📣 Post Daily Story ➔",
    "button1Url": "https://tesla-mining.pages.dev",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "📣 Post Daily Story ➔",
    "buttonUrl": "https://tesla-mining.pages.dev"
  },
  {
    "id": "legit_reinvest_compound",
    "title": "♻️ Compound Mined USD (+5% Extra Power)",
    "category": "COMPOUND",
    "tagColor": "text-teal-400 bg-teal-500/10 border-teal-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/crypto_laptop_trading.jpg",
    "message": "📈 <b>GROW YOUR HASHRATE USING YOUR MINED BALANCE!</b> ⚡\n\n💰 Reinvest <b>$1.00+</b> from your mined USD balance and get <b>+5% extra GH/s power</b> with zero deposit needed ✅ 👇",
    "button1Text": "♻️ Reinvest Balance ➔",
    "button1Url": "https://tesla-mining.pages.dev",
    "button2Text": "💎 Live TX Proofs",
    "button2Url": "https://t.me/TeslaMiningPayouts",
    "buttonText": "♻️ Reinvest Balance ➔",
    "buttonUrl": "https://tesla-mining.pages.dev"
  },
  {
    "id": "legit_miner_paused",
    "title": "⏰ Your 6h Mining Session Ended",
    "category": "WAKE UP",
    "tagColor": "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/tesla_optimus_robot.jpg",
    "message": "⚡ <b>YOUR MINER IS CURRENTLY IDLE!</b> ⛏️\n\n✨ Tap <b>Start Mining</b> to resume your 6-hour session and keep earning tokens every second 🪙 👇",
    "button1Text": "⚡ Restart Miner ➔",
    "button1Url": "https://tesla-mining.pages.dev",
    "button2Text": "🚀 Boost Power",
    "button2Url": "https://tesla-mining.pages.dev?mode=deposit",
    "buttonText": "⚡ Restart Miner ➔",
    "buttonUrl": "https://tesla-mining.pages.dev"
  },
  {
    "id": "legit_supercluster_uptime",
    "title": "🖥️ 24/7 Cloud Hashrate — Zero Hardware",
    "category": "INFRASTRUCTURE",
    "tagColor": "text-sky-400 bg-sky-500/10 border-sky-500/30",
    "photoUrl": "https://tesla-mining.pages.dev/assets/promos/asic_miner_racks.jpg",
    "message": "⚡ <b>MINE CRYPTO WITHOUT EXPENSIVE GPU RIGS!</b> ⛏️\n\n✅ No electricity bills, no hardware noise — just tap <b>Start Mining</b> every 6 hours and harvest real tokens 🪙 👇",
    "button1Text": "⚡ Open My Miner ➔",
    "button1Url": "https://tesla-mining.pages.dev",
    "button2Text": "📈 Upgrade Hashrate",
    "button2Url": "https://tesla-mining.pages.dev?mode=deposit",
    "buttonText": "⚡ Open My Miner ➔",
    "buttonUrl": "https://tesla-mining.pages.dev"
  }
];

export type MainTab =
  | 'overview'
  | 'users'
  | 'deposits'
  | 'withdrawals'
  | 'broadcast'
  | 'tasks'
  | 'campaigns'
  | 'referralCampaign'
  | 'settings';

interface AdminPanelProps {
  onClose: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose }) => {
  // Authentication
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const token = localStorage.getItem('tesla_admin_token');
    return Boolean(token && token !== 'tesla2026' && token !== 'tesla_admin_session_valid');
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Active Tab
  const [currentTab, setCurrentTab] = useState<MainTab>(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'users') return 'users';
    if (tabParam === 'withdrawals' || tabParam === 'payouts') return 'withdrawals';
    if (tabParam === 'broadcast') return 'broadcast';
    if (tabParam === 'deposits') return 'deposits';
    if (tabParam === 'settings') return 'settings';
    if (tabParam === 'tasks') return 'tasks';
    if (tabParam === 'campaigns' || tabParam === 'links') return 'campaigns';
    if (tabParam === 'referral-campaign' || tabParam === 'referralCampaign') return 'referralCampaign';
    return 'overview';
  });
  const [campaignSubTab, setCampaignSubTab] = useState<'overview' | 'payouts'>('overview');

  // Admin Tasks / Bounties
  const [adminTasks, setAdminTasks] = useState<any[]>([]);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingAdminTask, setEditingAdminTask] = useState<any | null>(null);
  const [taskForm, setTaskForm] = useState({
    id: '',
    title: '',
    category: 'promoter',
    rewardPower: 1000,
    target: 1.0,
    current: 0,
    maxClicks: 100,
    clicks: 0,
    active: true,
    icon: 'megaphone',
    link: '',
  });

  // Campaign Tracking Links State
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [campaignSearch, setCampaignSearch] = useState('');
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    slug: '',
    note: '',
  });
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Real Data (Direct from live DB)
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userTotal, setUserTotal] = useState<number>(0);
  const [userSearch, setUserSearch] = useState<string>('');
  const [quickBanId, setQuickBanId] = useState<string>('');
  const [isBackingUpDb, setIsBackingUpDb] = useState<boolean>(false);
  const [userFilter, setUserFilter] = useState<string>('all');
  const [userSortBy, setUserSortBy] = useState<string>('newest');
  const [userPage, setUserPage] = useState<number>(1);
  const [userLimit, setUserLimit] = useState<number>(50);
  const [userTotalPages, setUserTotalPages] = useState<number>(1);

  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [depositSearch, setDepositSearch] = useState<string>('');
  const [watcherStatus, setWatcherStatus] = useState<any>(null);
  const [isScanningChains, setIsScanningChains] = useState<boolean>(false);

  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [payoutStatusFilter, setPayoutStatusFilter] = useState<string>('PENDING');

  const [settings, setSettings] = useState<MathSettings | null>(null);
  // Maintenance Mode state
  const [maintenanceActive, setMaintenanceActive] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [isSavingMaintenance, setIsSavingMaintenance] = useState(false);

  // Daily Telegram Story Campaign state
  const [storyCampaignEnabled, setStoryCampaignEnabled] = useState(true);
  const [storyRewardUsd, setStoryRewardUsd] = useState(0.03);
  const [isSavingStorySettings, setIsSavingStorySettings] = useState(false);

  // Telegram Broadcast Form State
  const [hypeTemplate, setHypeTemplate] = useState(PREBUILT_TEMPLATES[0].id);
  const [hypeContent, setHypeContent] = useState(PREBUILT_TEMPLATES[0].message);
  const [hypePhotoUrl, setHypePhotoUrl] = useState((PREBUILT_TEMPLATES[0] as any).photoUrl || "AgACAgUAAxkDAAEECnNq6HtI1PIJXdG8E8398D7oRkEnzwACXRRrG_bDQVfp5JuG6mkP7AEAAwIAA3kAAz0E");
  const [hypeButtonText, setHypeButtonText] = useState(PREBUILT_TEMPLATES[0].button1Text || PREBUILT_TEMPLATES[0].buttonText);
  const [hypeButtonUrl, setHypeButtonUrl] = useState(PREBUILT_TEMPLATES[0].button1Url || PREBUILT_TEMPLATES[0].buttonUrl);
  const [hypeButton2Text, setHypeButton2Text] = useState((PREBUILT_TEMPLATES[0] as any).button2Text || '');
  const [hypeButton2Url, setHypeButton2Url] = useState((PREBUILT_TEMPLATES[0] as any).button2Url || '');
  const [hypeAudience, setHypeAudience] = useState('ALL');
  const [hypeEffectId, setHypeEffectId] = useState('5104841245755180586');
  const [isSendingHype, setIsSendingHype] = useState(false);
  const [testTelegramId, setTestTelegramId] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  interface BroadcastStats {
    id?: string;
    sent: number;
    failed: number;
    total: number;
    status?: string;
    targetAudience: string;
    timestamp: number;
    messagePreview?: string;
  }

  const [lastBroadcastResult, setLastBroadcastResult] = useState<BroadcastStats | null>(() => {
    try {
      const saved = localStorage.getItem('tesla_last_broadcast_stats');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [broadcastHistory, setBroadcastHistory] = useState<any[]>([]);
  const [isLoadingBroadcastHistory, setIsLoadingBroadcastHistory] = useState(false);

  // Modals
  const [inspectUser, setInspectUser] = useState<AdminUser | null>(null);
  const [adjustingUser, setAdjustingUser] = useState<AdminUser | null>(null);
  const [manualDepositOpen, setManualDepositOpen] = useState(false);
  const [payoutModalState, setPayoutModalState] = useState<{
    payout: PayoutRecord;
    action: 'APPROVE' | 'REJECT';
  } | null>(null);

  // Copy helper
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success('Address copied to clipboard');
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Auth Handlers
  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!passwordInput.trim()) return;
    setIsLoggingIn(true);
    try {
      const res = await adminApi.login(passwordInput.trim());
      if (res.success) {
        setIsAuthenticated(true);
        toast.success('Admin Control Authenticated');
        loadAllData();
      }
    } catch {
      toast.error('Invalid Credentials');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    adminApi.logout();
    setIsAuthenticated(false);
    toast('Logged out');
  };

  // Data Loading - 100% Real Live Database Connections
  const loadOverview = useCallback(async () => {
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (e) {
      console.error('Failed to load overview:', e);
    }
  }, []);

  const loadUsers = useCallback(async (customPage?: number) => {
    try {
      const p = customPage !== undefined ? customPage : userPage;
      const data = await adminApi.getUsers({
        search: userSearch,
        filter: userFilter,
        sortBy: userSortBy,
        page: p,
        limit: userLimit,
      });
      setUsers(data.users || []);
      setUserTotal(data.total || (data.users ? data.users.length : 0));
      setUserTotalPages(data.totalPages || 1);
    } catch (e) {
      console.error('Failed to load users:', e);
    }
  }, [userSearch, userFilter, userSortBy, userPage, userLimit]);

  const loadWatcherStatus = useCallback(async () => {
    try {
      const data = await adminApi.getAutoDepositStatus();
      setWatcherStatus(data);
    } catch (e) {
      // silent
    }
  }, []);

  const loadDeposits = useCallback(async () => {
    try {
      const list = await adminApi.getDeposits({ search: depositSearch });
      const realOnly = (list || []).filter(
        (d: any) =>
          !String(d.id || '').startsWith('dep_rec_') &&
          !String(d.txHash || '').startsWith('0x_bsc_verified_')
      );
      setDeposits(realOnly);
      loadWatcherStatus();
    } catch (e) {
      console.error('Failed to load deposits:', e);
    }
  }, [depositSearch, loadWatcherStatus]);

  const handleScanChainsNow = async () => {
    try {
      setIsScanningChains(true);
      const res = await adminApi.scanDepositsNow();
      toast.success(res.message || 'Blockchain scan finished successfully!');
      if (res.status) setWatcherStatus(res.status);
      loadDeposits();
      loadOverview();
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to trigger blockchain scan');
    } finally {
      setIsScanningChains(false);
    }
  };

  const loadPayouts = useCallback(async () => {
    try {
      const list = await adminApi.getPayouts({ status: payoutStatusFilter });
      setPayouts(list || []);
    } catch (e) {
      console.error('Failed to load payouts:', e);
    }
  }, [payoutStatusFilter]);

  const loadSettings = useCallback(async () => {
    try {
      const data = await adminApi.getSettings();
      setSettings(data.settings || {});
      const storyRes = await api.getStoryTemplates();
      if (storyRes?.settings) {
        setStoryCampaignEnabled(storyRes.settings.enabled !== false);
        setStoryRewardUsd(storyRes.settings.rewardUsd || 0.03);
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
    // Load maintenance state
    try {
      const m = await adminApi.getMaintenance();
      setMaintenanceActive(m?.maintenance?.active ?? m?.active ?? false);
      setMaintenanceMessage(m?.maintenance?.message ?? m?.message ?? '');
    } catch (_) { }
  }, []);

  const loadAdminTasks = useCallback(async () => {
    try {
      const data = await adminApi.getTasks();
      setAdminTasks(data?.tasks || data || []);
    } catch (e) {
      console.error('Failed to load tasks:', e);
    }
  }, []);

  const handleSaveAdminTask = async (task: any) => {
    try {
      await adminApi.saveTask(task);
      toast.success(editingAdminTask ? 'Task updated' : 'Task created');
      setTaskModalOpen(false);
      loadAdminTasks();
    } catch {
      toast.error('Failed to save task');
    }
  };

  const handleDeleteAdminTask = async (taskId: string) => {
    try {
      await adminApi.deleteTask(taskId);
      toast.success('Task deleted permanently!');
      loadAdminTasks();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleOpenCreateTask = () => {
    setEditingAdminTask(null);
    setTaskForm({
      id: `task_${Date.now()}`,
      title: '',
      category: 'promoter',
      rewardPower: 1000,
      target: 1.0,
      current: 0,
      maxClicks: 0,
      clicks: 0,
      active: true,
      icon: 'megaphone',
      link: '',
    });
    setTaskModalOpen(true);
  };

  const handleOpenEditTask = (t: any) => {
    setEditingAdminTask(t);
    setTaskForm({
      id: t.id,
      title: t.title,
      category: t.category || 'promoter',
      rewardPower: t.rewardPower || 1000,
      target: t.target || 1.0,
      current: t.current || 0,
      maxClicks: t.maxClicks !== undefined ? t.maxClicks : 100,
      clicks: t.clicks || 0,
      active: t.active !== false,
      icon: t.icon || 'megaphone',
      link: t.link || '',
    });
    setTaskModalOpen(true);
  };

  const handleResetTaskClicks = async (taskId: string) => {
    try {
      await adminApi.resetTaskClicks(taskId);
      toast.success('Clicks counter reset to 0! Task is active again.');
      loadAdminTasks();
    } catch {
      toast.error('Failed to reset clicks');
    }
  };

  const handleToggleTaskActive = async (taskId: string) => {
    try {
      const res = await adminApi.toggleTaskActive(taskId);
      toast.success(res.message || 'Task status updated');
      loadAdminTasks();
    } catch {
      toast.error('Failed to toggle task active');
    }
  };

  const handleReconcileDeposits = async () => {
    try {
      const res = await adminApi.reconcileDeposits();
      toast.success(res.message || 'Deposits synchronized successfully!');
      loadDeposits();
      loadOverview();
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to reconcile deposits');
    }
  };

  const handleSaveMaintenance = async (active: boolean, message: string) => {
    setIsSavingMaintenance(true);
    try {
      await adminApi.saveMaintenance({ active, message });
      setMaintenanceActive(active);
      setMaintenanceMessage(message);
      toast.success(active ? '🔴 Maintenance mode ENABLED — users now see maintenance page' : '✅ Maintenance mode DISABLED — platform is live');
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Failed to save maintenance settings');
    } finally {
      setIsSavingMaintenance(false);
    }
  };

  const handleSaveStorySettings = async (enabled: boolean, reward: number) => {
    setIsSavingStorySettings(true);
    try {
      const res = await adminApi.updateStorySettings({ enabled, rewardUsd: reward });
      if (res && res.success) {
        setStoryCampaignEnabled(res.settings.enabled !== false);
        setStoryRewardUsd(res.settings.rewardUsd);
        toast.success(`Daily Story Bounty updated: ${res.settings.enabled ? 'ACTIVE ($' + res.settings.rewardUsd.toFixed(2) + ')' : 'PAUSED'}`);
      }
    } catch (e: any) {
      toast.error('Failed to update story settings');
    } finally {
      setIsSavingStorySettings(false);
    }
  };

  const loadCampaigns = useCallback(async () => {
    try {
      const data = await adminApi.getCampaigns();
      setCampaigns(data || []);
    } catch (e) {
      console.error('Failed to load campaigns:', e);
    }
  }, []);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignForm.name.trim()) {
      toast.error('Please enter a campaign name');
      return;
    }
    try {
      setIsCreatingCampaign(true);
      const res = await adminApi.createCampaign(campaignForm);
      toast.success(res.message || 'Campaign tracking link created!');
      setCampaignModalOpen(false);
      setCampaignForm({ name: '', slug: '', note: '' });
      loadCampaigns();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create campaign');
    } finally {
      setIsCreatingCampaign(false);
    }
  };

  const handleDeleteCampaign = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete tracking link "${name}"?`)) return;
    try {
      await adminApi.deleteCampaign(id);
      toast.success('Tracking link deleted');
      loadCampaigns();
    } catch {
      toast.error('Failed to delete tracking link');
    }
  };

  const loadBroadcastHistory = useCallback(async () => {
    try {
      setIsLoadingBroadcastHistory(true);
      const res = await adminApi.getBroadcastHistory();
      const list = res?.history || res?.data?.history || (Array.isArray(res) ? res : []);
      setBroadcastHistory(list);
      if (list.length > 0) {
        setLastBroadcastResult((prev) => {
          const latest = list[0];
          const latestTime = latest.timestamp || latest.sentAt || 0;
          const sent = Number(latest.sentCount ?? latest.sent ?? 0);
          const failed = Number(latest.failedCount ?? latest.failed ?? 0);
          const total = Number(latest.totalCount ?? latest.total ?? (sent + failed));

          // If we have an active or same broadcast, always update with fresh numbers
          if (prev && prev.id && latest.id && prev.id !== latest.id && prev.timestamp > latestTime + 5000) {
            return prev;
          }

          const updated: BroadcastStats = {
            id: latest.id,
            sent,
            failed,
            total,
            status: latest.status,
            targetAudience: latest.targetAudience || 'ALL',
            timestamp: latestTime || Date.now(),
            messagePreview: latest.message ? String(latest.message).slice(0, 100) : undefined,
          };
          try {
            localStorage.setItem('tesla_last_broadcast_stats', JSON.stringify(updated));
          } catch { }
          return updated;
        });
      }
    } catch (e) {
      console.error('Failed to load broadcast history:', e);
    } finally {
      setIsLoadingBroadcastHistory(false);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setIsLoading(true);
    await Promise.allSettled([
      loadOverview(),
      loadUsers(),
      loadDeposits(),
      loadPayouts(),
      loadSettings(),
      loadAdminTasks(),
      loadCampaigns(),
      loadBroadcastHistory(),
    ]);
    setIsLoading(false);
  }, [loadOverview, loadUsers, loadDeposits, loadPayouts, loadSettings, loadAdminTasks, loadCampaigns, loadBroadcastHistory]);

  // Never show ads while Admin Panel is mounted
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__isAdminOpen = true;
    }
    return () => {
      if (typeof window !== 'undefined') {
        (window as any).__isAdminOpen = false;
      }
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();
      const refreshLiveStats = () => {
        if (typeof document !== 'undefined' && document.hidden) return;
        loadOverview();
        loadUsers();
      };
      const interval = setInterval(refreshLiveStats, 30000);
      const onVis = () => {
        if (typeof document !== 'undefined' && !document.hidden) {
          refreshLiveStats();
        }
      };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        clearInterval(interval);
        document.removeEventListener('visibilitychange', onVis);
      };
    }
  }, [isAuthenticated, loadAllData, loadOverview, loadUsers]);

  // Auto-resume live polling if a broadcast is still in-progress when page loads / tab switches
  useEffect(() => {
    if (!isAuthenticated) return;
    let resumeTimer: ReturnType<typeof setInterval> | null = null;
    let consecutiveErrors = 0;

    const startResumePolling = (broadcastId: string, total: number) => {
      resumeTimer = setInterval(async () => {
        try {
          const histRes = await adminApi.getBroadcastHistory();
          const list = histRes?.history || histRes?.data?.history || (Array.isArray(histRes) ? histRes : []);
          setBroadcastHistory(list);
          const current = list.find((h: any) => h.id === broadcastId) || list[0];
          consecutiveErrors = 0;
          if (current) {
            const curSent = Number(current.sentCount ?? current.sent ?? 0);
            const curFailed = Number(current.failedCount ?? current.failed ?? 0);
            const curTotal = Number(current.totalCount ?? current.total ?? total);
            const updated = {
              id: current.id,
              sent: curSent,
              failed: curFailed,
              total: curTotal,
              status: current.status,
              targetAudience: current.targetAudience || 'ALL',
              timestamp: current.timestamp || Date.now(),
            };
            setLastBroadcastResult(updated);
            try { localStorage.setItem('tesla_last_broadcast_stats', JSON.stringify(updated)); } catch { }
            if (current.status === 'COMPLETED' || current.status === 'FAILED' || (curSent + curFailed >= curTotal && curTotal > 0)) {
              if (resumeTimer) clearInterval(resumeTimer);
            }
          }
        } catch (_) {
          consecutiveErrors++;
          if (consecutiveErrors >= 10 && resumeTimer) clearInterval(resumeTimer);
        }
      }, 3000);
    };

    // Check on mount if there's an active broadcast that needs live tracking
    adminApi.getBroadcastHistory().then((histRes: any) => {
      const list = histRes?.history || histRes?.data?.history || (Array.isArray(histRes) ? histRes : []);
      const latest = list[0];
      if (latest) {
        const sent = Number(latest.sentCount ?? latest.sent ?? 0);
        const failed = Number(latest.failedCount ?? latest.failed ?? 0);
        const total = Number(latest.totalCount ?? latest.total ?? 0);
        const isActive = latest.status !== 'COMPLETED' && latest.status !== 'FAILED' && total > 0 && (sent + failed) < total;
        if (isActive) {
          startResumePolling(latest.id, total);
        }
      }
    }).catch(() => { });

    return () => { if (resumeTimer) clearInterval(resumeTimer); };
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && currentTab === 'users') loadUsers();
    if (isAuthenticated && currentTab === 'deposits') loadDeposits();
    if (isAuthenticated && currentTab === 'withdrawals') loadPayouts();
    if (isAuthenticated && currentTab === 'tasks') loadAdminTasks();
    if (isAuthenticated && currentTab === 'campaigns') loadCampaigns();
    if (isAuthenticated && currentTab === 'broadcast') loadBroadcastHistory();
  }, [isAuthenticated, currentTab, loadUsers, loadDeposits, loadPayouts, loadAdminTasks, loadCampaigns, loadBroadcastHistory]);

  // Operational Actions
  const handleSendTestBroadcast = async () => {
    if (!testTelegramId.trim()) {
      toast.error('Enter your Telegram numeric ID first');
      return;
    }
    if (!hypeContent.trim()) {
      toast.error('Message content cannot be empty');
      return;
    }
    setIsSendingTest(true);
    const tId = toast.loading(`Sending test notification to Telegram ID ${testTelegramId}...`);
    try {
      const buttons = [];
      if (hypeButtonText && hypeButtonUrl) {
        buttons.push({ text: hypeButtonText, url: hypeButtonUrl, isWebApp: true });
      }
      if (hypeButton2Text && hypeButton2Url) {
        buttons.push({ text: hypeButton2Text, url: hypeButton2Url });
      }
      const res: any = await adminApi.sendTestBroadcast({
        templateId: hypeTemplate,
        message: hypeContent,
        photoUrl: (hypePhotoUrl || '').trim(),
        buttons,
        testChatId: testTelegramId.trim(),
        messageEffectId: hypeEffectId,
      });
      toast.success(res?.message || `Test broadcast sent to ${testTelegramId}!`, { id: tId });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Test send failed. Verify your Telegram ID', { id: tId });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleSendHypeBroadcast = async () => {
    if (!hypeContent.trim()) {
      toast.error('Message content cannot be empty');
      return;
    }
    setIsSendingHype(true);
    const tId = toast.loading('Initiating broadcast transmission to miners...');
    try {
      const buttons = [];
      if (hypeButtonText && hypeButtonUrl) {
        buttons.push({ text: hypeButtonText, url: hypeButtonUrl, isWebApp: true });
      }
      if (hypeButton2Text && hypeButton2Url) {
        buttons.push({ text: hypeButton2Text, url: hypeButton2Url });
      }
      const res: any = await adminApi.broadcast({
        templateId: hypeTemplate,
        title: 'Telegram Announcement',
        message: hypeContent,
        photoUrl: (hypePhotoUrl || '').trim(),
        buttons,
        targetAudience: hypeAudience,
        sendToTelegram: true,
        messageEffectId: hypeEffectId,
      });

      const entry = res?.historyEntry || {};
      const tg = res?.tgResult || {};
      const total = Number(tg.total ?? entry.totalCount ?? totalUsersCount);

      const stats: BroadcastStats = {
        id: entry.id,
        sent: Number(tg.sent ?? entry.sentCount ?? 0),
        failed: Number(tg.failed ?? entry.failedCount ?? 0),
        total: total,
        status: entry.status || 'DISPATCHING',
        targetAudience: hypeAudience,
        timestamp: Date.now(),
        messagePreview: hypeContent.slice(0, 100),
      };

      setLastBroadcastResult(stats);
      try {
        localStorage.setItem('tesla_last_broadcast_stats', JSON.stringify(stats));
      } catch { }

      toast.success(
        `🚀 Broadcast Launched!\nDelivering to ${total.toLocaleString()} miners in background...`,
        { id: tId, duration: 5000 }
      );

      // Refresh broadcast history immediately
      await loadBroadcastHistory();

      // Live poll until broadcast completes — no hard cap, stops when done
      const broadcastId = entry.id;
      let consecutiveErrors = 0;
      const pollTimer = setInterval(async () => {
        try {
          const histRes = await adminApi.getBroadcastHistory();
          const list = histRes?.history || histRes?.data?.history || (Array.isArray(histRes) ? histRes : []);
          setBroadcastHistory(list);
          const current = list.find((h: any) => h.id === broadcastId) || list[0];
          consecutiveErrors = 0;
          if (current) {
            const curSent = Number(current.sentCount ?? current.sent ?? 0);
            const curFailed = Number(current.failedCount ?? current.failed ?? 0);
            const curTotal = Number(current.totalCount ?? current.total ?? total);
            const updated = {
              id: current.id,
              sent: curSent,
              failed: curFailed,
              total: curTotal,
              status: current.status,
              targetAudience: current.targetAudience || hypeAudience,
              timestamp: current.timestamp || Date.now(),
              messagePreview: hypeContent.slice(0, 100),
            };
            setLastBroadcastResult(updated);
            try { localStorage.setItem('tesla_last_broadcast_stats', JSON.stringify(updated)); } catch { }

            // Stop polling when broadcast is fully done
            if (current.status === 'COMPLETED' || current.status === 'FAILED' || (curSent + curFailed >= curTotal && curTotal > 0)) {
              clearInterval(pollTimer);
            }
          }
        } catch (_) {
          consecutiveErrors++;
          // Stop polling only after 10 consecutive network errors
          if (consecutiveErrors >= 10) clearInterval(pollTimer);
        }
      }, 3000);
    } catch (err: any) {
      console.error('Failed to send broadcast:', err);
      toast.error(err?.response?.data?.error || err?.message || 'Failed to send broadcast', { id: tId });
    } finally {
      setIsSendingHype(false);
    }
  };

  const handleApplyTemplate = (tmplId: string) => {
    const tmpl: any = PREBUILT_TEMPLATES.find((t) => t.id === tmplId);
    if (tmpl) {
      setHypeTemplate(tmplId);
      setHypeContent(tmpl.message);
      setHypePhotoUrl(tmpl.photoUrl || "");
      setHypeButtonText(tmpl.button1Text || tmpl.buttonText || '');
      setHypeButtonUrl(tmpl.button1Url || tmpl.buttonUrl || '');
      setHypeButton2Text(tmpl.button2Text || '');
      setHypeButton2Url(tmpl.button2Url || '');
      toast.success(`Loaded "${tmpl.title}"`);
    }
  };

  const handleApplyEmojiHook = (hook: string) => {
    setHypeContent((prev) => {
      const trimmed = prev.trim();
      const leadingMatch = trimmed.match(/^([\p{Extended_Pictographic}\u200d\ufe0f\s]+)/u);
      if (leadingMatch && leadingMatch[1].trim()) {
        return trimmed.replace(/^[\p{Extended_Pictographic}\u200d\ufe0f\s]+/u, `${hook} `);
      }
      return `${hook} ${trimmed}`;
    });
    toast.success(`Applied hook: ${hook}`);
  };

  const handleBanToggle = async (user: AdminUser) => {
    try {
      if (user.isBanned) {
        await adminApi.unbanUser(user.telegramId);
        toast.success(`User ${user.username ? '@' + user.username : user.telegramId} unbanned`);
      } else {
        const reason = prompt('Enter ban reason:', 'Automated anti-fraud flag');
        if (reason) {
          await adminApi.banUser(user.telegramId, reason);
          toast.success(`User ${user.username ? '@' + user.username : user.telegramId} banned`);
        }
      }
      loadUsers();
      loadOverview();
    } catch {
      toast.error('Action failed');
    }
  };

  const handleAdjustSubmit = async (data: {
    telegramId: string;
    usdDelta: number;
    tokensDelta: number;
    powerDelta: number;
    isAgentActive: boolean;
    resetSession: boolean;
    reason: string;
  }) => {
    try {
      await adminApi.adjustUser(data);
      toast.success('User power & balance adjusted');
      setAdjustingUser(null);
      loadUsers();
      loadOverview();
    } catch {
      toast.error('Adjustment failed');
    }
  };

  const handleManualDepositSubmit = async (data: any) => {
    try {
      await adminApi.manualDeposit(data);
      toast.success('Deposit credited & mining hashrate granted!');
      setManualDepositOpen(false);
      loadDeposits();
      loadOverview();
    } catch {
      toast.error('Manual credit failed');
    }
  };

  const handleDeleteDeposit = async (id: string) => {
    if (!window.confirm("Are you sure you want to void/delete this deposit and roll back the miner's balance and hashrate?")) return;
    try {
      await adminApi.deleteDeposit(id, true);
      toast.success('Deposit voided & balance/power rolled back!');
      loadDeposits();
      loadOverview();
      loadUsers();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Failed to void deposit');
    }
  };

  const handlePayoutActionSubmit = async (data: any) => {
    try {
      await adminApi.actionPayout(data);
      toast.success(`Withdrawal ${data.action.toLowerCase()}d`);
      setPayoutModalState(null);
      loadPayouts();
      loadOverview();
    } catch {
      toast.error('Action failed');
    }
  };

  const handleAutoRefundUnqualified = async () => {
    const pendingList = payouts.filter(
      (p) => p.status === 'PENDING' || p.status === 'PROCESSING'
    );
    if (pendingList.length === 0) {
      toast('No pending or processing withdrawal requests in queue.');
      return;
    }
    if (
      !window.confirm(
        `Auto-check ${pendingList.length} requests? Any user without verified deposit history (min $3.00) will be automatically refunded and rejected.`
      )
    ) {
      return;
    }
    let refunded = 0;
    for (const p of pendingList) {
      const u = users.find((user) => String(user.telegramId) === String(p.telegramId));
      if (!u || (u.totalDepositedUsd || 0) < 3.0) {
        try {
          await adminApi.actionPayout({
            payoutId: p.id,
            action: 'REJECT',
            rejectReason: 'Anti-fraud policy: Deposit verification required ($3 min)',
          });
          refunded++;
        } catch (err) {
          console.error('Failed to auto-refund payout', p.id, err);
        }
      }
    }
    toast.success(`🛡️ Auto-refund completed! ${refunded} unqualified requests rejected.`);
    loadPayouts();
    loadOverview();
  };

  const handleInspectPayoutUser = (p: any) => {
    const matched = users.find((u) => String(u.telegramId) === String(p.telegramId));
    if (matched) {
      setInspectUser(matched);
    } else {
      const fallbackUser: AdminUser = {
        telegramId: String(p.telegramId),
        username: p.username || '',
        fullName: p.fullName || p.username || 'Miner',
        usdBalance: p.amountUsd || 0,
        tokens: (p.amountUsd || 0) * 1000,
        power: 1000,
        isAgentActive: false,
        totalDepositedUsd: 0,
        totalWithdrawnUsd: 0,
        referralsCount: 0,
        createdAt: typeof p.timestamp === 'number' ? p.timestamp : Date.now(),
        verificationTag: 'UNVERIFIED',
        adminNotes: '',
      };

      adminApi
        .getUsers({ search: String(p.telegramId), limit: 1 })
        .then((res) => {
          if (res.users && res.users.length > 0) {
            setInspectUser(res.users[0]);
          } else {
            setInspectUser(fallbackUser);
          }
        })
        .catch(() => {
          setInspectUser(fallbackUser);
        });
    }
  };

  const handleExportCSV = () => {
    if (deposits.length === 0) {
      toast.error('No deposits to export');
      return;
    }
    const headers = ['ID', 'TelegramID', 'Network', 'AmountUSD', 'Status', 'TxHash', 'Date'];
    const rows = deposits.map((d) => [
      d.id,
      d.telegramId,
      d.network,
      d.amountUsd,
      d.status,
      d.txHash || '',
      d.createdAt ? new Date(d.createdAt).toISOString() : '',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `deposits_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Deposits exported to CSV');
  };

  const handleExportPayoutsCSV = () => {
    if (payouts.length === 0) {
      toast.error('No withdrawals to export');
      return;
    }
    const headers = ['ID', 'TelegramID', 'Network', 'DestinationAddress', 'AmountUSD', 'Status', 'TxHash', 'Date'];
    const rows = payouts.map((p) => [
      p.id,
      p.telegramId,
      p.network,
      `"${p.address || ''}"`,
      p.amountUsd,
      p.status,
      `"${p.txHash || ''}"`,
      new Date(p.timestamp || (p as any).createdAt || Date.now()).toISOString(),
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `withdrawals_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Withdrawals exported to CSV');
  };

  const handleExportUsersCSV = () => {
    if (users.length === 0) {
      toast.error('No miners to export');
      return;
    }
    const headers = ['TelegramID', 'Username', 'FullName', 'USDBalance', 'Tokens', 'PowerGHs', 'TotalDepositedUSD', 'TotalWithdrawnUSD', 'ReferralsCount', 'JoinedDate'];
    const rows = users.map((u) => [
      u.telegramId,
      `"${u.username || ''}"`,
      `"${u.fullName || ''}"`,
      u.usdBalance || 0,
      u.tokens || 0,
      u.power || 0,
      u.totalDepositedUsd || 0,
      u.totalWithdrawnUsd || 0,
      (u as any).referralsCount || 0,
      new Date(u.createdAt || Date.now()).toISOString(),
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `miners_crm_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Miners CRM exported to CSV');
  };

  // Metrics for Top Stat Bar (100% Real DB Data, Zero Mock Numbers)
  const metrics = overview?.metrics;
  const totalUsersCount = metrics?.totalUsers ?? (userTotal > 0 ? userTotal : users.length);
  const activeMinersCount = metrics?.activeMiners ?? 0;
  const joinedTodayCount = metrics?.joinedToday ?? 0;
  const onlineLast24hCount = metrics?.onlineLast24h ?? 0;
  const totalPowerNum = metrics?.totalPower ?? 0;
  const totalPowerDisplay = totalPowerNum.toLocaleString();
  const totalPowerTh = (totalPowerNum / 1000).toFixed(1);
  const totalDepositsOnChain = deposits.reduce((sum, d) => sum + (d.amountUsd || 0), 0);
  const totalWithdrawnOnChain = payouts.filter((p) => p.status === 'COMPLETED').reduce((sum, p) => sum + (p.amountUsd || 0), 0);
  const treasuryBalanceUsd = (deposits.length > 0
    ? totalDepositsOnChain - totalWithdrawnOnChain
    : (metrics?.treasuryBalanceUsd ?? 0)
  ).toFixed(2);
  const pendingPayoutsCount = metrics?.pendingPayoutsCount ?? payouts.filter((p) => p.status === 'PENDING' || p.status === 'PROCESSING').length;

  // Unauthenticated Gate
  if (!isAuthenticated) {
    return (
      <div className="w-full h-full min-h-screen bg-[#0A0B0E] text-white flex items-center justify-center p-4 font-sans select-none">
        <Toaster position="top-right" />
        <div className="w-full max-w-sm bg-[#12141A] border border-zinc-800 rounded-2xl p-6 space-y-5 shadow-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-base">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-white text-base tracking-wide">TESLA MINING</span>
                <span className="bg-amber-400 text-black font-extrabold text-[10px] px-2 py-0.5 rounded uppercase">
                  ADMIN CONTROL
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">Enter passcode to access control room</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              autoFocus
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Admin passcode..."
              className="w-full bg-[#181B22] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400 font-mono"
            />
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm uppercase tracking-wider transition-colors cursor-pointer shadow-md disabled:opacity-50"
            >
              {isLoggingIn ? 'AUTHENTICATING...' : 'ACCESS ADMIN PANEL'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div data-admin-panel="true" className="w-full min-h-screen bg-[#07090E] text-white font-sans flex flex-col lg:flex-row overflow-x-hidden">
      <Toaster position="top-right" />

      {/* MOBILE TOP NAVBAR (Only visible on screens smaller than lg) */}
      <div className="lg:hidden h-14 bg-[#0C0E14] border-b border-zinc-800/80 px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-black text-base border border-amber-500/30">
            ⚡
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-black text-white text-sm tracking-wider">TESLA MINING</span>
            <span className="bg-amber-400 text-black font-extrabold text-[9px] px-1.5 py-0.5 rounded uppercase">
              ADMIN
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAllData}
            disabled={isLoading}
            className="p-2 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            {mobileMenuOpen ? (
              <>
                <XCircle className="w-4 h-4" />
                <span>CLOSE</span>
              </>
            ) : (
              <>
                <Menu className="w-4 h-4" />
                <span>MENU</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* MOBILE HORIZONTAL PILL TAB BAR (INSTANT TAP TO ANY TAB ON MOBILE) */}
      <div className="lg:hidden bg-[#0A0C12] border-b border-zinc-800/80 px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar sticky top-14 z-30 shadow-md">
        {[
          { id: 'overview', label: 'Overview', icon: '📊' },
          { id: 'users', label: 'Users', icon: '👥', badge: totalUsersCount },
          { id: 'deposits', label: 'Deposits', icon: '💎', badge: deposits.length },
          { id: 'withdrawals', label: 'Withdrawals', icon: '💸', badge: pendingPayoutsCount, badgeColor: pendingPayoutsCount > 0 ? 'bg-red-500 text-white animate-pulse' : undefined },
          { id: 'broadcast', label: 'Broadcast', icon: '📢', badge: 'HUB' },
          { id: 'tasks', label: 'Tasks', icon: '🎯' },
          { id: 'campaigns', label: 'Links', icon: '🔗' },
          { id: 'settings', label: 'Settings', icon: '🔒' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setCurrentTab(t.id as any);
              setMobileMenuOpen(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all shrink-0 cursor-pointer active:scale-95 ${currentTab === t.id
                ? 'bg-amber-400 text-black shadow-md shadow-amber-400/20 font-black'
                : 'bg-[#12151E] text-zinc-400 border border-zinc-800 hover:text-white'
              }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
            {t.badge !== undefined && t.badge !== 0 && (
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-black ${currentTab === t.id ? 'bg-black/20 text-black' : (t.badgeColor || 'bg-amber-500/20 text-amber-300 border border-amber-500/30')
                }`}>
                {typeof t.badge === 'number' && t.badge > 999 ? `${(t.badge / 1000).toFixed(1)}k` : t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* MOBILE BACKDROP OVERLAY */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-45 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* =========================================================================
          LEFT SIDEBAR NAVIGATION (STICKY ON LAPTOP/DESKTOP, DRAWER ON MOBILE)
         ========================================================================= */}
      <aside
        className={`
          fixed lg:sticky top-0 left-0 h-screen z-50 lg:z-30
          w-[82vw] max-w-xs sm:w-64 xl:w-72 bg-[#0C0E15] border-r border-zinc-800/90
          flex flex-col justify-between shrink-0 select-none
          transition-transform duration-200 ease-in-out
          ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* SIDEBAR TOP: BRAND & LIVE DATABASE BADGE */}
        <div className="p-4 sm:p-5 border-b border-zinc-800/80 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center font-black text-xl shadow-lg shadow-amber-500/20 border border-amber-300/40">
                ⚡
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-white text-sm sm:text-base tracking-wider">
                    TESLA MINING
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="bg-amber-400 text-black font-black text-[9px] px-1.5 py-0.2 rounded uppercase tracking-wider">
                    SUPERADMIN v2.0
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">NODE #1</span>
                </div>
              </div>
            </div>
            {/* Close button for mobile drawer */}
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>

          {/* Live DB Connection Badge */}
          <div className="mt-3.5 px-3 py-1.5 rounded-lg bg-[#141822] border border-emerald-500/30 flex items-center justify-between">
            <span className="text-emerald-400 font-mono text-[11px] flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Database Synced
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">SSL 256</span>
          </div>
        </div>

        {/* SIDEBAR NAVIGATION ITEMS (SCROLLABLE VERTICALLY) */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          <div className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase px-2 mb-2">
            Navigation Menu
          </div>

          {/* Tab 1: Live Overview */}
          <button
            onClick={() => {
              setCurrentTab('overview');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'overview'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">📊</span>
              <span>Live Overview</span>
            </div>
          </button>

          {/* Tab 2: Telegram Users */}
          <button
            onClick={() => {
              setCurrentTab('users');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'users'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">👥</span>
              <span>Telegram Users</span>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${currentTab === 'users'
                  ? 'bg-black/20 text-black'
                  : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                }`}
            >
              {totalUsersCount.toLocaleString()}
            </span>
          </button>

          {/* Tab 3: Deposits */}
          <button
            onClick={() => {
              setCurrentTab('deposits');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'deposits'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">💎</span>
              <span>Deposits</span>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${currentTab === 'deposits'
                  ? 'bg-black/20 text-black'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                }`}
            >
              {deposits.length}
            </span>
          </button>

          {/* Tab 4: Withdrawals */}
          <button
            onClick={() => {
              setCurrentTab('withdrawals');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'withdrawals'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">💸</span>
              <span>Withdrawals</span>
            </div>
            {pendingPayoutsCount > 0 ? (
              <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-black animate-pulse shadow-sm shadow-red-500/40">
                {pendingPayoutsCount}
              </span>
            ) : (
              <span className="text-[10px] font-mono text-zinc-500">0</span>
            )}
          </button>

          {/* Tab 5: Telegram Broadcast */}
          <button
            onClick={() => {
              setCurrentTab('broadcast');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'broadcast'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">📢</span>
              <span>Telegram Broadcast</span>
            </div>
            <span
              className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${currentTab === 'broadcast'
                  ? 'bg-black/20 text-black'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
            >
              HUB
            </span>
          </button>

          {/* Tab 6: Tasks & Bounties */}
          <button
            onClick={() => {
              setCurrentTab('tasks');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'tasks'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">🎯</span>
              <span>Tasks & Bounties</span>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${currentTab === 'tasks'
                  ? 'bg-black/20 text-black'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
            >
              {adminTasks.length}
            </span>
          </button>

          {/* Tab 7: Tracking Links */}
          <button
            onClick={() => {
              setCurrentTab('campaigns');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'campaigns'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">🔗</span>
              <span>Tracking Links</span>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${currentTab === 'campaigns'
                  ? 'bg-black/20 text-black'
                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                }`}
            >
              {campaigns.length}
            </span>
          </button>

          {/* Tab 7b: Referral Campaign */}
          <button
            onClick={() => {
              setCurrentTab('referralCampaign');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'referralCampaign'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">🔥</span>
              <span>Referral Campaign</span>
            </div>
            <span
              className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${currentTab === 'referralCampaign'
                  ? 'bg-black/20 text-black'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
            >
              RUSH
            </span>
          </button>

          {/* Tab 8: Locked Wallets & Settings */}
          <button
            onClick={() => {
              setCurrentTab('settings');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${currentTab === 'settings'
                ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20 font-black'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-base">🔒</span>
              <span>Locked Wallets & Settings</span>
            </div>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${currentTab === 'settings'
                  ? 'bg-black/20 text-black'
                  : 'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}
            >
              SAFE
            </span>
          </button>
        </div>

        {/* SIDEBAR FOOTER: TELEMETRY & CONTROLS */}
        <div className="p-3 sm:p-4 border-t border-zinc-800/80 bg-[#0A0C12]/90 space-y-2.5 shrink-0">
          {/* Platform Treasury & Miners Quick Glance */}
          <div className="bg-[#12151E] rounded-xl p-2.5 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold text-zinc-400 uppercase">Platform Treasury</div>
              <div className="text-sm font-black text-emerald-400">${treasuryBalanceUsd}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold text-zinc-400 uppercase">Verified Miners</div>
              <div className="text-sm font-black text-amber-400">{totalUsersCount}</div>
            </div>
          </div>

          {/* Refresh Action */}
          <button
            onClick={loadAllData}
            disabled={isLoading}
            className="w-full py-2 rounded-xl bg-[#161924] hover:bg-zinc-800 text-zinc-200 hover:text-white font-bold text-xs uppercase border border-zinc-700/80 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
            {isLoading ? 'SYNCING DATABASE...' : 'REFRESH ALL DATA'}
          </button>

          {/* Bottom Actions Row: Close/Exit & Logout */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onClose}
              className="py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs uppercase border border-zinc-800 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>✕</span>
              <span>BACK TO APP</span>
            </button>
            <button
              onClick={handleLogout}
              className="py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold text-xs uppercase border border-red-500/30 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>LOGOUT</span>
            </button>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          RIGHT MAIN WORKSPACE (LAPTOP/DESKTOP OPTIMIZED LAYOUT)
         ========================================================================= */}
      <main className="flex-1 min-w-0 bg-[#07090E] flex flex-col min-h-[calc(100vh-3.5rem)] lg:h-screen lg:overflow-y-auto pb-16 lg:pb-8">
        {/* TOP STATUS BREADCRUMB BAR (DESKTOP) */}
        <header className="hidden lg:flex h-16 bg-[#0C0E14]/90 backdrop-blur-md border-b border-zinc-800/80 px-6 xl:px-8 items-center justify-between sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-zinc-500 text-xs font-mono uppercase tracking-wider">
              ADMIN CONSOLE
            </span>
            <span className="text-zinc-600">/</span>
            <span className="text-amber-400 text-sm font-black uppercase tracking-wider flex items-center gap-1.5">
              {currentTab === 'overview' && '📊 Live Overview & Locked Wallets'}
              {currentTab === 'users' && '👥 Telegram Users Directory'}
              {currentTab === 'deposits' && '💎 Real Deposits Ledger'}
              {currentTab === 'withdrawals' && '💸 Withdrawals Queue & Approval'}
              {currentTab === 'broadcast' && '📢 Telegram Broadcast Hub'}
              {currentTab === 'tasks' && '🎯 Tasks & Bounties Manager'}
              {currentTab === 'campaigns' && '🔗 Traffic & Campaign Tracking Links'}
              {currentTab === 'referralCampaign' && '🔥 Referral Campaign (Referral Rush)'}
              {currentTab === 'settings' && '🔒 Locked Wallets & Platform Math'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] text-zinc-500 font-mono">SERVER STATUS</div>
              <div className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE (100% HEALTH)
              </div>
            </div>
            <button
              onClick={async () => {
                try {
                  setIsBackingUpDb(true);
                  const res = await adminApi.backupDatabaseNow();
                  toast.success(res?.message || 'Backup snapshot saved!');
                } catch {
                  toast.error('Backup failed');
                } finally {
                  setIsBackingUpDb(false);
                }
              }}
              disabled={isBackingUpDb}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold text-xs uppercase border border-emerald-500/40 flex items-center gap-1.5 cursor-pointer"
              title="Save an immediate database snapshot backup"
            >
              {isBackingUpDb ? 'SAVING...' : 'BACKUP DB'}
            </button>
            <button
              onClick={loadAllData}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-lg bg-[#181B22] hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase border border-zinc-700/80 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
              SYNC
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
            >
              EXIT
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT AREA */}
        <div className="p-3 sm:p-5 lg:p-8 space-y-5 sm:space-y-6 max-w-[1600px] w-full mx-auto">
          {/* TOP 5 KPI STAT CARDS (REAL LIVE DATABASE DATA) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-4">
            {/* Card 1: Total Real Users */}
            <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-amber-500 shadow-sm">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                TELEGRAM USERS
              </span>
              <div className="text-xl sm:text-2xl font-black text-white mt-1">
                {totalUsersCount.toLocaleString()}
              </div>
              <span className="text-[10px] text-emerald-400 font-medium">Verified Telegram accounts</span>
            </div>

            {/* Card 2: Joined Today */}
            <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-purple-500 shadow-sm">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                JOINED TODAY
              </span>
              <div className="text-xl sm:text-2xl font-black text-purple-400 mt-1">
                {joinedTodayCount}
              </div>
              <span className="text-[10px] text-zinc-500">New signups today</span>
            </div>

            {/* Card 3: Online / Mining Today */}
            <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-emerald-500 shadow-sm">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                <span>ACTIVE / ONLINE</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">
                {activeMinersCount} <span className="text-xs font-normal text-zinc-400">({onlineLast24hCount} online 24h)</span>
              </div>
              <span className="text-[10px] text-zinc-500">Active mining sessions</span>
            </div>

            {/* Card 4: Platform Treasury */}
            <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-emerald-400 shadow-sm">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                PLATFORM TREASURY
              </span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">
                ${treasuryBalanceUsd}
              </div>
              <span className="text-[10px] text-zinc-500">Total deposited - paid</span>
            </div>

            {/* Card 5: Pending Withdrawals */}
            <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-red-500 shadow-sm">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                PENDING PAYOUTS
              </span>
              <div className="text-xl sm:text-2xl font-black text-red-400 mt-1">
                {pendingPayoutsCount}
              </div>
              <span className="text-[10px] text-zinc-500">Awaiting approval</span>
            </div>
          </div>

          {/* =========================================================================
              ACTIVE TAB CONTENTS (WIDE WORKSPACE)
             ========================================================================= */}
          {currentTab === 'overview' && (
            <div className="space-y-6">
              {/* PERMANENT MASTER WALLETS CARD */}
              <div className="bg-[#12141A] border border-emerald-500/30 rounded-xl p-5 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xl font-bold">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-white font-extrabold text-base tracking-wide">
                          Master Receiving Wallets (Permanently Locked)
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black border border-emerald-500/30 flex items-center gap-1">
                          🔒 IMMUTABLE
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        All deposit receiving addresses are hard-locked in server constants and database schemas. No admin or API can modify or redirect them.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Grid of 5 Locked Wallets */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {LOCKED_MASTER_WALLETS.map((w) => (
                    <div
                      key={w.id}
                      className="bg-[#161822] border border-zinc-800 rounded-lg p-3.5 space-y-2 hover:border-zinc-700 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-white text-xs flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          {w.network}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${w.badge}`}>
                          {w.symbol}
                        </span>
                      </div>

                      <div className="bg-[#0D0F17] border border-zinc-800 rounded p-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-zinc-300 text-[11px] truncate select-all">
                          {w.address}
                        </span>
                        <button
                          onClick={() => handleCopy(w.address)}
                          className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-[10px] shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedText === w.address ? 'COPIED' : 'COPY'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-zinc-500">
                        <span>Status: <strong className="text-emerald-400 font-bold">🔒 LOCKED</strong></span>
                        {w.memoRequired && <span className="text-amber-400 font-bold">Requires Memo (User TG ID)</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* LIVE PLATFORM METRICS SUMMARY */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#12141A] border border-zinc-800 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    NETWORK HASHRATE VELOCITY
                  </span>
                  <div className="text-2xl font-black text-cyan-400">
                    {totalPowerDisplay} GH/s
                  </div>
                  <p className="text-xs text-zinc-400">
                    Equivalent to <strong>{totalPowerTh} TH/s</strong> distributed AI computing power across {activeMinersCount} active nodes.
                  </p>
                </div>

                <div className="bg-[#12141A] border border-zinc-800 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    TOKENS EXTRACTED (LIVE DB)
                  </span>
                  <div className="text-2xl font-black text-amber-400">
                    {(metrics?.totalTokensMined ?? 0).toFixed(2)} Tokens
                  </div>
                  <p className="text-xs text-zinc-400">
                    Accumulated token production across all registered miners ($0.0001 / token base value).
                  </p>
                </div>

                <div className="bg-[#12141A] border border-zinc-800 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    FINANCIAL SOLVENCY RATIO
                  </span>
                  <div className="text-2xl font-black text-emerald-400">
                    ${treasuryBalanceUsd} USD
                  </div>
                  <p className="text-xs text-zinc-400">
                    Net platform balance after payouts. Total deposited: ${(metrics?.totalDepositedUsd ?? 0).toFixed(2)} USD.
                  </p>
                </div>
              </div>

              {/* RECENT LIVE ACTIVITY LOG (FROM DB) */}
              <div className="bg-[#12141A] border border-zinc-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <h3 className="font-extrabold text-white text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4 text-amber-400" />
                    Live Platform Activity & Blockchain Audit Trail
                  </h3>
                  <span className="text-xs text-zinc-400 font-mono">
                    {overview?.recentActivity?.length || 0} events loaded
                  </span>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {(!overview?.recentActivity || overview.recentActivity.length === 0) ? (
                    <p className="text-xs text-zinc-500 py-4 text-center">No recent activity logs recorded yet.</p>
                  ) : (
                    overview.recentActivity.map((act: any, idx: number) => (
                      <div
                        key={act.id || idx}
                        className="bg-[#161822] border border-zinc-800/80 rounded-lg p-3 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center text-[10px]">
                            {act.itemType === 'DEPOSIT' ? '💎' : act.itemType === 'PAYOUT' ? '💸' : '⚡'}
                          </span>
                          <div>
                            <div className="font-bold text-white">
                              {act.itemType === 'TX'
                                ? `${act.type || 'POWER PURCHASE'} - TG: ${act.telegramId}`
                                : act.itemType === 'DEPOSIT'
                                  ? `Deposit: +$${act.amountUsd} USD (${act.network}) - TG: ${act.telegramId}`
                                  : `Withdrawal: $${act.amountUsd} USD (${act.status === 'PENDING' ? 'PROCESSING' : act.status}) - TG: ${act.telegramId}`}
                            </div>
                            <div className="text-[10px] text-zinc-500">
                              {act.powerGained ? `+${act.powerGained.toLocaleString()} GH/s Power Granted` : act.address || act.txHash || 'Verified on-chain'}
                            </div>
                          </div>
                        </div>

                        <div className="text-right text-[11px] text-zinc-400 font-mono">
                          {act.timestamp ? new Date(act.timestamp).toLocaleTimeString() : 'Recent'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
            TAB 2: PLATFORM USERS INTELLIGENCE (EXACT DESIGN MATCH)
           ========================================================================= */}
          {currentTab === 'users' && (
            <div className="space-y-4">
              {/* Header: Title + Badge + Controls */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
                    Platform Users Intelligence
                  </h2>
                  <span className="bg-emerald-500/20 text-emerald-400 font-extrabold text-xs px-2.5 py-0.5 rounded-full border border-emerald-500/40">
                    {userTotal.toLocaleString()} TOTAL
                  </span>
                </div>

                {/* Controls on Right */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleExportUsersCSV}
                    className="px-3 py-1.5 rounded-lg bg-[#12141A] hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase border border-zinc-700/80 flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> EXPORT CSV
                  </button>

                  <select
                    value={userSortBy}
                    onChange={(e) => {
                      setUserSortBy(e.target.value);
                      setUserPage(1);
                    }}
                    className="bg-[#12141A] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400 font-medium cursor-pointer"
                  >
                    <option value="newest">⏰ Newest First</option>
                    <option value="oldest">📅 Oldest First</option>
                    <option value="power_desc">⚡ Highest GHS Power</option>
                    <option value="balance_desc">⚡ Highest Balance</option>
                    <option value="referrals_desc">👥 Most Referrals</option>
                  </select>

                  <select
                    value={userFilter}
                    onChange={(e) => {
                      setUserFilter(e.target.value);
                      setUserPage(1);
                    }}
                    className="bg-[#12141A] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400 font-medium cursor-pointer"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active Miners</option>
                    <option value="inactive">Idle Accounts</option>
                    <option value="banned">Banned Accounts</option>
                    <option value="depositors">Paid Depositors</option>
                  </select>

                  <select
                    value={userLimit}
                    onChange={(e) => {
                      setUserLimit(Number(e.target.value));
                      setUserPage(1);
                    }}
                    className="bg-[#12141A] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400 font-medium cursor-pointer"
                  >
                    <option value={25}>25 / page</option>
                    <option value={50}>50 / page</option>
                    <option value={100}>100 / page</option>
                  </select>

                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setUserPage(1);
                        loadUsers(1);
                      }
                    }}
                    placeholder="Search Telegram ID, username, name..."
                    className="bg-[#12141A] border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 w-48 sm:w-60 focus:outline-none focus:border-amber-400"
                  />

                  <button
                    onClick={() => {
                      setUserPage(1);
                      loadUsers(1);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-sm transition-all active:scale-95"
                  >
                    <Search className="w-3.5 h-3.5" /> SEARCH
                  </button>

                  <div className="flex items-center gap-1.5 pl-1 border-l border-zinc-800">
                    <input
                      type="text"
                      value={quickBanId}
                      onChange={(e) => setQuickBanId(e.target.value)}
                      placeholder="Quick Ban ID..."
                      className="bg-[#12141A] border border-red-500/30 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 w-32 focus:outline-none focus:border-red-400"
                    />
                    <button
                      onClick={async () => {
                        const tid = quickBanId.trim();
                        if (!tid) return toast.error('Enter Telegram ID');
                        await adminApi.banUser(tid, 'Quick banned by Admin');
                        toast.success(`Banned ${tid}`);
                        setQuickBanId('');
                        loadUsers();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs uppercase cursor-pointer"
                    >
                      BAN
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Filter Pills Row (Exact Match to Screenshot) */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: '🟡 All Users', isMatch: userFilter === 'all' && userSortBy === 'newest', onClick: () => { setUserFilter('all'); setUserSortBy('newest'); setUserPage(1); } },
                  { id: 'power', label: '⚡ Top Mining Power (GHS)', isMatch: userSortBy === 'power_desc', onClick: () => { setUserSortBy('power_desc'); setUserPage(1); } },
                  { id: 'referrals', label: '👥 Top Promoters / Referrers', isMatch: userSortBy === 'referrals_desc', onClick: () => { setUserSortBy('referrals_desc'); setUserPage(1); } },
                  { id: 'balance', label: '⚡ Top Token Holders', isMatch: userSortBy === 'balance_desc', onClick: () => { setUserSortBy('balance_desc'); setUserPage(1); } },
                  { id: 'active', label: '🟢 Active Miners', isMatch: userFilter === 'active', onClick: () => { setUserFilter('active'); setUserPage(1); } },
                  { id: 'banned', label: '🚫 Banned Accounts', isMatch: userFilter === 'banned', onClick: () => { setUserFilter('banned'); setUserPage(1); } },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    onClick={pill.onClick}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap transition-all shadow-sm ${pill.isMatch
                        ? 'bg-amber-400 text-black font-extrabold shadow-amber-400/20'
                        : 'bg-[#12141A] text-zinc-400 hover:text-white border border-zinc-800'
                      }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {/* Users Intelligence Table (Exact Match to Screenshot) */}
              <div className="bg-[#12141A] border border-zinc-800/80 rounded-xl overflow-hidden shadow-lg">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-[#0E1015] text-zinc-400 uppercase text-[10px] font-extrabold tracking-wider border-b border-zinc-800/80">
                      <tr>
                        <th className="py-3.5 px-4 font-mono">TELEGRAM ID</th>
                        <th className="py-3.5 px-4">USER & PROFILE (CLICK TO INSPECT)</th>
                        <th className="py-3.5 px-3">MINING POWER</th>
                        <th className="py-3.5 px-3">DIRECT REFERRALS</th>
                        <th className="py-3.5 px-3">MINED BALANCE</th>
                        <th className="py-3.5 px-3">STATUS</th>
                        <th className="py-3.5 px-3">JOINED DATE</th>
                        <th className="py-3.5 px-4 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60 font-sans">
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-zinc-500">
                            No users found matching query.
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => {
                          const avatarLetter = u.username
                            ? u.username[0].toUpperCase()
                            : (u.fullName ? u.fullName[0].toUpperCase() : '⚡');
                          const displayName = u.fullName || (u.username ? `@${u.username}` : `User ${u.telegramId}`);
                          const joinedDateStr = u.createdAt
                            ? new Date(u.createdAt).toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' })
                            : 'Recent';
                          const joinedTimeStr = u.createdAt
                            ? new Date(u.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : '';

                          return (
                            <tr key={u.telegramId} className="hover:bg-zinc-800/20 transition-colors">
                              {/* 1. TELEGRAM ID */}
                              <td className="py-3.5 px-4 font-mono font-bold text-white text-xs whitespace-nowrap">
                                {u.telegramId}
                              </td>

                              {/* 2. USER & PROFILE (CLICK TO INSPECT) */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-lg bg-[#241F17] border border-amber-500/40 text-amber-400 font-extrabold flex items-center justify-center text-xs shrink-0 shadow-sm">
                                    {avatarLetter}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span
                                        onClick={() => setInspectUser(u)}
                                        className="font-bold text-white hover:text-amber-400 cursor-pointer transition-colors truncate max-w-[170px]"
                                        title={displayName}
                                      >
                                        {displayName}
                                      </span>
                                      <button
                                        onClick={() => setInspectUser(u)}
                                        className="px-1.5 py-0.5 rounded text-[9px] font-bold text-cyan-400 border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                                        title="Inspect User Dossier"
                                      >
                                        🔍 INSPECT
                                      </button>
                                    </div>
                                    <div className="text-[11px] text-zinc-400 truncate max-w-[180px] font-mono mt-0.5">
                                      {u.username ? `@${u.username}` : '@none'}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* 3. MINING POWER */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span className="font-extrabold text-emerald-400 text-xs font-mono">
                                  {(u.power || 0).toFixed(2)} GHS
                                </span>
                              </td>

                              {/* 4. DIRECT REFERRALS */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#14233D] text-cyan-400 border border-cyan-500/30 inline-flex items-center gap-1 shadow-sm">
                                  👥 {u.referralsCount || 0}
                                </span>
                              </td>

                              {/* 5. MINED BALANCE */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span className="font-black text-amber-400 text-xs font-mono flex items-center gap-1">
                                  {(u.tokens || 0).toFixed(4)} ⚡
                                </span>
                              </td>

                              {/* 6. STATUS */}
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                {u.isBanned ? (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase bg-red-500/20 text-red-400 border border-red-500/30 shadow-sm">
                                    BANNED
                                  </span>
                                ) : u.isAgentActive ? (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-sm">
                                    ACTIVE
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase bg-zinc-800 text-zinc-400 border border-zinc-700 shadow-sm">
                                    IDLE
                                  </span>
                                )}
                              </td>

                              {/* 7. JOINED DATE */}
                              <td className="py-3.5 px-3 font-mono text-[11px] text-zinc-300 whitespace-nowrap">
                                <div>{joinedDateStr}</div>
                                {joinedTimeStr && (
                                  <div className="text-[10px] text-zinc-500">{joinedTimeStr}</div>
                                )}
                              </td>

                              {/* 8. ACTIONS */}
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => setInspectUser(u)}
                                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-[11px] uppercase flex items-center gap-1 cursor-pointer shadow-sm transition-all active:scale-95"
                                    title="Inspect User Dossier"
                                  >
                                    🔍 INSPECT
                                  </button>
                                  <button
                                    onClick={() => setAdjustingUser(u)}
                                    className="px-3 py-1.5 rounded-lg bg-[#181B22] hover:bg-zinc-800 text-white font-extrabold text-[11px] uppercase border border-zinc-700 flex items-center gap-1 cursor-pointer shadow-sm transition-all active:scale-95"
                                    title="Adjust Hashrate & Balance"
                                  >
                                    ⚡ ADJUST
                                  </button>
                                  <button
                                    onClick={() => handleBanToggle(u)}
                                    className={`px-3 py-1.5 rounded-lg font-extrabold text-[11px] uppercase cursor-pointer transition-all active:scale-95 shadow-sm ${u.isBanned
                                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                        : 'bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30'
                                      }`}
                                    title={u.isBanned ? 'Unban User' : 'Ban User'}
                                  >
                                    {u.isBanned ? 'UNBAN' : 'BAN'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {userTotalPages > 1 && (
                  <div className="p-3 bg-[#161822] border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
                    <div>
                      Showing {users.length} of {userTotal.toLocaleString()} users (Page {userPage} of {userTotalPages})
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (userPage > 1) {
                            const prev = userPage - 1;
                            setUserPage(prev);
                            loadUsers(prev);
                          }
                        }}
                        disabled={userPage <= 1}
                        className="px-3 py-1.5 rounded bg-[#181B22] hover:bg-zinc-800 disabled:opacity-40 text-white font-bold cursor-pointer transition-colors"
                      >
                        Previous
                      </button>
                      <span className="font-mono text-white font-bold">{userPage} / {userTotalPages}</span>
                      <button
                        onClick={() => {
                          if (userPage < userTotalPages) {
                            const next = userPage + 1;
                            setUserPage(next);
                            loadUsers(next);
                          }
                        }}
                        disabled={userPage >= userTotalPages}
                        className="px-3 py-1.5 rounded bg-[#181B22] hover:bg-zinc-800 disabled:opacity-40 text-white font-bold cursor-pointer transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================================
            TAB 3: DEPOSITS LEDGER (REAL ON-CHAIN RECORDS, NO GIMMICKS)
           ========================================================================= */}
          {currentTab === 'deposits' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-white text-base sm:text-lg flex items-center gap-2">
                    <span>💎 Blockchain Deposits Ledger</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Automated daemon checks Toncenter, BSC RPC & TronGrid every 30s. Only verified transactions credit GH/s power.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={depositSearch}
                    onChange={(e) => setDepositSearch(e.target.value)}
                    placeholder="Search user, TG ID, hash..."
                    className="bg-[#12141A] border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 w-56 focus:outline-none focus:border-amber-400"
                  />

                  <button
                    onClick={loadDeposits}
                    className="px-3 py-1.5 rounded-lg bg-[#181B22] hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase border border-zinc-700/80 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> REFRESH
                  </button>

                  <button
                    onClick={handleReconcileDeposits}
                    title="Scan users ledger and Supabase to reconcile any unrecorded deposits"
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs uppercase border border-emerald-500/50 flex items-center gap-1.5 cursor-pointer shadow-sm transition-all active:scale-95"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> SYNC & RECONCILE
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> EXPORT CSV
                  </button>

                  <button
                    onClick={() => setManualDepositOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> MANUAL CREDIT
                  </button>
                </div>
              </div>

              {/* Blockchain Daemon Status Banner */}
              <div className="bg-[#12141A] border border-amber-500/30 rounded-xl p-4 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400 font-extrabold text-base shrink-0">
                      🤖
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-white font-extrabold text-sm tracking-wide">
                          Automated On-Chain Deposit Watcher
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black border border-emerald-500/30 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          DAEMON ACTIVE (30s)
                        </span>
                      </div>
                      <p className="text-zinc-400 text-xs mt-0.5">
                        Monitors all 5 master receiving wallets. Validates amount, currency, and destination before granting GH/s.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleScanChainsNow}
                    disabled={isScanningChains}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95 disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isScanningChains ? 'animate-spin' : ''}`} />
                    {isScanningChains ? 'SCANNING CHAINS...' : 'SCAN BLOCKCHAIN NOW'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                  <div className="bg-[#161822] border border-zinc-800/80 rounded-lg p-2.5">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">VERIFIED DEPOSITS</span>
                    <div className="text-base font-black text-emerald-400 mt-1">
                      {deposits.length} Transactions
                    </div>
                  </div>

                  <div className="bg-[#161822] border border-zinc-800/80 rounded-lg p-2.5">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">TOTAL VOLUME</span>
                    <div className="text-base font-black text-amber-400 mt-1">
                      ${(deposits.reduce((sum, d) => sum + (d.amountUsd || 0), 0) || (metrics?.totalDepositedUsd ?? 0)).toFixed(2)} USD
                    </div>
                  </div>

                  <div className="bg-[#161822] border border-zinc-800/80 rounded-lg p-2.5">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">HASHRATE CONVERSION</span>
                    <div className="text-base font-black text-cyan-400 mt-1">
                      $1.00 USD = 10,000 GH/s
                    </div>
                  </div>
                </div>
              </div>

              {/* Deposits Table (REAL DATA ONLY, ZERO DUMMY ROWS) */}
              <div className="bg-[#12141A] border border-zinc-800/80 rounded-xl overflow-hidden shadow-lg">
                {/* Mobile Cards View (md:hidden) */}
                <div className="md:hidden divide-y divide-zinc-800/70">
                  {deposits.length === 0 ? (
                    <div className="py-8 text-center text-zinc-500 text-xs px-4">
                      No blockchain deposits recorded yet.
                    </div>
                  ) : (
                    deposits.map((d: any) => (
                      <div key={d.id} className="p-3.5 space-y-2 bg-[#0E1118]">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-white text-sm">
                              {d.username ? `@${d.username}` : (d.fullName || `TG: ${d.telegramId}`)}
                            </span>
                            <div className="text-[10px] text-zinc-400 font-mono">ID: {d.telegramId}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-black text-emerald-400 text-sm">
                              +${(d.amountUsd || 0).toFixed(2)} USD
                            </div>
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[9px] font-extrabold uppercase">
                              {d.network}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-800/50">
                          <span className="text-cyan-400 font-bold">
                            +{((d.powerGained || d.amountUsd * 10000)).toLocaleString()} GH/s
                          </span>
                          <span className="text-emerald-400 text-[10px] font-black uppercase">
                            ● {d.status || 'CONFIRMED'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table (hidden md:block) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#161822] text-zinc-400 uppercase text-[10px] font-extrabold tracking-wider border-b border-zinc-800/80">
                      <tr>
                        <th className="py-3 px-4">TELEGRAM USER / NAME</th>
                        <th className="py-3 px-3">NETWORK</th>
                        <th className="py-3 px-3">REAL DEPOSIT AMOUNT</th>
                        <th className="py-3 px-3">HASHRATE GRANTED</th>
                        <th className="py-3 px-3">TRANSACTION HASH</th>
                        <th className="py-3 px-3">DATE & TIME</th>
                        <th className="py-3 px-4 text-right">STATUS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60 font-sans">
                      {deposits.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-zinc-500 space-y-2">
                            <p className="font-bold text-zinc-400">No blockchain deposits recorded yet.</p>
                            <p className="text-xs">
                              When users send crypto to any of your 5 master receiving wallets, transactions are automatically verified on-chain and listed here.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        deposits.map((d: any) => (
                          <tr key={d.id} className="hover:bg-zinc-800/20 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-white flex items-center gap-1.5">
                                <span>{d.username ? `@${d.username}` : (d.fullName || `TG: ${d.telegramId}`)}</span>
                              </div>
                              <div className="text-[10px] text-zinc-400 font-mono">
                                {d.fullName && d.username ? `${d.fullName} • TG: ${d.telegramId}` : `TG: ${d.telegramId}`}
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-extrabold">
                                {d.network}
                              </span>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="font-extrabold text-emerald-400 text-xs">
                                {d.cryptoAmount ? `+${Number(d.cryptoAmount).toFixed(2)} ${d.currency || 'CRYPTO'}` : (
                                  (d.network === 'GRAM' || d.network === 'TON')
                                    ? `+${(Math.abs((d.amountUsd || 0) - 10.35) < 0.15 ? 9 : (Math.abs((d.amountUsd || 0) - 3.66) < 0.15 ? 3 : ((d.amountUsd || 0) / 1.15))).toFixed(2)} TON`
                                    : d.network?.includes('USDC')
                                      ? `+${(d.amountUsd || 0).toFixed(2)} USDC`
                                      : d.network?.includes('USDT')
                                        ? `+${(d.amountUsd || 0).toFixed(2)} USDT`
                                        : `+$${(d.amountUsd || 0).toFixed(2)} USD`
                                )}
                              </div>
                              <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                                ~${(d.amountUsd || 0).toFixed(2)} USD
                              </div>
                            </td>

                            <td className="py-3.5 px-3 font-bold text-cyan-400">
                              +{((d.powerGained || d.amountUsd * 10000)).toLocaleString()} GH/s
                            </td>

                            <td className="py-3.5 px-3 font-mono text-[11px] text-zinc-400">
                              <span className="truncate max-w-[140px] inline-block align-middle">
                                {d.txHash || 'Verified on-chain'}
                              </span>
                              {d.txHash && (
                                <Copy
                                  className="w-3 h-3 inline ml-1 cursor-pointer hover:text-white"
                                  onClick={() => handleCopy(d.txHash!)}
                                />
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-zinc-400 text-[11px] whitespace-nowrap">
                              {(d.createdAt || d.timestamp) ? new Date(d.createdAt || d.timestamp).toLocaleString() : 'Recent'}
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black border border-emerald-500/30">
                                  ✓ VERIFIED
                                </span>
                                <button
                                  onClick={() => handleDeleteDeposit(d.id)}
                                  title="Void deposit record & revert user power/balance"
                                  className="px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold cursor-pointer transition-colors"
                                >
                                  Void / Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
            TAB 4: WITHDRAWALS QUEUE (MATCHING REFERENCE DESIGN WITH PROCESSING STATUS)
           ========================================================================= */}
          {currentTab === 'withdrawals' && (
            <div className="space-y-6">
              {/* Dedicated Quick-Jump Banner to Referral Campaign Payouts */}
              <div className="bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-rose-500/15 border border-amber-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🔥</span>
                  <div>
                    <div className="text-sm font-black text-amber-300">
                      Referral Rush Campaign Payouts
                    </div>
                    <div className="text-xs text-zinc-300">
                      Referral Rush milestone claims (USDT BEP20 / GRAM) are managed in their own dedicated payout queue.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCampaignSubTab('payouts');
                    setCurrentTab('referralCampaign');
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer shadow-md"
                >
                  Open Campaign Payouts Queue ➔
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-black text-white text-lg sm:text-xl tracking-tight">
                    Withdrawal Requests Queue
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Click on any user name to inspect full anti-fraud profile and deposit/referral history
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <select
                    value={payoutStatusFilter}
                    onChange={(e) => setPayoutStatusFilter(e.target.value)}
                    className="bg-[#12141A] border border-zinc-800 rounded-lg px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Paid</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="ALL">All Statuses</option>
                  </select>

                  <button
                    type="button"
                    onClick={loadPayouts}
                    className="px-3.5 py-2 rounded-lg bg-[#181B22] hover:bg-zinc-800 text-zinc-200 font-bold text-xs uppercase border border-zinc-700/80 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> REFRESH
                  </button>

                  <button
                    type="button"
                    onClick={handleAutoRefundUnqualified}
                    className="px-3.5 py-2 rounded-lg bg-[#7c2d12] hover:bg-[#9a3412] text-[#fed7aa] border border-[#ea580c] font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                    title="Auto-refund all pending requests from users without verified $3 deposit"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-[#fed7aa]" /> AUTO-REFUND UNQUALIFIED
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm('Silently APPROVE ALL pending withdrawals without sending Telegram messages?')) return;
                      try {
                        const res = await adminApi.bulkActionPayouts({ action: 'APPROVE' });
                        toast.success(res?.message || 'Silently approved all pending withdrawals');
                        loadPayouts();
                        loadOverview();
                      } catch {
                        toast.error('Bulk silent approve failed');
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 font-black text-xs uppercase cursor-pointer transition-all active:scale-95"
                  >
                    SILENT APPROVE ALL
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm('Silently REJECT & REFUND ALL pending withdrawals without sending Telegram messages?')) return;
                      try {
                        const res = await adminApi.bulkActionPayouts({ action: 'REJECT', rejectReason: 'Declined by Administrator' });
                        toast.success(res?.message || 'Silently rejected all pending withdrawals');
                        loadPayouts();
                        loadOverview();
                      } catch {
                        toast.error('Bulk silent reject failed');
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/40 font-black text-xs uppercase cursor-pointer transition-all active:scale-95"
                  >
                    SILENT REJECT ALL
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPayoutsCSV}
                    className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer border border-zinc-700"
                    title="Export payouts to CSV"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
                  </button>
                </div>
              </div>

              {/* Withdrawals Table & Mobile Card View */}
              <div className="bg-[#0B0E14] border border-zinc-800/80 rounded-2xl overflow-hidden shadow-2xl">
                {/* Mobile Card List View for Phones (md:hidden) */}
                <div className="md:hidden divide-y divide-zinc-800/70">
                  {payouts.length === 0 ? (
                    <div className="py-8 text-center text-zinc-500 text-xs px-4">
                      No withdrawal requests found.
                    </div>
                  ) : (
                    payouts.map((p: any) => {
                      const displayAmount = Number(p.amountUsd || 0.1).toFixed(2);
                      const assetSymbol = p.network === 'USDT_BSC' || p.network === 'BSC'
                        ? 'USDT (BSC)'
                        : p.network === 'USDT_TRON' || p.network === 'TRON'
                          ? 'USDT (TRC20)'
                          : p.network === 'TON' || p.network === 'GRAM'
                            ? 'GRAM'
                            : (p.network || 'USDT');
                      const isPending = p.status === 'PENDING' || p.status === 'PROCESSING';

                      return (
                        <div key={p.id} className="p-3.5 space-y-2.5 bg-[#0C0F17]">
                          <div className="flex items-center justify-between">
                            <div
                              onClick={() => handleInspectPayoutUser(p)}
                              className="cursor-pointer"
                            >
                              <span className="font-bold text-white text-sm">
                                {p.username ? `@${p.username}` : (p.fullName || `TG: ${p.telegramId}`)}
                              </span>
                              <div className="text-[10px] text-zinc-400 font-mono">ID: {p.telegramId}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-base font-black font-mono text-emerald-400">
                                ${displayAmount}
                              </div>
                              <span className="text-[10px] font-mono text-zinc-400">{assetSymbol}</span>
                            </div>
                          </div>

                          <div className="text-[11px] font-mono text-zinc-300 bg-black/40 p-2 rounded-lg break-all border border-zinc-800">
                            {p.address || 'No destination address provided'}
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${p.status === 'COMPLETED' || p.status === 'APPROVED' || p.status === 'PAID'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : p.status === 'REJECTED'
                                  ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                              }`}>
                              {p.status === 'PENDING' ? 'PROCESSING' : p.status}
                            </span>

                            {isPending && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPayoutModalState({ payout: p, action: 'APPROVE' })}
                                  className="px-3.5 py-1.5 rounded-lg bg-[#00D26A] hover:bg-[#00BF60] text-black font-black text-xs uppercase shadow-sm cursor-pointer active:scale-95 transition-all"
                                >
                                  MARK PAID
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPayoutModalState({ payout: p, action: 'REJECT' })}
                                  className="px-3 py-1.5 rounded-lg bg-[#301014] hover:bg-[#45151B] text-[#F87171] border border-[#EF4444]/40 font-black text-xs uppercase cursor-pointer active:scale-95 transition-all"
                                >
                                  REJECT
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Table View (hidden md:block) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#10141D] text-zinc-400 uppercase text-[11px] font-black tracking-wider border-b border-zinc-800/80">
                      <tr>
                        <th className="py-3.5 px-4">USER (CLICK TO INSPECT)</th>
                        <th className="py-3.5 px-3">DESTINATION ADDRESS</th>
                        <th className="py-3.5 px-3">AMOUNT & ASSET</th>
                        <th className="py-3.5 px-3">TOKENS MINED</th>
                        <th className="py-3.5 px-3">STATUS</th>
                        <th className="py-3.5 px-3">REQUESTED AT</th>
                        <th className="py-3.5 px-4 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60 font-sans">
                      {payouts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-zinc-500 space-y-2">
                            <p className="font-bold text-zinc-400">No withdrawal requests found.</p>
                            <p className="text-xs">
                              Withdrawal requests submitted by users will appear here for review and settlement.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        payouts.map((p: any) => {
                          const assetSymbol = p.network === 'USDT_BSC' || p.network === 'BSC'
                            ? 'USDT (BSC)'
                            : p.network === 'USDT_TRON' || p.network === 'TRON'
                              ? 'USDT (TRC20)'
                              : p.network === 'TON' || p.network === 'GRAM'
                                ? 'GRAM'
                                : (p.network || 'USDT');

                          const explorerUrl = p.address
                            ? p.address.startsWith('0x')
                              ? `https://bscscan.com/address/${p.address}`
                              : p.address.startsWith('T')
                                ? `https://tronscan.org/#/address/${p.address}`
                                : `https://tonscan.org/address/${p.address}`
                            : null;

                          const displayAmount = Number(p.amountUsd || 0.1).toFixed(2);
                          const displayTokens = Number(p.amountTokens || p.amountUsd || 0.1).toFixed(2).replace(/\.?0+$/, '') || '0.1';

                          return (
                            <tr key={p.id} className="hover:bg-zinc-800/30 transition-colors">
                              {/* USER (CLICK TO INSPECT) */}
                              <td className="py-3.5 px-4">
                                <div
                                  onClick={() => handleInspectPayoutUser(p)}
                                  className="group cursor-pointer inline-block text-left"
                                  title="Click to inspect full anti-fraud dossier"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-black text-white group-hover:text-amber-400 text-sm transition-colors">
                                      {p.fullName || (p.username ? `@${p.username}` : `Miner ${String(p.telegramId).slice(-4)}`)}
                                    </span>
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#16241f] text-[#10b981] border border-[#10b981]/30 group-hover:bg-[#10b981] group-hover:text-black transition-all">
                                      <Search className="w-2.5 h-2.5" /> INSPECT
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                                    {p.username ? `@${p.username}` : '@unknown'} • TG: {p.telegramId}
                                  </div>
                                </div>
                              </td>

                              {/* DESTINATION ADDRESS */}
                              <td className="py-3.5 px-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="font-mono text-xs text-zinc-300 max-w-[160px] truncate select-all"
                                    title={p.address}
                                  >
                                    {p.address}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(p.address)}
                                    className="bg-[#2A2215] hover:bg-[#3D301E] text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1 active:scale-95 shrink-0"
                                    title="Copy destination address"
                                  >
                                    <Copy className="w-2.5 h-2.5" /> COPY
                                  </button>
                                  {explorerUrl && (
                                    <a
                                      href={explorerUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="bg-[#1A2338] hover:bg-[#233150] text-sky-400 border border-sky-500/30 p-1 rounded text-[10px] cursor-pointer transition-colors shrink-0"
                                      title="View on blockchain explorer"
                                    >
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  )}
                                </div>
                              </td>

                              {/* AMOUNT & ASSET */}
                              <td className="py-3.5 px-3">
                                <div>
                                  <span className="font-black text-sm text-[#00E5FF] tracking-tight block">
                                    ${displayAmount} USD
                                  </span>
                                  <span className="text-[10px] text-zinc-400 font-mono block">
                                    via {assetSymbol}
                                  </span>
                                </div>
                              </td>

                              {/* TOKENS MINED */}
                              <td className="py-3.5 px-3">
                                <span className="font-black text-sm text-amber-400 flex items-center gap-1">
                                  {p.amountTokens ? Number(p.amountTokens).toLocaleString() : Math.round(Number(displayAmount) * 10000).toLocaleString()} ⚡
                                </span>
                              </td>

                              {/* STATUS (Shows PROCESSING instead of PENDING) */}
                              <td className="py-3.5 px-3">
                                {p.status === 'COMPLETED' || p.status === 'APPROVED' || p.status === 'PAID' ? (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                    PAID
                                  </span>
                                ) : p.status === 'REJECTED' ? (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-red-500/15 text-red-400 border border-red-500/30">
                                    REJECTED
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-[#2A2010] text-[#F59E0B] border border-[#F59E0B]/40 animate-pulse">
                                    PROCESSING
                                  </span>
                                )}
                              </td>

                              {/* REQUESTED AT */}
                              <td className="py-3.5 px-3 font-mono text-zinc-300 text-xs whitespace-nowrap">
                                {p.timestamp || p.createdAt
                                  ? new Date(p.timestamp || p.createdAt).toLocaleString('en-US', {
                                    month: 'numeric',
                                    day: 'numeric',
                                    year: 'numeric',
                                    hour: 'numeric',
                                    minute: 'numeric',
                                    second: 'numeric',
                                    hour12: true,
                                  })
                                  : 'Recent'}
                              </td>

                              {/* ACTIONS */}
                              <td className="py-3.5 px-4 text-right">
                                {p.status === 'PENDING' || p.status === 'PROCESSING' ? (
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPayoutModalState({ payout: p, action: 'APPROVE' })}
                                      className="px-3.5 py-1.5 rounded-lg bg-[#00D26A] hover:bg-[#00BF60] text-black font-black text-xs uppercase cursor-pointer shadow-md shadow-emerald-500/20 transition-all active:scale-95"
                                    >
                                      MARK PAID
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPayoutModalState({ payout: p, action: 'REJECT' })}
                                      className="px-3 py-1.5 rounded-lg bg-[#301014] hover:bg-[#45151B] text-[#F87171] border border-[#EF4444]/40 font-black text-xs uppercase cursor-pointer transition-all active:scale-95"
                                    >
                                      REJECT
                                    </button>
                                  </div>
                                ) : p.txHash ? (
                                  <span
                                    className="text-zinc-400 text-[10px] font-mono truncate max-w-[130px] inline-block"
                                    title={p.txHash}
                                  >
                                    TX: {p.txHash.slice(0, 10)}...
                                  </span>
                                ) : (
                                  <span className="text-zinc-500 text-xs font-mono">{p.status}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
            TAB 5: TELEGRAM BROADCAST HUB
           ========================================================================= */}
          {currentTab === 'broadcast' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-white text-base sm:text-lg flex items-center gap-2">
                    <span>📢</span> Telegram Bot Broadcast Hub
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Send rich notification announcements directly to all registered miners via the Telegram bot
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await adminApi.abortBroadcast();
                        toast.success(res?.message || 'Emergency halt signal sent!', { icon: '🛑' });
                      } catch {
                        toast.error('Failed to trigger emergency halt');
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/40 text-xs font-mono text-rose-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer font-bold"
                  >
                    <span>🛑</span> Stop / Kill Broadcast
                  </button>
                  <button
                    type="button"
                    onClick={loadBroadcastHistory}
                    disabled={isLoadingBroadcastHistory}
                    className="px-3.5 py-1.5 rounded-lg bg-[#141722] hover:bg-[#1E2330] border border-zinc-700 text-xs font-mono text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBroadcastHistory ? 'animate-spin text-amber-400' : ''}`} />
                    Refresh Stats
                  </button>
                </div>
              </div>

              {/* Payouts Channel Auto-Mirror Widget (Live Telegram Proofs) */}
              <AutoMirrorWidget />

              {/* =========================================================================
                BROADCAST TRANSMISSION METRICS & DELIVERY STATUS
               ========================================================================= */}
              <div className="bg-[#12141A] border border-zinc-800/80 rounded-xl p-3.5 sm:p-5 space-y-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <h4 className="font-bold text-white text-xs sm:text-sm uppercase tracking-wide">
                      Broadcast Transmission Statistics & Delivery Metrics
                    </h4>
                  </div>
                  {lastBroadcastResult ? (
                    <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      Last Transmission: {new Date(lastBroadcastResult.timestamp).toLocaleString()} ({lastBroadcastResult.targetAudience})
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-zinc-500">
                      Awaiting initial broadcast in current session
                    </span>
                  )}
                </div>

                {/* 4-Stat Metric Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {/* 1. DELIVERED / DONE */}
                  <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-3.5 relative overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider">
                        Done / Delivered
                      </span>
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-white mt-1">
                      {lastBroadcastResult ? lastBroadcastResult.sent.toLocaleString() : '0'}
                    </div>
                    <div className="text-[10px] text-emerald-300/80 font-mono mt-1 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                      Delivered successfully
                    </div>
                  </div>

                  {/* 2. FAILED / BLOCKED */}
                  <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-3.5 relative overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-rose-400 uppercase tracking-wider">
                        Bot Blocked in Telegram
                      </span>
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-white mt-1">
                      {lastBroadcastResult ? lastBroadcastResult.failed.toLocaleString() : '0'}
                    </div>
                    <div className="text-[10px] text-rose-300/80 font-mono mt-1">
                      {lastBroadcastResult && lastBroadcastResult.failed > 0
                        ? 'Users stopped bot in Telegram (403)'
                        : '0 transmission errors'}
                    </div>
                  </div>

                  {/* 3. TOTAL TARGETED */}
                  <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-xl p-3.5 relative overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-cyan-400 uppercase tracking-wider">
                        Total Audience
                      </span>
                      <UsersIcon className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-white mt-1">
                      {lastBroadcastResult
                        ? lastBroadcastResult.total.toLocaleString()
                        : totalUsersCount.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-cyan-300/80 font-mono mt-1 truncate">
                      Scope: {lastBroadcastResult ? lastBroadcastResult.targetAudience : hypeAudience}
                    </div>
                  </div>

                  {/* 4. SUCCESS RATE */}
                  <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-3.5 relative overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">
                        Delivered to Reachable
                      </span>
                      <Zap className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-white mt-1">
                      {lastBroadcastResult && lastBroadcastResult.total > 0
                        ? `${((lastBroadcastResult.sent / lastBroadcastResult.total) * 100).toFixed(1)}%`
                        : '100%'}
                    </div>
                    <div className="w-full bg-zinc-800 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div
                        className="bg-amber-400 h-full rounded-full transition-all duration-500"
                        style={{
                          width: lastBroadcastResult && lastBroadcastResult.total > 0
                            ? `${Math.min(100, (lastBroadcastResult.sent / lastBroadcastResult.total) * 100)}%`
                            : '100%',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {lastBroadcastResult && (
                  <div className="bg-[#181B22] border border-zinc-800 rounded-lg p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="text-zinc-300 flex items-center gap-2">
                      {lastBroadcastResult.status === 'DISPATCHING' || (lastBroadcastResult.sent + lastBroadcastResult.failed < lastBroadcastResult.total && lastBroadcastResult.total > 0) ? (
                        <>
                          <span className="text-amber-400 font-bold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block animate-pulse" />
                            ● Dispatching in progress:
                          </span>
                          <span>
                            Transmitted <span className="text-white font-mono font-bold">{lastBroadcastResult.sent.toLocaleString()}</span> of{' '}
                            <span className="text-white font-mono font-bold">{lastBroadcastResult.total.toLocaleString()}</span> miners...
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-emerald-400 font-bold">● Completed Transmission:</span>
                          <span>
                            Dispatched <span className="text-white font-mono font-bold">{lastBroadcastResult.sent.toLocaleString()}</span> of{' '}
                            <span className="text-white font-mono font-bold">{lastBroadcastResult.total.toLocaleString()}</span> miners successfully.
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-zinc-400 text-[11px] font-mono">
                      Failure rate:{' '}
                      <span className={lastBroadcastResult.failed > 0 ? 'text-rose-400 font-bold' : 'text-zinc-400'}>
                        {lastBroadcastResult.total > 0
                          ? `${((lastBroadcastResult.failed / lastBroadcastResult.total) * 100).toFixed(1)}%`
                          : '0%'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Message Composer */}
                <div className="lg:col-span-7 bg-[#12141A] border border-zinc-800/80 rounded-xl p-3.5 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
                    <span>📝</span>
                    <h4 className="font-bold text-white text-sm">Message Composer</h4>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                      CHOOSE PREBUILT TEMPLATE
                    </label>
                    <select
                      value={hypeTemplate}
                      onChange={(e) => handleApplyTemplate(e.target.value)}
                      className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs cursor-pointer focus:outline-none focus:border-amber-400"
                    >
                      {PREBUILT_TEMPLATES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase">
                        MESSAGE CONTENT (CUSTOMIZABLE BROADCAST)
                      </label>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono">
                        ✨ FULLY EDITABLE
                      </span>
                    </div>

                    {/* 1-Click High-CTR Emoji Hook Inserter */}
                    <div className="mb-2 p-2 bg-[#14161C] border border-amber-500/20 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <span>🔥</span> 1-Click Chat List Emoji Hooks (High-CTR):
                        </span>
                        <span className="text-[9px] text-zinc-400 font-mono">Guarantees 3 visible emojis in chat preview</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[
                          { label: '🎁🔥🚀 Bonus Promo', hook: '🎁🔥🚀' },
                          { label: '🎉💸💎 Instant Cashout', hook: '🎉💸💎' },
                          { label: '⚡💰👑 2X Hashrate', hook: '⚡💰👑' },
                          { label: '🚨💎🚀 Urgent Alert', hook: '🚨💎🚀' },
                          { label: '👑💎⚡ VIP Reward', hook: '👑💎⚡' },
                          { label: '💬👨‍💻⚡ Support', hook: '💬👨‍💻⚡' },
                        ].map((item) => (
                          <button
                            key={item.hook}
                            type="button"
                            onClick={() => handleApplyEmojiHook(item.hook)}
                            className="px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-[11px] font-mono font-bold transition-all cursor-pointer active:scale-95"
                            title={`Set opening hook to ${item.hook}`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Individual Quick Emoji Bar */}
                    <div className="flex items-center gap-1.5 flex-wrap mb-2 p-1.5 bg-[#14161C] border border-zinc-800 rounded-lg">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold mr-1">Add Emoji:</span>
                      {['🚀', '⚡', '🔥', '💎', '💰', '💸', '🎁', '👑', '✅', '📢', '🤖', '🛡️', '🎉', '📈', '✨'].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setHypeContent((prev) => prev + emoji)}
                          className="w-7 h-7 rounded hover:bg-zinc-800 active:scale-95 flex items-center justify-center text-sm cursor-pointer transition-transform"
                          title={`Insert ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={8}
                      value={hypeContent}
                      onChange={(e) => setHypeContent(e.target.value)}
                      placeholder="Enter broadcast message text with emojis..."
                      className="w-full bg-[#14161C] border border-zinc-800 focus:border-amber-400 rounded-lg p-3 text-zinc-100 text-xs font-mono leading-relaxed focus:outline-none select-text"
                    />

                    {/* Pixel-Perfect Telegram Android Chat List Preview Snippet */}
                    {(() => {
                      const firstLine = (hypeContent || '').split('\n')[0].replace(/<[^>]+>/g, '').trim();
                      const leadingMatch = firstLine.match(/^([\p{Extended_Pictographic}\u200d\ufe0f\s]+)/u);
                      const leadingCount = leadingMatch ? (leadingMatch[1].match(/\p{Extended_Pictographic}/gu) || []).length : 0;
                      const isOptimal = leadingCount >= 2;

                      return (
                        <div className="mt-3 bg-[#0d1017] border border-zinc-800/90 rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-zinc-300 uppercase flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${isOptimal ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-ping'}`} />
                              Mobile Telegram Chat List Preview
                            </span>
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${isOptimal
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                              }`}>
                              {isOptimal ? `✅ ${leadingCount} Emojis in Chat Snippet` : `⚠️ ${leadingCount} Emoji (Tap Hook Above)`}
                            </span>
                          </div>

                          {/* Telegram Android Chat List Item (Matches User's App Exactly) */}
                          <div className="bg-[#17212b] border border-[#232e3c] rounded-xl p-3 flex items-center gap-3 shadow-lg">
                            <div className="relative w-11 h-11 rounded-full bg-gradient-to-tr from-rose-700 via-red-600 to-amber-500 flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-md border border-white/10">
                              TESLA
                              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#17212b] rounded-full" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-bold text-white text-xs truncate">Tesla Mining</span>
                                  <span className="text-[10px] text-zinc-500">🔕</span>
                                </div>
                                <span className="text-[10px] text-zinc-400 font-sans ml-2 shrink-0">1:21 PM</span>
                              </div>
                              <div className="flex items-center justify-between mt-1 gap-2">
                                <div className="flex items-center gap-1.5 text-xs text-zinc-300 truncate min-w-0">
                                  {hypePhotoUrl && (
                                    <span className="w-4 h-4 rounded bg-[#2b3a4a] overflow-hidden shrink-0 inline-flex items-center justify-center text-[10px]">
                                      📸
                                    </span>
                                  )}
                                  <span className="truncate font-sans font-medium text-zinc-100">
                                    {firstLine || '🎁🔥🚀 Deposit $15 ➔ Get +$5.00 USDT Free!...'}
                                  </span>
                                </div>
                                <div className="w-5 h-5 rounded-full bg-[#2AABEE] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                  1
                                </div>
                              </div>
                            </div>
                          </div>

                          <p className="text-[9.5px] text-zinc-400 leading-normal">
                            📱 <strong className="text-zinc-200">How users see your broadcast:</strong> When a user looks at their Telegram chats, only the first 35–45 characters show up. Having 3 colorful emojis at the start makes it stand out against other channels and makes miners tap immediately!
                          </p>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                        PRIMARY BUTTON TEXT (MINI APP)
                      </label>
                      <input
                        type="text"
                        value={hypeButtonText}
                        onChange={(e) => setHypeButtonText(e.target.value)}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                        MINI APP URL
                      </label>
                      <input
                        type="text"
                        value={hypeButtonUrl}
                        onChange={(e) => setHypeButtonUrl(e.target.value)}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                        SECONDARY BUTTON TEXT (CHANNEL / OPTIONAL)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 🛡️ Live Proofs Channel"
                        value={hypeButton2Text}
                        onChange={(e) => setHypeButton2Text(e.target.value)}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                        SECONDARY LINK URL (e.g. https://t.me/...)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. https://t.me/TeslaMiningPayouts"
                        value={hypeButton2Url}
                        onChange={(e) => setHypeButton2Url(e.target.value)}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                      TARGET AUDIENCE
                    </label>
                    <select
                      value={hypeAudience}
                      onChange={(e) => setHypeAudience(e.target.value)}
                      className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs cursor-pointer focus:outline-none focus:border-amber-400"
                    >
                      <option value="ADMIN_ONLY">👑 Admin Only (6446145632 — Safe Test)</option>
                      <option value="ALL">All Registered Users (100% Full Audience - {totalUsersCount} miners)</option>
                      <option value="UNBLOCKED">Reachable Miners Only (Exclude Blocked)</option>
                      <option value="ACTIVE_MINERS">Active Miners Only ({activeMinersCount} nodes)</option>
                      <option value="DEPOSITORS">Depositors Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                      ANIMATED MESSAGE EFFECT (FULL-SCREEN ANIMATION)
                    </label>
                    <select
                      value={hypeEffectId}
                      onChange={(e) => setHypeEffectId(e.target.value)}
                      className="w-full bg-[#181B22] border border-amber-500/40 rounded-lg px-3 py-2 text-white text-xs cursor-pointer focus:outline-none focus:border-amber-400"
                    >
                      <option value="5104841245755180586">🔥 Fire Burst (High-Impact Promo — Default)</option>
                      <option value="5046509860389126442">🎉 Party Confetti (Bonus / Rewards)</option>
                      <option value="5044134455711629726">❤️ Red Heart Burst (VIP / Community)</option>
                      <option value="5107584321108051014">👍 Thumbs Up Burst</option>
                      <option value="none">🚫 No Animation Effect</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                      ATTACH PHOTO / BANNER (OPTIONAL)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
                      {[
                        { label: '🎅 Santa 100% ROI Banner', url: 'https://tesla-mining.pages.dev/assets/promos/santa_christmas_promo.jpg' },
                        { label: '🔐 Hardware Wallet Payout', url: 'https://tesla-mining.pages.dev/assets/promos/bitcoin_ledger_payout.jpg' },
                        { label: '📈 Crypto Trading Chart', url: 'https://tesla-mining.pages.dev/assets/promos/crypto_trading_chart.jpg' },
                        { label: '🪙 Gold Bitcoin Macro', url: 'https://tesla-mining.pages.dev/assets/promos/bitcoin_gold_coin.jpg' },
                        { label: '💻 Crypto Laptop Desk', url: 'https://tesla-mining.pages.dev/assets/promos/crypto_laptop_trading.jpg' },
                        { label: '📸 Elon Musk Keynote', url: 'https://tesla-mining.pages.dev/assets/promos/elon_ted_keynote.jpg' },
                        { label: '🎤 Elon Musk Stage', url: 'https://tesla-mining.pages.dev/assets/promos/elon_interview_stage.jpg' },
                        { label: '🤖 Tesla Optimus Robot', url: 'https://tesla-mining.pages.dev/assets/promos/tesla_optimus_robot.jpg' },
                        { label: '🚀 SpaceX Night Launch', url: 'https://tesla-mining.pages.dev/assets/promos/starship_night_launch.jpg' },
                        { label: '🖥️ GPU Server Racks', url: 'https://tesla-mining.pages.dev/assets/promos/datacenter_servers.jpg' },
                        { label: '🏭 Tesla Gigafactory', url: 'https://tesla-mining.pages.dev/assets/promos/tesla_gigafactory_aerial.jpg' },
                        { label: '🚙 Tesla Cybertruck', url: 'https://tesla-mining.pages.dev/assets/promos/tesla_cybertruck_foundation.jpg' },
                        { label: '⚡ Tesla Supercharger', url: 'https://tesla-mining.pages.dev/assets/promos/tesla_supercharger_night.jpg' },
                        { label: '🧠 Supercomputer Cluster', url: 'https://tesla-mining.pages.dev/assets/promos/supercomputer_cluster.png' },
                        { label: '💎 Ethereum Security', url: 'https://tesla-mining.pages.dev/assets/promos/ethereum_security.jpg' },
                        { label: '🛰️ Gigafactory Satellite', url: 'https://tesla-mining.pages.dev/assets/promos/tesla_gigafactory_planet.jpg' },
                        { label: '🏎️ Elon & Tesla Roadster', url: 'https://tesla-mining.pages.dev/assets/promos/elon_roadster_real.jpg' },
                        { label: '🚛 Tesla Semi Electric', url: 'https://tesla-mining.pages.dev/assets/promos/tesla_semi_real.jpg' },
                        { label: '🚀 Falcon 9 Booster Landing', url: 'https://tesla-mining.pages.dev/assets/promos/falcon9_landing_real.jpg' },
                        { label: '⛏️ ASIC Mining Racks', url: 'https://tesla-mining.pages.dev/assets/promos/asic_miner_racks.jpg' },
                        { label: '⚡ NVIDIA GPU Core', url: 'https://tesla-mining.pages.dev/assets/promos/nvidia_gpu_core.jpg' },
                        { label: '📱 Mobile Trading Apps', url: 'https://tesla-mining.pages.dev/assets/promos/mobile_trading_apps.jpg' },
                        { label: '⚡ Official File ID', url: 'AgACAgUAAxkDAAEECnNq6HtI1PIJXdG8E8398D7oRkEnzwACXRRrG_bDQVfp5JuG6mkP7AEAAwIAA3kAAz0E' },
                        { label: '🚫 No Photo', url: '' },
                      ].map((preset) => {
                        const isImage = preset.url.startsWith('http') || preset.url.startsWith('/');
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setHypePhotoUrl(preset.url)}
                            className={`p-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-all text-left flex flex-col gap-1.5 ${hypePhotoUrl === preset.url
                                ? 'bg-amber-400/20 text-amber-300 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                                : 'bg-[#181B22] text-zinc-400 border-zinc-700 hover:text-white hover:border-zinc-500'
                              }`}
                          >
                            {isImage && (
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="w-full h-14 object-cover rounded border border-zinc-800"
                              />
                            )}
                            <span className="truncate w-full px-0.5">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      placeholder="Telegram file_id or HTTPS image URL..."
                      value={hypePhotoUrl}
                      onChange={(e) => setHypePhotoUrl(e.target.value)}
                      className="w-full bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Optional Test Dispatch Input */}
                  <div className="pt-2 border-t border-zinc-800/80">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
                      TEST DISPATCH BEFORE BROADCAST (OPTIONAL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter your Telegram ID (e.g. 583920192)"
                        value={testTelegramId}
                        onChange={(e) => setTestTelegramId(e.target.value)}
                        className="flex-1 bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={handleSendTestBroadcast}
                        disabled={isSendingTest || !testTelegramId.trim()}
                        className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white font-bold text-xs uppercase cursor-pointer disabled:opacity-40 transition-colors"
                      >
                        {isSendingTest ? 'Sending...' : 'Send Test'}
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handleSendHypeBroadcast}
                    disabled={isSendingHype}
                    className="w-full py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 transition-all"
                  >
                    <Send className="w-4 h-4" />
                    {isSendingHype ? 'TRANSMITTING VIA TELEGRAM BOT...' : 'TRANSMIT BROADCAST NOW'}
                  </button>
                </div>

                {/* Mobile Preview */}
                <div className="lg:col-span-5 bg-[#12141A] border border-zinc-800/80 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span>📱</span>
                      <h4 className="font-bold text-white text-sm">Live Telegram Preview</h4>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const targetId = testTelegramId.trim() || '6446145632';
                        if (!hypeContent.trim()) {
                          toast.error('Message content cannot be empty');
                          return;
                        }
                        setIsSendingTest(true);
                        const tId = toast.loading(`Sending preview to ${targetId}...`);
                        try {
                          const buttons = [];
                          if (hypeButtonText && hypeButtonUrl) {
                            buttons.push({ text: hypeButtonText, url: hypeButtonUrl, isWebApp: true });
                          }
                          if (hypeButton2Text && hypeButton2Url) {
                            buttons.push({ text: hypeButton2Text, url: hypeButton2Url });
                          }
                          await adminApi.sendTestBroadcast({
                            templateId: hypeTemplate,
                            message: hypeContent,
                            photoUrl: (hypePhotoUrl || '').trim(),
                            buttons,
                            testChatId: targetId,
                          });
                          toast.success(`Preview sent to Telegram (${targetId})!`, { id: tId });
                        } catch (err: any) {
                          toast.error(err?.response?.data?.error || 'Preview send failed', { id: tId });
                        } finally {
                          setIsSendingTest(false);
                        }
                      }}
                      disabled={isSendingTest}
                      className="px-2.5 py-1 rounded-lg bg-[#2AABEE]/20 hover:bg-[#2AABEE]/30 border border-[#2AABEE]/40 text-[#5ec5ff] text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      {isSendingTest ? 'Sending...' : '📲 Send Preview'}
                    </button>
                  </div>

                  <div className="bg-[#181B22] border border-zinc-800 rounded-xl p-4 space-y-3 font-sans">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center text-black font-bold text-xs">
                        ⚡
                      </div>
                      <span className="font-bold text-white text-xs">Tesla Mining</span>
                      <span className="text-[10px] text-zinc-500 ml-auto">bot</span>
                    </div>

                    {/* Attached Photo Preview */}
                    {hypePhotoUrl && (
                      hypePhotoUrl.startsWith('http') || hypePhotoUrl.startsWith('/') ? (
                        <div className="rounded-lg overflow-hidden border border-zinc-800 bg-black">
                          <img
                            src={hypePhotoUrl}
                            alt="Broadcast Banner Preview"
                            className="w-full max-h-48 object-cover"
                          />
                        </div>
                      ) : (
                        <div className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono flex items-center gap-2">
                          <span>🖼️</span>
                          <span className="truncate">Telegram Photo Attached ({hypePhotoUrl.slice(0, 18)}...)</span>
                        </div>
                      )
                    )}

                    {/* Formatted Telegram HTML Message Preview */}
                    <div
                      className="bg-[#0D0F17] rounded-lg p-3.5 text-[13px] text-zinc-100 leading-relaxed border border-zinc-800 break-words"
                      dangerouslySetInnerHTML={{
                        __html: (hypeContent || '')
                          .replace(/&/g, '&amp;')
                          .replace(/</g, '&lt;')
                          .replace(/>/g, '&gt;')
                          .replace(/&lt;(\/?(b|strong|i|em|u|code))&gt;/gi, '<$1>')
                          .replace(/\n/g, '<br />'),
                      }}
                    />

                    <div className="flex flex-col sm:flex-row gap-2">
                      {hypeButtonText && (
                        <div className="flex-1 py-2.5 px-3 rounded-lg bg-[#2AABEE] text-white font-bold text-xs text-center shadow-sm">
                          {hypeButtonText}
                        </div>
                      )}
                      {hypeButton2Text && (
                        <div className="flex-1 py-2.5 px-3 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-xs text-center shadow-sm">
                          {hypeButton2Text}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* =========================================================================
                BROADCAST TRANSMISSION HISTORY & AUDIT LOGS
               ========================================================================= */}
              <div className="bg-[#12141A] border border-zinc-800/80 rounded-xl p-5 space-y-4 shadow-xl font-mono text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span>📜</span>
                    <h4 className="font-bold text-white text-sm uppercase tracking-wide">
                      Broadcast Transmission History & Delivery Logs
                    </h4>
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    {broadcastHistory.length} Recorded Transmissions
                  </span>
                </div>

                {broadcastHistory.length === 0 ? (
                  <div className="py-10 text-center text-zinc-500 font-mono text-xs">
                    No broadcast transmissions recorded yet. Dispatched announcements will record delivery counts (Done / Failed) automatically.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                          <th className="py-2.5 px-3">Date & Time</th>
                          <th className="py-2.5 px-3">Audience</th>
                          <th className="py-2.5 px-3 text-center">Done (Sent)</th>
                          <th className="py-2.5 px-3 text-center">Failed</th>
                          <th className="py-2.5 px-3 text-center">Total</th>
                          <th className="py-2.5 px-3 text-center">Delivery Rate</th>
                          <th className="py-2.5 px-3 text-left">Message Title / Excerpt</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                        {broadcastHistory.map((item, idx) => {
                          const sent = Number(item.sentCount ?? item.sent ?? 0);
                          const failed = Number(item.failedCount ?? item.failed ?? 0);
                          const total = Number(item.totalCount ?? item.total ?? (sent + failed));
                          const rate = total > 0 ? ((sent / total) * 100).toFixed(1) : '100';
                          return (
                            <tr key={item.id || idx} className="hover:bg-zinc-800/30 transition-colors">
                              <td className="py-3 px-3 text-zinc-400 whitespace-nowrap">
                                {new Date(item.timestamp || item.sentAt || Date.now()).toLocaleString()}
                              </td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] font-bold">
                                  {item.targetAudience || 'ALL'}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold">
                                  +{sent.toLocaleString()} Done
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                {failed > 0 ? (
                                  <span className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold">
                                    {failed.toLocaleString()} Failed
                                  </span>
                                ) : (
                                  <span className="text-zinc-500 text-[11px]">0</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center text-white font-bold">
                                {total.toLocaleString()}
                              </td>
                              <td className="py-3 px-3 text-center">
                                <span className="text-amber-400 font-bold">{rate}%</span>
                              </td>
                              <td className="py-3 px-3 text-left">
                                <span
                                  className="text-zinc-400 text-[11px] truncate max-w-[200px] inline-block"
                                  title={item.message || item.title}
                                >
                                  {item.title || (item.message ? item.message.slice(0, 35) + '...' : 'Announcement')}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right">
                                {item.message && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setHypeContent(item.message);
                                      if (item.buttons?.[0]?.text) setHypeButtonText(item.buttons[0].text);
                                      if (item.buttons?.[0]?.url) setHypeButtonUrl(item.buttons[0].url);
                                      if (item.targetAudience) setHypeAudience(item.targetAudience);
                                      toast.success('Loaded broadcast into composer');
                                    }}
                                    className="px-2 py-1 rounded bg-[#181D2A] hover:bg-zinc-700 text-zinc-300 hover:text-white text-[10px] font-mono transition-colors cursor-pointer"
                                  >
                                    Reuse
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================================
            TAB 6: TASKS & BOUNTY CAMPAIGNS
           ========================================================================= */}
          {currentTab === 'tasks' && (
            <div className="space-y-4 font-mono text-xs">
              {/* Header */}
              <div className="bg-[#12141A] border border-zinc-800/80 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-400" />
                    <h3 className="font-bold text-white uppercase text-sm tracking-wide">COMMUNITY QUESTS & BOUNTY CAMPAIGNS</h3>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Create tasks that appear in the mini-app Tasks tab. Reward miners with bonus hashrate for social actions.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingAdminTask(null);
                      setTaskForm({
                        id: `task_promoter_${Date.now()}`,
                        title: '',
                        category: 'promoter',
                        rewardPower: 1000,
                        target: 1,
                        current: 0,
                        maxClicks: 100,
                        clicks: 0,
                        active: true,
                        icon: 'megaphone',
                        link: '',
                      });
                      setTaskModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-md text-xs active:scale-95"
                  >
                    <Megaphone className="w-4 h-4" /> + Add Promoter Link
                  </button>
                  <button
                    onClick={handleOpenCreateTask}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm text-xs active:scale-95"
                  >
                    <Plus className="w-4 h-4" /> + Create Task
                  </button>
                </div>
              </div>

              {/* Task Cards */}
              {adminTasks.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-xs">
                  No tasks yet. Click "+ Add Promoter Link" or "+ Create Task" to add a bounty campaign.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {adminTasks.map((t: any) => {
                    const isLimitReached = t.maxClicks > 0 && (t.clicks || 0) >= t.maxClicks;
                    const isPaused = t.active === false;
                    const clickPct = t.maxClicks > 0 ? Math.min(100, Math.round(((t.clicks || 0) / t.maxClicks) * 100)) : 100;

                    return (
                      <div
                        key={t.id}
                        className={`p-4 rounded-xl bg-[#12141A] border flex flex-col justify-between space-y-4 transition-colors ${isLimitReached
                            ? 'border-purple-500/40 bg-purple-950/10'
                            : isPaused
                              ? 'border-amber-500/30'
                              : 'border-zinc-800/80 hover:border-zinc-700'
                          }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              {t.category === 'promoter' || t.category === 'follow' ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase flex items-center gap-1">
                                  <Megaphone className="w-3 h-3 text-pink-400" /> PROMOTER TAB
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#181B22] text-zinc-300 border border-zinc-700 uppercase">
                                  {t.category || 'CAMPAIGN'}
                                </span>
                              )}

                              {isLimitReached ? (
                                <span className="px-2 py-0.5 rounded text-[9px] font-black bg-purple-500/20 text-purple-300 border border-purple-500/40">
                                  🎯 TARGET MET (EXPIRED)
                                </span>
                              ) : isPaused ? (
                                <span className="px-2 py-0.5 rounded text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                  ⏸️ PAUSED
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> LIVE
                                </span>
                              )}
                            </div>

                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              +{(t.rewardPower || 0).toLocaleString()} GH/s
                            </span>
                          </div>

                          <h4 className="font-bold text-white text-xs mt-3">{t.title}</h4>
                          {t.link && (
                            <a
                              href={t.link}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 mt-1 truncate"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span className="truncate">{t.link}</span>
                            </a>
                          )}

                          {/* Clicks Delivered Tracker & Target Limit */}
                          <div className="mt-3 bg-[#0d0f17] p-2.5 rounded-lg border border-zinc-800/80 space-y-1.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-zinc-400 font-bold flex items-center gap-1">
                                🔥 Clicks Delivered:
                              </span>
                              <span className={isLimitReached ? "text-purple-400 font-black" : "text-amber-400 font-black"}>
                                {t.clicks || 0} / {t.maxClicks > 0 ? `${t.maxClicks} (${clickPct}%)` : '∞ (Unlimited)'}
                              </span>
                            </div>

                            {t.target > 0 && (t.category === 'deposit' || t.category === 'referral' || t.category === 'other') && (
                              <div className="text-[10px] text-cyan-400 font-bold flex items-center justify-between border-t border-zinc-800/60 pt-1">
                                <span>Miner Goal Target:</span>
                                <span className="font-mono text-white">
                                  {t.category === 'deposit' ? `${t.target} USDT` : `${t.target} Friends`}
                                </span>
                              </div>
                            )}

                            <div className="h-1.5 w-full bg-[#161822] rounded-full overflow-hidden">
                              <div
                                className={isLimitReached ? "bg-purple-500 h-full" : "bg-gradient-to-r from-amber-500 to-emerald-400 h-full"}
                                style={{ width: `${Math.min(100, Math.max(3, clickPct))}%` }}
                              />
                            </div>

                            <div className="text-[9px] text-zinc-500">
                              {isLimitReached ? (
                                <span className="text-purple-400 font-bold">Auto-hidden from miners (clicks target completed).</span>
                              ) : t.maxClicks > 0 ? (
                                <span>{Math.max(0, t.maxClicks - (t.clicks || 0))} clicks remaining before task auto-disappears.</span>
                              ) : (
                                <span>Ongoing task with no click limit.</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-2 border-t border-zinc-800">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleResetTaskClicks(t.id)}
                              title="Reset clicks counter to 0"
                              className="px-2 py-1 rounded bg-[#181B22] hover:bg-zinc-800 text-amber-400 hover:text-amber-300 border border-zinc-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <RefreshCw className="w-2.5 h-2.5" /> Reset Clicks
                            </button>
                            <button
                              onClick={() => handleToggleTaskActive(t.id)}
                              title={t.active === false ? "Activate task" : "Pause task"}
                              className="px-2 py-1 rounded bg-[#181B22] hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              {t.active === false ? '▶ Resume' : '⏸ Pause'}
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenEditTask(t)}
                              className="px-2.5 py-1 rounded bg-[#181B22] hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700 text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Edit className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteAdminTask(t.id)}
                              className="p-1 rounded bg-[#181B22] hover:bg-red-950/40 text-zinc-400 hover:text-red-400 border border-zinc-700 transition-colors cursor-pointer"
                              title="Delete Task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Task Editor Modal */}
              {taskModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                  <form
                    onSubmit={(e) => { e.preventDefault(); handleSaveAdminTask(taskForm); }}
                    className="w-full max-w-md bg-[#0F1117] border border-zinc-800 rounded-xl p-5 space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                      <span className="font-bold text-white uppercase tracking-wider text-xs">
                        {editingAdminTask ? 'Edit Task' : taskForm.category === 'promoter' ? 'Add Promoter Channel / Link' : 'Create New Task'}
                      </span>
                      <button type="button" onClick={() => setTaskModalOpen(false)} className="text-zinc-400 hover:text-white text-xs cursor-pointer">✕</button>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">Task Title</label>
                        <input type="text" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="e.g. Join Official Discussion Group" className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2 text-white text-xs" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">Reward (Power)</label>
                          <input type="number" required value={taskForm.rewardPower} onChange={(e) => setTaskForm({ ...taskForm, rewardPower: parseInt(e.target.value) || 0 })} className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2 text-white font-bold text-xs" />
                        </div>
                        <div>
                          <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">Category</label>
                          <select value={taskForm.category} onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })} className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2 text-white cursor-pointer text-xs">
                            <option value="promoter">⭐ Promoter Tab (Live Channel / Any Link)</option>
                            <option value="follow">Follow Telegram Channel (Promoter Tab)</option>
                            <option value="social">Social Media (Twitter/TG/YT)</option>
                            <option value="referral">Referral Milestone</option>
                            <option value="deposit">Deposit Achievement</option>
                            <option value="other">General Task</option>
                          </select>
                        </div>
                      </div>

                      {/* User Goal Target Requirement for In-App Quests & Referrals */}
                      {(taskForm.category === 'deposit' || taskForm.category === 'referral' || taskForm.category === 'other') && (
                        <div>
                          <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">
                            {taskForm.category === 'deposit'
                              ? 'Deposit Requirement ($ USDT)'
                              : taskForm.category === 'referral'
                                ? 'Required Direct Referrals (Friends Count)'
                                : 'Miner Target Goal Requirement'}
                          </label>
                          <input
                            type="number"
                            step={taskForm.category === 'deposit' ? '0.5' : '1'}
                            min="0"
                            value={taskForm.target}
                            onChange={(e) => setTaskForm({ ...taskForm, target: parseFloat(e.target.value) || 0 })}
                            placeholder={taskForm.category === 'deposit' ? '5.00' : '3'}
                            className="w-full bg-[#181B22] border border-cyan-500/50 rounded-lg p-2 text-white font-bold text-xs"
                          />
                          <span className="text-[10px] text-cyan-400 mt-0.5 block">
                            Goal that each individual miner must achieve to unlock & claim the reward.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">Platform Click Budget (Max Clicks)</label>
                          <input
                            type="number"
                            min="0"
                            value={taskForm.maxClicks}
                            onChange={(e) => setTaskForm({ ...taskForm, maxClicks: parseInt(e.target.value) || 0 })}
                            placeholder="0 = Unlimited platform-wide"
                            className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2 text-white font-bold text-xs"
                          />
                          <span className="text-[10px] text-zinc-500 mt-0.5 block">0 = unlimited clicks</span>
                        </div>
                        <div>
                          <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">Active Status</label>
                          <div className="pt-2">
                            <label className="flex items-center gap-2 cursor-pointer text-xs text-white">
                              <input
                                type="checkbox"
                                checked={taskForm.active}
                                onChange={(e) => setTaskForm({ ...taskForm, active: e.target.checked })}
                                className="rounded border-zinc-700 text-amber-500"
                              />
                              <span>Visible to Miners</span>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="text-zinc-400 block mb-1 text-[11px] font-bold uppercase">Destination Link (Telegram / Website)</label>
                        <input type="text" value={taskForm.link} onChange={(e) => setTaskForm({ ...taskForm, link: e.target.value })} placeholder="https://t.me/... or https://x.com/..." className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2 text-white text-xs" />
                      </div>

                      <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300">
                        <span className="font-bold text-amber-400">💡 Auto-Disappear Rule:</span>
                        <p className="text-zinc-400 text-[10px] mt-0.5 leading-relaxed">
                          When a miner clicks/claims the task, it disappears for that user immediately. When the total clicks budget ({taskForm.maxClicks > 0 ? `${taskForm.maxClicks} clicks` : 'unlimited'}) is reached, the task automatically disappears for ALL miners platform-wide so no extra clicks are delivered.
                        </p>
                      </div>

                      {(taskForm.category === 'promoter' || taskForm.category === 'follow' || taskForm.category === 'social') && (
                        <div className="p-2.5 rounded-lg bg-purple-950/40 border border-purple-500/40 text-[11px] text-purple-200 flex items-start gap-2">
                          <Megaphone className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-white">Live in Promoter Channels Tab:</span>
                            <p className="text-purple-300 text-[10px] mt-0.5 leading-relaxed">
                              This link appears immediately in the app's <strong>Promoter Channels</strong> tab for all users to join & claim power!
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                      <button type="button" onClick={() => setTaskModalOpen(false)} className="px-3 py-1.5 rounded-lg bg-[#181B22] text-zinc-300 text-xs border border-zinc-700 cursor-pointer">Cancel</button>
                      <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer">Save Task</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
            TAB: CUSTOM CAMPAIGN TRACKING LINKS
           ========================================================================= */}
          {currentTab === 'campaigns' && (
            <div className="space-y-6">
              {/* Header + Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#12141A] border border-zinc-800/80 rounded-xl p-5 shadow-xl">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-white text-base sm:text-lg flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-sky-500/20 text-sky-400">🔗</span>
                      Campaign Tracking Links
                    </h3>
                    <span className="bg-sky-500/20 text-sky-400 text-[10px] font-black px-2 py-0.5 rounded border border-sky-500/30">
                      {campaigns.length} Active
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Create custom shareable links for promoters & influencers. Monitor exact joined miners, active mining rigs, and deposit volume generated.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      const defaultSlug = `c_${Date.now().toString(36)}`;
                      setCampaignForm({ name: '', slug: defaultSlug, note: '' });
                      setCampaignModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-sky-500/20 transition-all shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Create Tracking Link
                  </button>
                </div>
              </div>

              {/* Top 4 KPI Cards for Campaigns */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-sky-500">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    TRACKING LINKS
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-white mt-1">
                    {campaigns.length}
                  </div>
                  <span className="text-[10px] text-zinc-500">Active campaigns</span>
                </div>

                <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-amber-500">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    TOTAL JOINED MINERS
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-amber-400 mt-1">
                    {campaigns.reduce((acc, c) => acc + (c.joinedMiners || 0), 0).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-amber-500/80 font-medium">Joined through tracking links</span>
                </div>

                <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-emerald-500">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    ACTIVE MINERS
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">
                    {campaigns.reduce((acc, c) => acc + (c.activeMiners || 0), 0).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-emerald-500/80 font-medium">Active mining rigs</span>
                </div>

                <div className="bg-[#12141A] rounded-xl border border-zinc-800/80 p-4 border-b-2 border-b-purple-500">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                    DEPOSIT VOLUME
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-purple-400 mt-1">
                    ${campaigns.reduce((acc, c) => acc + (c.totalDepositedUsd || 0), 0).toFixed(2)}
                  </div>
                  <span className="text-[10px] text-purple-400/80 font-medium">
                    {campaigns.reduce((acc, c) => acc + (c.depositorsCount || 0), 0)} paid depositors
                  </span>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filter campaigns by name, slug or note..."
                    value={campaignSearch}
                    onChange={(e) => setCampaignSearch(e.target.value)}
                    className="w-full bg-[#12141A] border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <button
                  onClick={loadCampaigns}
                  className="px-3.5 py-2.5 rounded-xl bg-[#12141A] hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Stats
                </button>
              </div>

              {/* Campaign Links List / Cards */}
              <div className="space-y-4">
                {campaigns
                  .filter(c => {
                    if (!campaignSearch.trim()) return true;
                    const q = campaignSearch.toLowerCase();
                    return (
                      c.name?.toLowerCase().includes(q) ||
                      c.slug?.toLowerCase().includes(q) ||
                      c.note?.toLowerCase().includes(q)
                    );
                  })
                  .map((camp) => {
                    const botLink = camp.botLink || `https://t.me/teslaFarmbot?start=c_${camp.slug}`;
                    const isCopied = copiedText === botLink;

                    return (
                      <div
                        key={camp.id}
                        className="bg-[#12141A] border border-zinc-800/80 hover:border-zinc-700/80 rounded-xl p-5 transition-all shadow-lg space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-white text-base">
                                {camp.name}
                              </span>
                              <span className="text-[10px] font-mono bg-sky-500/10 text-sky-400 border border-sky-500/30 px-2 py-0.5 rounded font-bold">
                                c_{camp.slug}
                              </span>
                              <span className="text-[10px] text-zinc-500">
                                Created {new Date(camp.createdAt || Date.now()).toLocaleDateString()}
                              </span>
                            </div>
                            {camp.note && (
                              <p className="text-xs text-zinc-400 italic">
                                "{camp.note}"
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(botLink);
                                setCopiedText(botLink);
                                toast.success('Tracking link copied to clipboard!');
                                setTimeout(() => setCopiedText(null), 2000);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${isCopied
                                  ? 'bg-emerald-500 text-black'
                                  : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40'
                                }`}
                            >
                              {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              {isCopied ? 'COPIED!' : 'COPY BOT LINK'}
                            </button>

                            <button
                              onClick={() => handleDeleteCampaign(camp.id, camp.name)}
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all cursor-pointer"
                              title="Delete campaign tracking link"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Shareable Link Box */}
                        <div className="bg-[#181B22] border border-zinc-800 rounded-lg p-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-[10px] uppercase font-bold text-zinc-500 shrink-0">
                              Telegram Link:
                            </span>
                            <span className="font-mono text-xs text-sky-400 truncate select-all">
                              {botLink}
                            </span>
                          </div>
                          <a
                            href={botLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Test Link
                          </a>
                        </div>

                        {/* Performance Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                          <div className="bg-[#0E1015] border border-zinc-800/80 rounded-lg p-3">
                            <span className="text-[10px] font-bold text-zinc-400 block uppercase">
                              Miners Joined
                            </span>
                            <div className="text-lg font-black text-white mt-0.5">
                              {(camp.joinedMiners || 0).toLocaleString()}
                            </div>
                            <span className="text-[10px] text-zinc-500">Total registered</span>
                          </div>

                          <div className="bg-[#0E1015] border border-zinc-800/80 rounded-lg p-3">
                            <span className="text-[10px] font-bold text-zinc-400 block uppercase">
                              Active Mining
                            </span>
                            <div className="text-lg font-black text-emerald-400 mt-0.5">
                              {(camp.activeMiners || 0).toLocaleString()}
                            </div>
                            <span className="text-[10px] text-zinc-500">Started rig session</span>
                          </div>

                          <div className="bg-[#0E1015] border border-zinc-800/80 rounded-lg p-3">
                            <span className="text-[10px] font-bold text-zinc-400 block uppercase">
                              Paid Depositors
                            </span>
                            <div className="text-lg font-black text-amber-400 mt-0.5">
                              {camp.depositorsCount || 0}
                            </div>
                            <span className="text-[10px] text-zinc-500">
                              {camp.joinedMiners > 0
                                ? `${((camp.depositorsCount / camp.joinedMiners) * 100).toFixed(1)}% conversion`
                                : '0% conversion'}
                            </span>
                          </div>

                          <div className="bg-[#0E1015] border border-zinc-800/80 rounded-lg p-3">
                            <span className="text-[10px] font-bold text-zinc-400 block uppercase">
                              Deposit Volume
                            </span>
                            <div className="text-lg font-black text-purple-400 mt-0.5">
                              ${(camp.totalDepositedUsd || 0).toFixed(2)}
                            </div>
                            <span className="text-[10px] text-zinc-500">Total generated USD</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {campaigns.length === 0 && (
                  <div className="bg-[#12141A] border border-zinc-800 rounded-xl p-12 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-sky-500/10 text-sky-400 flex items-center justify-center mx-auto text-xl font-bold">
                      🔗
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-extrabold text-white text-base">No Tracking Links Created Yet</h4>
                      <p className="text-xs text-zinc-400 max-w-md mx-auto">
                        Create your first custom bot link to share with Telegram channel owners, YouTube influencers, or forums to track how many miners join from that specific source!
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const defaultSlug = `c_${Date.now().toString(36)}`;
                        setCampaignForm({ name: '', slug: defaultSlug, note: '' });
                        setCampaignModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer shadow-lg"
                    >
                      <Plus className="w-4 h-4" />
                      Create First Tracking Link
                    </button>
                  </div>
                )}
              </div>

              {/* Modal: Create Tracking Link */}
              {campaignModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <form
                    onSubmit={handleCreateCampaign}
                    className="bg-[#12141A] border border-zinc-800 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="p-1 rounded-lg bg-sky-500/20 text-sky-400 text-base">🔗</span>
                        <h3 className="font-extrabold text-white text-base">Create Campaign Tracking Link</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCampaignModalOpen(false)}
                        className="text-zinc-400 hover:text-white text-sm cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="space-y-4 text-xs font-sans">
                      <div>
                        <label className="text-zinc-400 block mb-1 font-bold uppercase text-[11px]">
                          Campaign Name / Source *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Crypto VIP Telegram Channel, YouTube Reviewer, Twitter Bounty"
                          value={campaignForm.name}
                          onChange={(e) => {
                            const name = e.target.value;
                            const slugAuto = name
                              .toLowerCase()
                              .replace(/[^a-z0-9]/g, '_')
                              .replace(/_+/g, '_')
                              .slice(0, 24);
                            setCampaignForm({
                              ...campaignForm,
                              name,
                              slug: slugAuto || campaignForm.slug,
                            });
                          }}
                          className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white text-xs font-semibold focus:outline-none focus:border-sky-400"
                        />
                      </div>

                      <div>
                        <label className="text-zinc-400 block mb-1 font-bold uppercase text-[11px]">
                          Custom Slug / Code (Alphanumeric)
                        </label>
                        <div className="flex items-center gap-1.5 bg-[#181B22] border border-zinc-700 rounded-lg px-3 py-2 text-white">
                          <span className="text-zinc-500 font-mono text-xs">start=c_</span>
                          <input
                            type="text"
                            required
                            placeholder="e.g. vip_channel"
                            value={campaignForm.slug.replace(/^c_/i, '')}
                            onChange={(e) => {
                              const clean = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                              setCampaignForm({ ...campaignForm, slug: clean });
                            }}
                            className="bg-transparent border-none p-0 text-white font-mono text-xs flex-1 focus:outline-none font-bold"
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500 mt-1 block">
                          Unique identifier in the Telegram /start URL.
                        </span>
                      </div>

                      {/* Live URL Preview */}
                      <div className="bg-[#0E1015] border border-sky-500/30 rounded-xl p-3.5 space-y-2">
                        <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">
                          ⚡ Live Generated Tracking URL Preview:
                        </span>
                        <div className="font-mono text-xs text-white bg-black/60 p-2 rounded border border-zinc-800 break-all select-all">
                          https://t.me/teslaFarmbot?start=c_{campaignForm.slug.replace(/^c_/i, '') || 'your_code'}
                        </div>
                        <p className="text-[10px] text-zinc-400 leading-relaxed">
                          Share this link with anyone. When someone taps it, they launch the bot and are tagged automatically. You'll see their registration, mining status, and deposit volume right here!
                        </p>
                      </div>

                      <div>
                        <label className="text-zinc-400 block mb-1 font-bold uppercase text-[11px]">
                          Optional Notes / Channel Details
                        </label>
                        <textarea
                          rows={2}
                          placeholder="e.g. Paid $50 for pinned post on @channel until Nov 1st"
                          value={campaignForm.note}
                          onChange={(e) => setCampaignForm({ ...campaignForm, note: e.target.value })}
                          className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2 text-white text-xs resize-none focus:outline-none focus:border-sky-400"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setCampaignModalOpen(false)}
                        className="px-4 py-2 rounded-lg bg-[#181B22] text-zinc-300 text-xs font-bold border border-zinc-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isCreatingCampaign}
                        className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-xs cursor-pointer shadow-lg disabled:opacity-50"
                      >
                        {isCreatingCampaign ? 'Generating Link...' : 'Create & Copy Link'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
            TAB 7B: REFERRAL CAMPAIGN (REFERRAL RUSH)
           ========================================================================= */}
          {currentTab === 'referralCampaign' && <ReferralCampaignView initialSubTab={campaignSubTab} />}

          {/* =========================================================================
            TAB 7: SETTINGS & PERMANENTLY LOCKED MASTER WALLETS
           ========================================================================= */}
          {currentTab === 'settings' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              {/* Maintenance Mode Control Card */}
              <div className={`bg-[#12141A] border rounded-xl p-6 space-y-4 shadow-xl ${maintenanceActive ? 'border-amber-500/60' : 'border-zinc-800/80'}`}>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${maintenanceActive ? 'bg-amber-500/15 border-amber-500/40 text-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-white text-base">
                        🛠️ Platform Maintenance Mode
                      </h3>
                      <p className={`text-xs font-bold mt-0.5 ${maintenanceActive ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {maintenanceActive
                          ? '🔴 MAINTENANCE ON — All users see Under Maintenance screen'
                          : '🟢 PLATFORM LIVE — Users have normal access'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingMaintenance}
                    onClick={() => handleSaveMaintenance(!maintenanceActive, maintenanceMessage)}
                    className={`px-4 py-2 rounded-lg font-extrabold text-xs cursor-pointer transition-all disabled:opacity-50 ${maintenanceActive
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                        : 'bg-amber-500 hover:bg-amber-400 text-black'
                      }`}
                  >
                    {isSavingMaintenance
                      ? 'Saving...'
                      : maintenanceActive
                        ? 'Disable Maintenance'
                        : 'Enable Maintenance'}
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <label className="text-zinc-400 font-bold block">
                    MAINTENANCE MESSAGE (SHOWN TO USERS)
                  </label>
                  <textarea
                    rows={2}
                    value={maintenanceMessage}
                    onChange={(e) => setMaintenanceMessage(e.target.value)}
                    placeholder="Tesla Mining is currently undergoing maintenance. All balances and hashrates are safely preserved."
                    className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white text-xs focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-zinc-500">
                      Support handle <code className="text-zinc-300">@TeslaOfficalSupport</code> is automatically shown on the maintenance screen.
                    </span>
                    <button
                      type="button"
                      disabled={isSavingMaintenance}
                      onClick={() => handleSaveMaintenance(maintenanceActive, maintenanceMessage)}
                      className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      Save Message
                    </button>
                  </div>
                </div>
              </div>

              {/* Daily Telegram Story Bounty Campaign Control Card */}
              <div className={`bg-[#12141A] border rounded-xl p-6 space-y-4 shadow-xl ${storyCampaignEnabled ? 'border-cyan-500/50' : 'border-zinc-800/80'}`}>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${storyCampaignEnabled ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                      <Share2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-white text-base flex items-center gap-2">
                        📱 Daily Telegram Story Bounty
                        <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/40 font-mono">
                          ${storyRewardUsd.toFixed(2)} USDT / 24h
                        </span>
                      </h3>
                      <p className={`text-xs font-bold mt-0.5 ${storyCampaignEnabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {storyCampaignEnabled
                          ? '🟢 ACTIVE — All users can share 9:16 templates to their Telegram Stories and earn $0.03 daily'
                          : '⏸️ PAUSED — Story bounty is currently disabled'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingStorySettings}
                    onClick={() => handleSaveStorySettings(!storyCampaignEnabled, storyRewardUsd)}
                    className={`px-4 py-2 rounded-lg font-extrabold text-xs cursor-pointer transition-all disabled:opacity-50 ${storyCampaignEnabled
                        ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-950/40'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-950/40'
                      }`}
                  >
                    {isSavingStorySettings
                      ? 'Saving...'
                      : storyCampaignEnabled
                        ? 'Pause Campaign'
                        : 'Activate Campaign'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="text-zinc-400 font-bold block mb-1">
                      REWARD PER 24H CLAIM (USDT)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="1.00"
                        value={storyRewardUsd}
                        onChange={(e) => setStoryRewardUsd(Math.max(0.01, parseFloat(e.target.value) || 0.03))}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white text-xs font-mono focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        disabled={isSavingStorySettings}
                        onClick={() => handleSaveStorySettings(storyCampaignEnabled, storyRewardUsd)}
                        className="px-3.5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 font-bold block mb-1">
                      ACTIVE 9:16 VERTICAL TEMPLATES
                    </label>
                    <div className="p-2.5 rounded-lg bg-[#181B22] border border-zinc-800 text-[11px] text-zinc-300 font-medium">
                      ⚡ 3 templates loaded: <span className="text-amber-400 font-bold">Flash Deal ($15 ➔ +$5)</span>, <span className="text-cyan-400 font-bold">AI Superminer (10% Daily)</span>, <span className="text-emerald-400 font-bold">Instant Payouts ($0.10)</span>.
                    </div>
                  </div>
                </div>
              </div>

              {/* Master Wallets Security Card */}
              <div className="bg-[#12141A] border border-emerald-500/40 rounded-xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-base">
                      Master Vault Receiving Addresses
                    </h3>
                    <p className="text-xs text-emerald-400 font-bold mt-0.5">
                      🔒 STRICT SECURITY LOCK: HARDCODED & IMMUTABLE
                    </p>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  All 5 official master deposit addresses below are permanently hard-locked into backend server code.
                  Neither admin accounts nor any API request can alter or redirect these destination vaults.
                </p>

                <div className="space-y-3 pt-2">
                  {LOCKED_MASTER_WALLETS.map((w) => (
                    <div key={w.id} className="bg-[#181B22] border border-zinc-800 rounded-lg p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{w.network} ({w.symbol})</span>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                          🔒 LOCKED
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-[#0E1015] border border-zinc-800 rounded p-2">
                        <span className="font-mono text-xs text-zinc-300 truncate select-all">
                          {w.address}
                        </span>
                        <button
                          onClick={() => handleCopy(w.address)}
                          className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          COPY
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Platform Economy Engine Configurations */}
              <div className="bg-[#12141A] border border-zinc-800/80 rounded-xl p-6 space-y-6 shadow-xl">
                <div className="border-b border-zinc-800 pb-3">
                  <h3 className="font-extrabold text-white text-base">⚙️ Mining Math & Economy Parameters</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">Adjust daily mining returns, session timer, and minimum financial thresholds</p>
                </div>

                <div className="space-y-4 text-xs font-sans">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-zinc-400 font-bold block mb-1">DAILY MINING PROFIT (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        defaultValue={settings?.dailyProfitPercent || 1.43}
                        onChange={(e) => setSettings({ ...settings!, dailyProfitPercent: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-zinc-400 font-bold block mb-1">POWER PER $1 USD (GH/s)</label>
                      <input
                        type="number"
                        defaultValue={settings?.powerPerUsd || 10000}
                        onChange={(e) => setSettings({ ...settings!, powerPerUsd: parseInt(e.target.value) || 0 })}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-zinc-400 font-bold block mb-1">SESSION DURATION (HOURS)</label>
                      <input
                        type="number"
                        defaultValue={settings?.sessionHours || 6}
                        onChange={(e) => setSettings({ ...settings!, sessionHours: parseFloat(e.target.value) || 6 })}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-zinc-400 font-bold block mb-1">MIN PAYOUT ($ USD)</label>
                      <input
                        type="number"
                        step="0.01"
                        defaultValue={settings?.minPayoutUsd || 0.10}
                        onChange={(e) => setSettings({ ...settings!, minPayoutUsd: parseFloat(e.target.value) || 0.10 })}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-zinc-400 font-bold block mb-1">MIN DEPOSIT ($ USD)</label>
                      <input
                        type="number"
                        step="0.10"
                        defaultValue={settings?.minDepositUsd || 1.0}
                        onChange={(e) => setSettings({ ...settings!, minDepositUsd: parseFloat(e.target.value) || 1.0 })}
                        className="w-full bg-[#181B22] border border-zinc-700 rounded-lg p-2.5 text-white font-bold"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      adminApi.updateSettings(settings).then(() => {
                        toast.success('Platform economy parameters saved');
                      });
                    }}
                    className="w-full py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs uppercase tracking-wider cursor-pointer shadow-md transition-all active:scale-98"
                  >
                    SAVE PLATFORM SETTINGS
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* MODALS */}
      <DeepUserModal
        user={inspectUser}
        onClose={() => setInspectUser(null)}
        onSaveNotes={async (telegramId, notes, tag) => {
          try {
            await adminApi.saveUserNotes(telegramId, { notes, verificationTag: tag });
            toast.success('Dossier updated');
            setInspectUser(null);
            loadUsers();
          } catch {
            toast.error('Failed to update notes');
          }
        }}
        onOpenAdjust={(u) => {
          setInspectUser(null);
          setAdjustingUser(u);
        }}
      />

      <AdjustUserModal
        user={adjustingUser}
        onClose={() => setAdjustingUser(null)}
        onSubmit={handleAdjustSubmit}
      />

      {manualDepositOpen && (
        <ManualDepositModal
          onClose={() => setManualDepositOpen(false)}
          onSubmit={handleManualDepositSubmit}
        />
      )}

      {payoutModalState && (
        <PayoutActionModal
          payout={payoutModalState.payout}
          action={payoutModalState.action}
          onClose={() => setPayoutModalState(null)}
          onSubmit={handlePayoutActionSubmit}
        />
      )}
    </div>
  );
};
