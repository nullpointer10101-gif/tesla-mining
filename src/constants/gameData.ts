import { AgentNode, TaskItem, UserState } from '../types/game';

export const SWAP_RATE = 10000; // 10,000 $NEURON = 1.00 USDT
export const TOKEN_NAME = '$NEURON';
export const BASE_YIELD_PER_GH_PER_SEC = 0.0035; // 100 GH/s -> 0.35 tokens/sec -> 1,260 tokens/hour -> ~0.126 USDT/hr
export const MINING_CYCLE_SECONDS = 8 * 3600; // 8 Hours per mining shift
export const MIN_WITHDRAW_USDT = 5.0; // Minimum 5 USDT withdrawal

// The AI Worker Nodes / Hashrate Hardware Tiers
export const AGENT_NODES: AgentNode[] = [
  {
    id: 'node_nano',
    name: 'Nano Cortex Agent',
    tier: 1,
    hashrateGh: 25,
    costTokens: 5000,
    costUsdt: 1.5,
    dailyYieldTokens: 7560,
    description: 'Lightweight neural micro-agent optimized for edge compute.',
    icon: 'Cpu',
    accentColor: '#06b6d4',
  },
  {
    id: 'node_tensor',
    name: 'Tensor Core Pod',
    tier: 2,
    hashrateGh: 100,
    costTokens: 18000,
    costUsdt: 5.0,
    dailyYieldTokens: 30240,
    description: 'High-density GPU matrix with 4th-gen tensor acceleration.',
    icon: 'Layers',
    accentColor: '#10b981',
  },
  {
    id: 'node_neural_server',
    name: 'Sovereign AI Server',
    tier: 3,
    hashrateGh: 450,
    costTokens: 75000,
    costUsdt: 20.0,
    dailyYieldTokens: 136080,
    description: 'Enterprise rack featuring 8x SXM5 interconnects for LLM inferences.',
    icon: 'Server',
    accentColor: '#8b5cf6',
  },
  {
    id: 'node_quantum_cluster',
    name: 'Quantum Synapse Cluster',
    tier: 4,
    hashrateGh: 2200,
    costTokens: 320000,
    costUsdt: 80.0,
    dailyYieldTokens: 665280,
    description: 'Cryogenic optical compute cluster operating near zero latency.',
    icon: 'Sparkles',
    accentColor: '#f59e0b',
  },
  {
    id: 'node_hyper_superpod',
    name: 'AGI Superpod Datacenter',
    tier: 5,
    hashrateGh: 10000,
    costTokens: 1250000,
    costUsdt: 300.0,
    dailyYieldTokens: 3024000,
    description: 'Ultra-scale megawatt AI datacenter powering autonomous intelligence.',
    icon: 'Zap',
    accentColor: '#ec4899',
  },
];

// Tasks & Bounties
export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'task_tg_channel',
    title: 'Join Official Announcement Channel',
    description: 'Stay updated on hashrate bonuses, drops & platform announcements',
    category: 'telegram',
    rewardType: 'TOKENS',
    rewardAmount: 2500,
    link: 'https://t.me/NeuronFarmNews',
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'task_tg_group',
    title: 'Join Global Miners Community',
    description: 'Chat with other miners, share strategies and earning proofs',
    category: 'telegram',
    rewardType: 'HASH_RATE',
    rewardAmount: 15, // +15 GH/s boost
    link: 'https://t.me/NeuronFarmChat',
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'task_twitter',
    title: 'Follow Neuron Farm on X',
    description: 'Get verified on X for extra computing allocation',
    category: 'social',
    rewardType: 'TOKENS',
    rewardAmount: 3000,
    link: 'https://x.com/NeuronFarmAI',
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'task_partner_ton',
    title: 'Explore Partner TON DEX',
    description: 'Visit our liquidity partner on Telegram Web3',
    category: 'partner',
    rewardType: 'HASH_RATE',
    rewardAmount: 20, // +20 GH/s boost
    link: 'https://t.me/dedust_bot',
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'task_invite_3',
    title: 'Invite 3 Active Mining Friends',
    description: 'Expand the neural cluster and receive a permanent hashrate boost',
    category: 'partner',
    rewardType: 'HASH_RATE',
    rewardAmount: 50, // +50 GH/s boost
    isCompleted: false,
    isClaimed: false,
  },
];

