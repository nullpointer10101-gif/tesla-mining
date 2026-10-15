import { create } from 'zustand';

export type TabType = 'upgrade' | 'earn' | 'ai' | 'tasks' | 'payout';

interface UiState {
  currentTab: TabType;
  isSellModalOpen: boolean;
  setTab: (tab: TabType) => void;
  setSellModalOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  currentTab: 'ai',
  isSellModalOpen: false,
  setTab: (tab) => set({ currentTab: tab }),
  setSellModalOpen: (open) => set({ isSellModalOpen: open }),
}));
