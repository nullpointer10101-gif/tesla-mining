export type AdminTab =
  | 'overview'
  | 'users'
  | 'deposits'
  | 'payouts'
  | 'broadcast'
  | 'tasks'
  | 'settings'
  | 'security'
  | 'system';

export interface OverviewMetrics {
  totalUsers: number;
  activeMiners: number;
  joinedToday?: number;
  onlineLast24h?: number;
  totalPower: number;
  totalDepositedUsd: number;
  totalWithdrawnUsd: number;
  totalReinvestedUsd: number;
  totalUserUsdBalance: number;
  totalTokensMined: number;
  treasuryBalanceUsd: number;
  pendingPayoutsCount: number;
  pendingPayoutsUsd: number;
  completedPayoutsUsd: number;
  depositByNetwork: Record<string, number>;
}

export interface SystemInfo {
  uptimeSeconds: number;
  nodeVersion: string;
  memoryMb: number;
  botPolling: boolean;
  botUsername: string;
}

export interface OverviewData {
  metrics: OverviewMetrics;
  system: SystemInfo;
  announcement?: { active: boolean; message: string; type?: string; link?: string };
  maintenance?: { active: boolean; message: string };
  recentActivity?: any[];
  auditLogs?: any[];
}

export interface AdminUser {
  telegramId: string;
  username?: string;
  fullName?: string;
  usdBalance: number;
  tokens: number;
  power: number;
  isAgentActive: boolean;
  agentStartedAt?: number;
  agentExpiresAt?: number;
  lastHarvestAt?: number;
  lastSeenAt?: number;
  totalDepositedUsd?: number;
  totalWithdrawnUsd?: number;
  totalReinvestedUsd?: number;
  referralCode?: string;
  referredBy?: string | null;
  createdAt?: number;
  liveTokens?: number;
  isBanned?: boolean;
  banInfo?: any;
  referralsCount?: number;
  isSuspicious?: boolean;
  verificationTag?: 'VERIFIED_LEGIT' | 'SUSPICIOUS' | 'UNVERIFIED' | 'VIP_WHALE' | string;
  adminNotes?: string;
  auditTrail?: any[];
}

export interface DepositRecord {
  id: string;
  telegramId: string;
  username?: string;
  fullName?: string;
  network: string;
  amountUsd: number;
  powerGained?: number;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REJECTED';
  txHash?: string;
  isAuto?: boolean;
  createdAt: number;
  confirmedAt?: number;
  address?: string;
  senderAddress?: string;
  note?: string;
}

export interface PayoutRecord {
  id: string;
  telegramId: string;
  username?: string;
  fullName?: string;
  network: string;
  address: string;
  amountUsd: number;
  status: 'PENDING' | 'PROCESSING' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
  timestamp?: number;
  createdAt?: number;
  processedAt?: number;
  txHash?: string;
  rejectReason?: string;
}

export interface MathSettings {
  dailyProfitPercent: number;
  powerPerUsd: number;
  tokensPerUsd: number;
  usdPerToken: number;
  sessionHours: number;
  reinvestBonusPercent: number;
  minDepositUsd: number;
  minPayoutUsd: number;
  minReinvestUsd: number;
  starterPower: number;
  referralJoinPower: number;
  referralFirstDepositPower: number;
  masterWallets: {
    TON: string;
    BSC: string;
    TRON: string;
    [key: string]: string;
  };
  depositNetworks: Array<{
    id: string;
    name: string;
    symbol: string;
    network: string;
    minDeposit: number;
    active: boolean;
  }>;
}

export interface QuestTask {
  id: string;
  title: string;
  category: string;
  rewardPower: number;
  target: number;
  current: number;
  icon: string;
  link?: string;
  active?: boolean;
}

export interface AuditLogItem {
  id: string;
  action: string;
  details: string;
  adminUser: string;
  timestamp: number;
  ip?: string;
  severity?: 'INFO' | 'WARN' | 'CRITICAL';
}
