import axios from 'axios';
import { getActiveTelegramId } from './telegram';

const API_BASE = import.meta.env.VITE_API_URL || 'https://tesla-mining.onrender.com/api';

export const api = {
  // Get User Profile with live mined tokens
  getUser: async (telegramId: string = getActiveTelegramId()) => {
    try {
      const res = await axios.get(`${API_BASE}/user/${telegramId}`);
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

  // Verify / Auto-credit blockchain deposit
  verifyDeposit: async (telegramId: string = getActiveTelegramId(), networkId: string, amountUsd: number, txHash?: string) => {
    const res = await axios.post(`${API_BASE}/deposit/verify`, { telegramId, networkId, amountUsd, txHash });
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

  // Get tasks
  getTasks: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/tasks/${telegramId}`);
    return res.data;
  },

  // Get referrals
  getReferrals: async (telegramId: string = getActiveTelegramId()) => {
    const res = await axios.get(`${API_BASE}/referrals/${telegramId}`);
    return res.data;
  },
};
