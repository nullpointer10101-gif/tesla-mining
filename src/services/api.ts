import axios from 'axios';
import { getActiveTelegramId } from './telegram';

const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:3001/api';
    }
  }
  return 'https://tesla-mining-ifub.onrender.com/api';
};

export const API_BASE = getApiBaseUrl();

// Auth helper for admin headers
const getAdminHeaders = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('tesla_admin_token') || '' : '';
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'x-admin-key': token,
    },
  };
};

export const api = {
  // Get System Status (Maintenance & Live Announcements)
  getSystemStatus: async () => {
    const res = await axios.get(`${API_BASE}/system/status`, { timeout: 15000 });
    return res.data;
  },
  getVerifiedSettlements: async () => {
    const res = await axios.get(`${API_BASE}/payouts/verified-settlements`, { timeout: 12000 });
    return res.data;
  },
  // Get Master Config & Live Deposit Networks from Backend
  getConfig: async () => {
    try {
      const res = await axios.get(`${API_BASE}/config`);
      return res.data;
    } catch {
      return null;
    }
  },

  // Get User Profile with live mined tokens
  getUser: async (telegramId: string = getActiveTelegramId()) => {
    try {
      let refParam = '';
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const startApp = urlParams.get('startapp') || urlParams.get('start') || (window as any).Telegram?.WebApp?.initDataUnsafe?.start_param;
        if (startApp) refParam = `?startapp=${encodeURIComponent(startApp)}`;
      }
      const res = await axios.get(`${API_BASE}/user/${telegramId}${refParam}`, { timeout: 15000 });
      return res.data;
    } catch (e) {
      console.warn('API error, falling back to local user:', e);
      return null;
    }
  },

  // Start Agent Cycle
  startAgent: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/agent/start`, { telegramId });
    return res.data;
  },

  // One-time verification & 500 Power claim
  claimChannelBonus: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/user/claim-channels`, { telegramId });
    return res.data;
  },

  // Buy Power with USD ($1 = 10,000 Power)
  buyPower: async (telegramId: string = getActiveTelegramId(), usdAmount: number) => {
    const res = await axios.post(`${API_BASE}/power/buy`, { telegramId, usdAmount });
    return res.data;
  },

  // Sell Tokens to USD (10,000 Tokens = 1 USD)
  sellTokens: async (telegramId: string = getActiveTelegramId(), tokenAmount?: number) => {
    const res = await axios.post(`${API_BASE}/tokens/sell`, { telegramId, tokenAmount });
    return res.data;
  },

  // Reinvest USD into Power (+5% bonus)
  reinvest: async (telegramId: string = getActiveTelegramId(), usdAmount?: number) => {
    const res = await axios.post(`${API_BASE}/reinvest`, { telegramId, usdAmount });
    return res.data;
  },

  // Create deposit order
  createDeposit: async (telegramId: string = getActiveTelegramId(), networkId: string) => {
    const res = await axios.post(`${API_BASE}/deposit/create`, { telegramId, networkId });
    return res.data;
  },

  // Register active deposit session (No hash, no info required)
  registerDepositIntent: async (telegramId: string = getActiveTelegramId(), networkId: string, amountUsd: number) => {
    try {
      const res = await axios.post(`${API_BASE}/deposit/intent`, { telegramId, networkId, amountUsd });
      return res.data;
    } catch (e) {
      return null;
    }
  },

  // Verify / Auto-credit blockchain deposit
  verifyDeposit: async (telegramId: string = getActiveTelegramId(), networkId: string, amountUsd: number, txHash?: string) => {
    const res = await axios.post(`${API_BASE}/deposit/verify`, { telegramId, networkId, amountUsd, txHash });
    return res.data;
  },

  // On-chain active lookup auto-verify
  autoVerifyDeposit: async (telegramId: string = getActiveTelegramId(), networkId: string, txHash: string, amountUsd: number) => {
    const res = await axios.post(`${API_BASE}/deposit/auto-verify`, { telegramId, networkId, txHash, amountUsd });
    return res.data;
  },

  // Simulate instant deposit for testing
  simulateDeposit: async (telegramId: string = getActiveTelegramId(), networkId: string, amountUsd: number) => {
    const res = await axios.post(`${API_BASE}/deposit/simulate`, { telegramId, networkId, amountUsd });
    return res.data;
  },

  // Request Payout
  requestPayout: async (telegramId: string = getActiveTelegramId(), networkId: string, address: string, amountUsd: number) => {
    const res = await axios.post(`${API_BASE}/payout/request`, { telegramId, networkId, address, amountUsd });
    return res.data;
  },

  getTasks: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/tasks/${telegramId}`);
    return res.data;
  },

  // Track link click on promoter/community tasks
  clickTask: async (taskId: string, telegramId: string = getActiveTelegramId()) => {
    try {
      const res = await axios.post(`${API_BASE}/tasks/click`, { taskId, telegramId });
      return res.data;
    } catch {
      return null;
    }
  },

  // Claim completed task and permanently hide
  claimTask: async (taskId: string, rewardPower: number = 0, telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/tasks/claim`, { telegramId, taskId, rewardPower });
    return res.data;
  },

  // Watch Daily Ad & Claim Power (Max 20/day)
  watchAd: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/tasks/watch-ad`, { telegramId });
    return res.data;
  },

  // Daily Telegram Story Bounty Campaign ($0.03 USDT / 24h)
  getStoryTemplates: async () => {
    const res = await axios.get(`${API_BASE}/story/templates`);
    return res.data;
  },
  getStoryStatus: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/story/status/${telegramId}`);
    return res.data;
  },
  startStoryTimer: async (templateId: string, telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/story/start`, { telegramId, templateId });
    return res.data;
  },
  claimStoryReward: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/story/claim`, { telegramId });
    return res.data;
  },

  // Promote Task (min 500 members for 0.7 GRAM ratio, automated TON payment)
  promoteTask: async (data: { telegramId?: string; title?: string; link: string; members?: number; txHash?: string; memo?: string }) => {
    const telegramId = data.telegramId || getActiveTelegramId();
    const res = await axios.post(`${API_BASE}/tasks/promote`, { ...data, telegramId });
    return res.data;
  },

  // Get referrals
  getReferrals: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/referrals/${telegramId}`);
    return res.data;
  },

  // Get Referral Lootbox Campaign Status & Tiers
  getReferralCrates: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/referral-crates/${telegramId}`);
    return res.data;
  },

  // Open Referral Lootbox
  openReferralCrate: async (tierId: number, telegramId: string = getActiveTelegramId()) => {
    const res = await axios.post(`${API_BASE}/referral-crates/open`, { telegramId, tierId });
    return res.data;
  },

  // Referral Rush Campaign (Independent)
  getReferralCampaign: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/referral-campaign/${telegramId}`);
    return res.data;
  },

  claimReferralCampaignMilestone: async (
    data: { milestoneId: string; payoutMethod: 'USDT_BEP20' | 'GRAM_TON'; walletAddress: string },
    telegramId: string = getActiveTelegramId()
  ) => {
    const res = await axios.post(`${API_BASE}/referral-campaign/claim`, {
      telegramId,
      ...data,
    });
    return res.data;
  },
};

// ============================================================================
// TESLA MINING ADMIN PANEL API
// ============================================================================
export const adminApi = {
  login: async (password: string) => {
    const res = await axios.post(`${API_BASE}/admin/auth`, { password });
    if (res.data?.token) {
      localStorage.setItem('tesla_admin_token', res.data.token);
    }
    return res.data;
  },

  logout: () => {
    localStorage.removeItem('tesla_admin_token');
  },

  getOverview: async () => {
    const res = await axios.get(`${API_BASE}/admin/overview`, getAdminHeaders());
    return res.data;
  },

  getUsers: async (params?: { search?: string; filter?: string; sortBy?: string; page?: number; limit?: number }) => {
    const res = await axios.get(`${API_BASE}/admin/users`, {
      ...getAdminHeaders(),
      params,
    });
    return res.data;
  },

  adjustUser: async (data: {
    telegramId: string;
    usdDelta?: number;
    tokensDelta?: number;
    powerDelta?: number;
    isAgentActive?: boolean;
    resetSession?: boolean;
    reason?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/users/adjust`, data, getAdminHeaders());
    return res.data;
  },

  banUser: async (telegramId: string, reason?: string) => {
    const res = await axios.post(`${API_BASE}/admin/users/ban`, { telegramId, reason }, getAdminHeaders());
    return res.data;
  },

  unbanUser: async (telegramId: string) => {
    const res = await axios.post(`${API_BASE}/admin/users/unban`, { telegramId }, getAdminHeaders());
    return res.data;
  },

  deleteUser: async (telegramId: string) => {
    const res = await axios.delete(`${API_BASE}/admin/users/${telegramId}`, getAdminHeaders());
    return res.data;
  },

  createUser: async (data: {
    telegramId: string;
    username?: string;
    fullName?: string;
    usdBalance?: number;
    power?: number;
    tokens?: number;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/users/create`, data, getAdminHeaders());
    return res.data;
  },

  getDeposits: async (params?: { network?: string; search?: string }) => {
    const res = await axios.get(`${API_BASE}/admin/deposits`, {
      ...getAdminHeaders(),
      params,
    });
    return res.data;
  },

  manualDeposit: async (data: {
    telegramId: string;
    network: string;
    amountUsd: number;
    txHash?: string;
    note?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/deposits/manual`, data, getAdminHeaders());
    return res.data;
  },

  deleteDeposit: async (id: string, rollbackUser: boolean = true) => {
    const res = await axios.delete(`${API_BASE}/admin/deposits/${encodeURIComponent(id)}?rollbackUser=${rollbackUser}`, getAdminHeaders());
    return res.data;
  },

  clearAllDeposits: async () => {
    const res = await axios.post(`${API_BASE}/admin/deposits/clear-all`, {}, getAdminHeaders());
    return res.data;
  },

  getAutoDepositStatus: async () => {
    const res = await axios.get(`${API_BASE}/admin/auto-deposit/status`, getAdminHeaders());
    return res.data;
  },

  scanDepositsNow: async () => {
    const res = await axios.post(`${API_BASE}/admin/auto-deposit/scan-now`, {}, getAdminHeaders());
    return res.data;
  },

  reconcileDeposits: async () => {
    const res = await axios.post(`${API_BASE}/admin/deposits/reconcile`, {}, getAdminHeaders());
    return res.data;
  },

  getPayouts: async (params?: { status?: string; search?: string }) => {
    const res = await axios.get(`${API_BASE}/admin/payouts`, {
      ...getAdminHeaders(),
      params,
    });
    return res.data;
  },

  actionPayout: async (data: {
    payoutId: string;
    action: 'APPROVE' | 'REJECT';
    txHash?: string;
    rejectReason?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/payouts/action`, data, getAdminHeaders());
    return res.data;
  },

  bulkActionPayouts: async (data: {
    action: 'APPROVE' | 'REJECT';
    rejectReason?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/payouts/bulk-action`, data, getAdminHeaders());
    return res.data;
  },

  getSettings: async () => {
    const res = await axios.get(`${API_BASE}/admin/settings`, getAdminHeaders());
    return res.data;
  },

  updateSettings: async (settings: any) => {
    const res = await axios.post(`${API_BASE}/admin/settings`, settings, getAdminHeaders());
    return res.data;
  },

  updateStorySettings: async (settings: { enabled?: boolean; rewardUsd?: number; durationHours?: number }) => {
    const res = await axios.post(`${API_BASE}/admin/story-settings`, settings, getAdminHeaders());
    return res.data;
  },

  getTasks: async () => {
    const res = await axios.get(`${API_BASE}/admin/tasks`, getAdminHeaders());
    return res.data;
  },

  saveTask: async (task: any) => {
    const res = await axios.post(`${API_BASE}/admin/tasks`, task, getAdminHeaders());
    return res.data;
  },

  deleteTask: async (taskId: string) => {
    const res = await axios.delete(`${API_BASE}/admin/tasks/${taskId}`, getAdminHeaders());
    return res.data;
  },

  resetTaskClicks: async (taskId: string) => {
    const res = await axios.post(`${API_BASE}/admin/tasks/${taskId}/reset-clicks`, {}, getAdminHeaders());
    return res.data;
  },

  toggleTaskActive: async (taskId: string) => {
    const res = await axios.post(`${API_BASE}/admin/tasks/${taskId}/toggle-active`, {}, getAdminHeaders());
    return res.data;
  },

  getAnnouncement: async () => {
    const res = await axios.get(`${API_BASE}/admin/announcement`, getAdminHeaders());
    return res.data;
  },

  saveAnnouncement: async (data: { active: boolean; message: string; type?: string; link?: string }) => {
    const res = await axios.post(`${API_BASE}/admin/announcement`, data, getAdminHeaders());
    return res.data;
  },

  getMaintenance: async () => {
    const res = await axios.get(`${API_BASE}/admin/maintenance`, getAdminHeaders());
    return res.data;
  },

  saveMaintenance: async (data: { active: boolean; message: string }) => {
    const res = await axios.post(`${API_BASE}/admin/maintenance`, data, getAdminHeaders());
    return res.data;
  },

  broadcast: async (data: {
    templateId?: string;
    title?: string;
    message: string;
    photoUrl?: string;
    buttons?: Array<{ text: string; url: string; isWebApp?: boolean }>;
    targetAudience?: string;
    sendToTelegram?: boolean;
    setAsBanner?: boolean;
    messageEffectId?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/broadcast`, data, getAdminHeaders());
    return res.data;
  },

  sendTestBroadcast: async (data: {
    templateId?: string;
    message: string;
    photoUrl?: string;
    buttons?: Array<{ text: string; url: string; isWebApp?: boolean }>;
    testChatId: string;
    messageEffectId?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/broadcast/test`, data, getAdminHeaders());
    return res.data;
  },

  abortBroadcast: async () => {
    const res = await axios.post(`${API_BASE}/admin/broadcast/abort`, {}, getAdminHeaders());
    return res.data;
  },

  getScheduledBroadcasts: async () => {
    const res = await axios.get(`${API_BASE}/admin/broadcast/scheduled`, getAdminHeaders());
    return res.data;
  },

  scheduleBroadcast: async (data: {
    templateId?: string;
    title?: string;
    message: string;
    photoUrl?: string;
    buttons?: Array<{ text: string; url: string; isWebApp?: boolean }>;
    targetAudience?: string;
    scheduledFor: number;
    recurrence?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/broadcast/schedule`, data, getAdminHeaders());
    return res.data;
  },

  cancelScheduledBroadcast: async (id: string) => {
    const res = await axios.post(`${API_BASE}/admin/broadcast/scheduled/${id}/cancel`, {}, getAdminHeaders());
    return res.data;
  },

  deleteScheduledBroadcast: async (id: string) => {
    const res = await axios.delete(`${API_BASE}/admin/broadcast/scheduled/${id}`, getAdminHeaders());
    return res.data;
  },

  triggerScheduledBroadcast: async (id: string) => {
    const res = await axios.post(`${API_BASE}/admin/broadcast/scheduled/${id}/trigger`, {}, getAdminHeaders());
    return res.data;
  },

  getBroadcastHistory: async () => {
    const res = await axios.get(`${API_BASE}/admin/broadcast/history`, getAdminHeaders());
    return res.data;
  },

  airdropGlobal: async (data: {
    type: 'POWER' | 'USD';
    amount: number;
    targetAudience?: string;
    sendAnnouncement?: boolean;
    announcementNote?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/airdrop-global`, data, getAdminHeaders());
    return res.data;
  },

  harvestAll: async () => {
    const res = await axios.post(`${API_BASE}/admin/harvest-all`, {}, getAdminHeaders());
    return res.data;
  },

  getUserDeep: async (telegramId: string) => {
    const res = await axios.get(`${API_BASE}/admin/users/${telegramId}/deep`, getAdminHeaders());
    return res.data;
  },

  saveUserNotes: async (telegramId: string, data: { notes?: string; verificationTag?: string }) => {
    const res = await axios.post(`${API_BASE}/admin/users/${telegramId}/notes`, data, getAdminHeaders());
    return res.data;
  },

  getAuditLogs: async () => {
    const res = await axios.get(`${API_BASE}/admin/audit-logs`, getAdminHeaders());
    return res.data;
  },

  getAutoMirror: async () => {
    const res = await axios.get(`${API_BASE}/admin/auto-mirror`, getAdminHeaders());
    return res.data;
  },

  saveAutoMirror: async (config: any) => {
    const res = await axios.post(`${API_BASE}/admin/auto-mirror`, config, getAdminHeaders());
    return res.data;
  },

  syncAutoMirror: async () => {
    const res = await axios.post(`${API_BASE}/admin/auto-mirror/sync`, {}, getAdminHeaders());
    return res.data;
  },

  testAutoMirrorPost: async (targetChannel?: string) => {
    const res = await axios.post(`${API_BASE}/admin/auto-mirror/test-post`, { targetChannel }, getAdminHeaders());
    return res.data;
  },

  exportDatabaseUrl: () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('tesla_admin_token') || '' : '';
    return `${API_BASE}/admin/db/export?adminKey=${token}`;
  },

  // Campaign Tracking Links
  getCampaigns: async () => {
    const res = await axios.get(`${API_BASE}/admin/campaigns`, getAdminHeaders());
    return res.data;
  },

  createCampaign: async (data: { name: string; slug?: string; note?: string }) => {
    const res = await axios.post(`${API_BASE}/admin/campaigns`, data, getAdminHeaders());
    return res.data;
  },

  deleteCampaign: async (id: string) => {
    const res = await axios.delete(`${API_BASE}/admin/campaigns/${encodeURIComponent(id)}`, getAdminHeaders());
    return res.data;
  },

  // Referral Rush Campaign Admin API
  getReferralCampaignOverview: async () => {
    const res = await axios.get(`${API_BASE}/admin/referral-campaign/overview`, getAdminHeaders());
    return res.data;
  },

  getReferralCampaignPayouts: async (params?: { status?: string; search?: string; page?: number; limit?: number }) => {
    const res = await axios.get(`${API_BASE}/admin/referral-campaign/payouts`, { ...getAdminHeaders(), params });
    return res.data;
  },

  actionReferralCampaignPayout: async (data: {
    payoutId: string;
    action: 'APPROVE' | 'REJECT' | 'MARK_PAID';
    adminNote?: string;
    txHash?: string;
  }) => {
    const res = await axios.post(`${API_BASE}/admin/referral-campaign/payouts/action`, data, getAdminHeaders());
    return res.data;
  },

  getReferralCampaignReferrals: async (params?: { status?: string; search?: string; page?: number; limit?: number }) => {
    const res = await axios.get(`${API_BASE}/admin/referral-campaign/referrals`, { ...getAdminHeaders(), params });
    return res.data;
  },

  overrideReferralCampaignReferral: async (data: { referralId: string; status: 'VALID' | 'REJECTED'; reason?: string }) => {
    const res = await axios.post(`${API_BASE}/admin/referral-campaign/referrals/override`, data, getAdminHeaders());
    return res.data;
  },

  updateReferralCampaignConfig: async (data: any) => {
    const res = await axios.post(`${API_BASE}/admin/referral-campaign/config`, data, getAdminHeaders());
    return res.data;
  },

  manageReferralCampaignMilestone: async (data: { action: 'ADD' | 'UPDATE' | 'DELETE'; milestone: any }) => {
    const res = await axios.post(`${API_BASE}/admin/referral-campaign/milestones`, data, getAdminHeaders());
    return res.data;
  },

  getReferralCampaignFraud: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await axios.get(`${API_BASE}/admin/referral-campaign/fraud`, { ...getAdminHeaders(), params });
    return res.data;
  },

  resolveReferralCampaignFraud: async (data: { reviewId: string; status: 'CLEARED' | 'CONFIRMED_FRAUD' }) => {
    const res = await axios.post(`${API_BASE}/admin/referral-campaign/fraud/resolve`, data, getAdminHeaders());
    return res.data;
  },

  exportReferralCampaignCsvUrl: () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('tesla_admin_token') || '' : '';
    return `${API_BASE}/admin/referral-campaign/export?adminKey=${token}`;
  },

  auditReferralCampaignUser: async (referrerId: string) => {
    const res = await axios.get(`${API_BASE}/admin/referral-campaign/audit/${referrerId}`, getAdminHeaders());
    return res.data;
  },

  backupDatabaseNow: async () => {
    const res = await axios.post(`${API_BASE}/admin/db/backup`, {}, getAdminHeaders());
    return res.data;
  },
};


