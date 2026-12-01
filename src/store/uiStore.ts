import { create } from 'zustand';

export type TabType = 'upgrade' | 'earn' | 'ai' | 'tasks' | 'payout';

interface UiState {
  currentTab: TabType;
  isSellModalOpen: boolean;
  isCrateModalOpen: boolean;
  isReferralRushOpen: boolean;
  setTab: (tab: TabType) => void;
  setSellModalOpen: (open: boolean) => void;
  setCrateModalOpen: (open: boolean) => void;
  setReferralRushOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => {
  let defaultTab: TabType = 'ai';
  let openRush = false;
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const p = params.get('tab') as TabType;
    if (p && ['upgrade', 'earn', 'ai', 'tasks', 'payout'].includes(p)) {
      defaultTab = p;
    }
    if (params.get('campaign') === 'referral-rush' || params.get('rush') === '1') {
      openRush = true;
    }
  }
  return {
    currentTab: defaultTab,
    isSellModalOpen: false,
    isCrateModalOpen: false,
    isReferralRushOpen: openRush,
    setTab: (tab) => set({ currentTab: tab }),
    setSellModalOpen: (open) => set({ isSellModalOpen: open }),
    setCrateModalOpen: (open) => set({ isCrateModalOpen: open }),
    setReferralRushOpen: (open) => set({ isReferralRushOpen: open }),
  };
});
