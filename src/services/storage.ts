import { UserState } from '../types/game';
import { TelegramService } from './telegram';
import { INITIAL_USER_STATE, MINING_CYCLE_SECONDS } from '../constants/gameData';

const STORAGE_KEY = 'neuron_cloud_state_v3';

export const getInitialState = (): UserState => {
  const tgUser = TelegramService.getUser();
  const now = Date.now();

  return {
    ...INITIAL_USER_STATE,
    id: String(tgUser.id),
    telegramId: tgUser.id,
    username: tgUser.username || 'AgentMiner',
    firstName: tgUser.first_name || 'Miner',
    referralCode: `ref_${tgUser.id}`,
    miningStartedAt: now - 3600 * 1000,
    lastCalculatedAt: now,
  };
};

export const StorageService = {
  loadState: (): UserState => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return getInitialState();
      }
      const parsed = JSON.parse(raw);
      // Validate structure
      if (!parsed.tokenBalance && parsed.tokenBalance !== 0) {
        return getInitialState();
      }
      return {
        ...getInitialState(),
        ...parsed,
      };
    } catch (e) {
      console.error('Failed to load local state:', e);
      return getInitialState();
    }
  },

  saveState: (state: UserState): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save state:', e);
    }
  },

  resetState: (): UserState => {
    localStorage.removeItem(STORAGE_KEY);
    return getInitialState();
  },
};
