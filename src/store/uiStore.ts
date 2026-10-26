import { create } from 'zustand';

export type TabType = 'upgrade' | 'earn' | 'ai' | 'tasks' | 'payout';

interface UiState {
  currentTab: TabType;
  isSellModalOpen: boolean;
  isCrateModalOpen: boolean;
  setTab: (tab: TabType) => void;
  setSellModalOpen: (open: boolean) => void;
  setCrateModalOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => {
  let defaultTab: TabType = 'ai';
  if (typeof window !== 'undefined') {
    const p = new URLSearchParams(window.location.search).get('tab') as TabType;
    if (p && ['upgrade', 'earn', 'ai', 'tasks', 'payout'].includes(p)) {
      defaultTab = p;
    }
  }
  return {
    currentTab: defaultTab,
    isSellModalOpen: false,
    isCrateModalOpen: false,
    setTab: (tab) => set({ currentTab: tab }),
    setSellModalOpen: (open) => set({ isSellModalOpen: open }),
    setCrateModalOpen: (open) => set({ isCrateModalOpen: open }),
  };
});