// 7-Day Login Streak Rewards
export const STREAK_REWARDS = [
  { day: 1, type: 'TOKENS', amount: 1000, label: '1,000 $NEURON' },
  { day: 2, type: 'HASH_RATE', amount: 10, label: '+10 GH/s Power' },
  { day: 3, type: 'TOKENS', amount: 3500, label: '3,500 $NEURON' },
  { day: 4, type: 'USDT', amount: 0.5, label: '0.50 USDT' },
  { day: 5, type: 'HASH_RATE', amount: 25, label: '+25 GH/s Power' },
  { day: 6, type: 'TOKENS', amount: 10000, label: '10,000 $NEURON' },
  { day: 7, type: 'HASH_RATE', amount: 100, label: '+100 GH/s Supercharged' },
];

// Initial user state for new players
export const INITIAL_USER_STATE: UserState = {
  id: 'usr_' + Math.floor(Math.random() * 1000000),
  telegramId: 894321782,
  username: 'NeuralPioneer',
  firstName: 'Pioneer',
  avatarUrl: '',

  tokenBalance: 2500,
  usdtBalance: 1.25,
  tonBalance: 0.5,

  baseHashrateGh: 20, // Free 20 GH/s to start earning immediately
  totalHashrateGh: 20,
  isMiningActive: true,
  miningCycleSeconds: MINING_CYCLE_SECONDS,
  miningStartedAt: Date.now() - 3600 * 1000, // Started 1 hour ago
  unclaimedTokens: 252.0,
  lastCalculatedAt: Date.now(),
  lifetimeFarmedTokens: 4850,

  overclockExpiresAt: 0,
  autoRebootActive: false,
  autoRebootExpiresAt: 0,
  ownedNodes: {
    node_nano: 1,
  },

  referralCode: 'ref_894321782',
  tier1FriendsCount: 3,
  tier2FriendsCount: 1,
  unclaimedReferralTokens: 1420,
  unclaimedReferralUsdt: 0.45,
  totalReferralUsdt: 1.85,
  friends: [
    {
      id: 'f1',
      username: 'AlexCrypto',
      tier: 1,
      hashrateGh: 125,
      commissionEarnedUsdt: 0.85,
      joinedAt: Date.now() - 86400000 * 2,
      isMining: true,
    },
    {
      id: 'f2',
      username: 'ElenaTon',
      tier: 1,
      hashrateGh: 45,
      commissionEarnedUsdt: 0.35,
      joinedAt: Date.now() - 86400000 * 4,
      isMining: true,
    },
    {
      id: 'f3',
      username: 'DavidMiner',
      tier: 1,
      hashrateGh: 25,
      commissionEarnedUsdt: 0.25,
      joinedAt: Date.now() - 86400000 * 5,
      isMining: false,
    },
  ],

  tasks: DEFAULT_TASKS,
  streakDays: 2,
  lastCheckinDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],

  walletAddress: '',
  transactions: [
    {
      id: 'tx_init_1',
      type: 'CLAIM',
      amount: 1500,
      currency: 'NEURON',
      status: 'COMPLETED',
      timestamp: Date.now() - 3600000 * 5,
      note: 'Mining Cycle Reward',
    },
    {
      id: 'tx_init_2',
      type: 'SWAP',
      amount: 1.0,
      currency: 'USDT',
      status: 'COMPLETED',
      timestamp: Date.now() - 3600000 * 3,
      note: 'Sold 10,000 $NEURON',
    },
  ],
};
