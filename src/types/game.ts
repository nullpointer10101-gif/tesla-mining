export type TransactionType = 'CLAIM' | 'SWAP' | 'DEPOSIT' | 'WITHDRAW' | 'PURCHASE' | 'REFERRAL';
export type TransactionStatus = 'COMPLETED' | 'PENDING' | 'PROCESSING' | 'REJECTED';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: 'NEURON' | 'USDT' | 'TON';
  status: TransactionStatus;
  timestamp: number;
  address?: string;
  note?: string;
}

export interface AgentNode {
  id: string;
  name: string;
  tier: number;
  hashrateGh: number;
  costTokens: number;
  costUsdt: number;
  description: string;
  dailyYieldTokens: number;
  icon: string;
  accentColor: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  category: 'daily' | 'telegram' | 'social' | 'partner';
  rewardType: 'HASH_RATE' | 'TOKENS' | 'USDT';
  rewardAmount: number;
  link?: string;
  isCompleted: boolean;
  isClaimed: boolean;
}

export interface ReferralFriend {
  id: string;
  username: string;
  tier: 1 | 2;
  hashrateGh: number;
  commissionEarnedUsdt: number;
  joinedAt: number;
  isMining: boolean;
}

export interface UserState {
  id: string;
  telegramId: number;
  username: string;
  firstName: string;
  avatarUrl?: string;

  // Currencies
  tokenBalance: number; // Mined $NEURON tokens
  usdtBalance: number;  // Liquid USDT balance
  tonBalance: number;   // TON balance

  // Cloud Mining & Hashrate
  baseHashrateGh: number;
  totalHashrateGh: number;
  isMiningActive: boolean;
  miningCycleSeconds: number; // default 8 hours (28,800s)
  miningStartedAt: number;
  unclaimedTokens: number;
  lastCalculatedAt: number;
  lifetimeFarmedTokens: number;

  // Active Multipliers & Upgrades
  overclockExpiresAt: number; // 2x multiplier timestamp
  autoRebootActive: boolean;
  autoRebootExpiresAt: number;
  ownedNodes: Record<string, number>; // nodeId -> quantity

  // Referral Network
  referralCode: string;
  referredBy?: string;
  tier1FriendsCount: number;
  tier2FriendsCount: number;
  unclaimedReferralTokens: number;
  unclaimedReferralUsdt: number;
  totalReferralUsdt: number;
  friends: ReferralFriend[];

  // Tasks & Retention
  tasks: TaskItem[];
  streakDays: number;
  lastCheckinDate: string;

  // Wallet & History
  walletAddress?: string;
  transactions: Transaction[];
}
