import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { UserState, AgentNode, Transaction } from '../types/game';
import { StorageService } from '../services/storage';
import { TelegramService } from '../services/telegram';
import {
  AGENT_NODES,
  SWAP_RATE,
  BASE_YIELD_PER_GH_PER_SEC,
  MINING_CYCLE_SECONDS,
  MIN_WITHDRAW_USDT,
  STREAK_REWARDS,
} from '../constants/gameData';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

interface GameContextType {
  state: UserState;
  totalHashrateGh: number;
  tokensPerSecond: number;
  tokensPerHour: number;
  usdtPerHour: number;
  dailyEstimatedTokens: number;
  dailyEstimatedUsdt: number;
  miningCycleRemainingSeconds: number;
  isCycleFinished: boolean;
  isOverclockActive: boolean;

  // Actions
  startMining: () => boolean;
  claimTokens: () => boolean;
  buyNode: (nodeId: string, payWith: 'TOKENS' | 'USDT') => boolean;
  activateOverclock: () => boolean;
  activateAutoReboot: () => boolean;
  swapTokensToUsdt: (tokenAmount: number) => boolean;
  depositUsdt: (amount: number) => void;
  requestWithdrawal: (amountUsdt: number, address: string) => boolean;
  claimDailyStreak: () => boolean;
  completeTask: (taskId: string) => boolean;
  claimReferralEarnings: () => boolean;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserState>(() => StorageService.loadState());
  const stateRef = useRef(state);
  stateRef.current = state;

  // Initialize Telegram WebApp on Mount
  useEffect(() => {
    TelegramService.init();
  }, []);

  // Compute Active Hashrate
  const isOverclockActive = state.overclockExpiresAt > Date.now();
  let computedHashrate = state.baseHashrateGh;
  AGENT_NODES.forEach((node) => {
    const qty = state.ownedNodes[node.id] || 0;
    computedHashrate += qty * node.hashrateGh;
  });
  if (isOverclockActive) {
    computedHashrate *= 2;
  }

  // Calculate yield rates
  const tokensPerSecond = computedHashrate * BASE_YIELD_PER_GH_PER_SEC;
  const tokensPerHour = tokensPerSecond * 3600;
  const usdtPerHour = tokensPerHour / SWAP_RATE;
  const dailyEstimatedTokens = tokensPerHour * 24;
  const dailyEstimatedUsdt = dailyEstimatedTokens / SWAP_RATE;

  // Calculate mining cycle status
  const now = Date.now();
  const elapsedSeconds = state.isMiningActive ? Math.max(0, (now - state.miningStartedAt) / 1000) : 0;
  const miningCycleRemainingSeconds = state.isMiningActive
    ? Math.max(0, state.miningCycleSeconds - elapsedSeconds)
    : 0;
  const isCycleFinished = state.isMiningActive && miningCycleRemainingSeconds <= 0;

  // Real-time ticking accumulator
  useEffect(() => {
    const interval = setInterval(() => {
      setState((prev) => {
        const currentNow = Date.now();
        const deltaSec = (currentNow - prev.lastCalculatedAt) / 1000;

        if (deltaSec <= 0) return prev;

        const currentElapsed = (currentNow - prev.miningStartedAt) / 1000;
        const isStillRunning = prev.isMiningActive && currentElapsed < prev.miningCycleSeconds;

        // Auto reboot check
        if (prev.isMiningActive && currentElapsed >= prev.miningCycleSeconds && prev.autoRebootActive) {
          // Restart cycle automatically
          return {
            ...prev,
            miningStartedAt: currentNow,
            lastCalculatedAt: currentNow,
            unclaimedTokens: prev.unclaimedTokens + deltaSec * tokensPerSecond,
            lifetimeFarmedTokens: prev.lifetimeFarmedTokens + deltaSec * tokensPerSecond,
          };
        }

        if (!isStillRunning) {
          return {
            ...prev,
            lastCalculatedAt: currentNow,
            isMiningActive: false,
          };
        }

        const gained = deltaSec * tokensPerSecond;
        return {
          ...prev,
          unclaimedTokens: prev.unclaimedTokens + gained,
          lifetimeFarmedTokens: prev.lifetimeFarmedTokens + gained,
          lastCalculatedAt: currentNow,
        };
      });
    }, 250);

    return () => clearInterval(interval);
  }, [tokensPerSecond]);

  // Persist State to local storage
  useEffect(() => {
    StorageService.saveState(state);
  }, [state]);

  // ACTION: Start Mining Cycle
  const startMining = useCallback((): boolean => {
    TelegramService.hapticImpact('heavy');
    const currentTime = Date.now();
    setState((prev) => ({
      ...prev,
      isMiningActive: true,
      miningStartedAt: currentTime,
      lastCalculatedAt: currentTime,
    }));
    toast.success('AI Compute Agent Activated! Mining cycle started.');
    return true;
  }, []);

  // ACTION: Claim Farmed Tokens
  const claimTokens = useCallback((): boolean => {
    const currentState = stateRef.current;
    const amount = currentState.unclaimedTokens;
    if (amount <= 0.1) {
      toast.error('No tokens accumulated yet!');
      return false;
    }

    TelegramService.hapticImpact('medium');
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.6 },
    });

    const newTx: Transaction = {
      id: 'tx_' + Date.now(),
      type: 'CLAIM',
      amount: Math.floor(amount),
      currency: 'NEURON',
      status: 'COMPLETED',
      timestamp: Date.now(),
      note: 'Harvested Cloud Mining Pool',
    };

    setState((prev) => ({
      ...prev,
      tokenBalance: prev.tokenBalance + Math.floor(amount),
      unclaimedTokens: 0,
      transactions: [newTx, ...prev.transactions],
    }));

    toast.success(`Claimed +${Math.floor(amount).toLocaleString()} $NEURON!`);
    return true;
  }, []);

  // ACTION: Buy Hashrate Node
  const buyNode = useCallback((nodeId: string, payWith: 'TOKENS' | 'USDT'): boolean => {
    const node = AGENT_NODES.find((n) => n.id === nodeId);
    if (!node) return false;

    const currentState = stateRef.current;

    if (payWith === 'TOKENS') {
      if (currentState.tokenBalance < node.costTokens) {
        toast.error(`Need ${node.costTokens.toLocaleString()} $NEURON to deploy!`);
        return false;
      }
      TelegramService.hapticNotification('success');
      setState((prev) => ({
        ...prev,
        tokenBalance: prev.tokenBalance - node.costTokens,
        ownedNodes: {
          ...prev.ownedNodes,
          [nodeId]: (prev.ownedNodes[nodeId] || 0) + 1,
        },
        transactions: [
          {
            id: 'tx_' + Date.now(),
            type: 'PURCHASE',
            amount: node.costTokens,
            currency: 'NEURON',
            status: 'COMPLETED',
            timestamp: Date.now(),
            note: `Deployed ${node.name} (+${node.hashrateGh} GH/s)`,
          },
          ...prev.transactions,
        ],
      }));
    } else {
      if (currentState.usdtBalance < node.costUsdt) {
        toast.error(`Need ${node.costUsdt.toFixed(2)} USDT to deploy!`);
        return false;
      }
      TelegramService.hapticNotification('success');
      setState((prev) => ({
        ...prev,
        usdtBalance: prev.usdtBalance - node.costUsdt,
        ownedNodes: {
          ...prev.ownedNodes,
          [nodeId]: (prev.ownedNodes[nodeId] || 0) + 1,
        },
        transactions: [
          {
            id: 'tx_' + Date.now(),
            type: 'PURCHASE',
            amount: node.costUsdt,
            currency: 'USDT',
            status: 'COMPLETED',
            timestamp: Date.now(),
            note: `Deployed ${node.name} (+${node.hashrateGh} GH/s)`,
          },
          ...prev.transactions,
        ],
      }));
    }

    toast.success(`Deployed ${node.name}! +${node.hashrateGh} GH/s added.`);
    return true;
  }, []);

  // ACTION: Overclock Surge (2x Speed for 6 Hours)
  const activateOverclock = useCallback((): boolean => {
    const cost = 2.0; // 2 USDT
    const currentState = stateRef.current;
    if (currentState.usdtBalance < cost) {
      toast.error(`Overclock requires ${cost} USDT`);
      return false;
    }
    TelegramService.hapticNotification('success');
    setState((prev) => ({
      ...prev,
      usdtBalance: prev.usdtBalance - cost,
      overclockExpiresAt: Date.now() + 6 * 3600 * 1000,
      transactions: [
        {
          id: 'tx_' + Date.now(),
          type: 'PURCHASE',
          amount: cost,
          currency: 'USDT',
          status: 'COMPLETED',
          timestamp: Date.now(),
          note: 'Activated 2x Overclock Surge (6 Hours)',
        },
        ...prev.transactions,
      ],
    }));
    toast.success('2x Overclock Surge Activated for 6 Hours!');
    return true;
  }, []);

  // ACTION: Auto Reboot Pass
  const activateAutoReboot = useCallback((): boolean => {
    const cost = 3.5; // 3.5 USDT for 7 days
    const currentState = stateRef.current;
    if (currentState.usdtBalance < cost) {
      toast.error(`Auto-Reboot Pass requires ${cost} USDT`);
      return false;
    }
    TelegramService.hapticNotification('success');
    setState((prev) => ({
      ...prev,
      usdtBalance: prev.usdtBalance - cost,
      autoRebootActive: true,
      autoRebootExpiresAt: Date.now() + 7 * 86400 * 1000,
      transactions: [
        {
          id: 'tx_' + Date.now(),
          type: 'PURCHASE',
          amount: cost,
          currency: 'USDT',
          status: 'COMPLETED',
          timestamp: Date.now(),
          note: 'Purchased 7-Day Auto-Reboot Pass',
        },
        ...prev.transactions,
      ],
    }));
    toast.success('7-Day Auto-Reboot Agent Enabled!');
    return true;
  }, []);

  // ACTION: Swap $NEURON to USDT (Sell Tokens)
  const swapTokensToUsdt = useCallback((tokenAmount: number): boolean => {
    const currentState = stateRef.current;
    if (tokenAmount <= 0) {
      toast.error('Enter a valid amount');
      return false;
    }
    if (currentState.tokenBalance < tokenAmount) {
      toast.error(`Insufficient $NEURON balance!`);
      return false;
    }

    const usdtReceived = Number((tokenAmount / SWAP_RATE).toFixed(4));
    TelegramService.hapticNotification('success');

    const newTx: Transaction = {
      id: 'tx_' + Date.now(),
      type: 'SWAP',
      amount: usdtReceived,
      currency: 'USDT',
      status: 'COMPLETED',
      timestamp: Date.now(),
      note: `Sold ${tokenAmount.toLocaleString()} $NEURON for ${usdtReceived} USDT`,
    };

    setState((prev) => ({
      ...prev,
      tokenBalance: prev.tokenBalance - tokenAmount,
      usdtBalance: Number((prev.usdtBalance + usdtReceived).toFixed(4)),
      transactions: [newTx, ...prev.transactions],
    }));

    toast.success(`Successfully sold tokens! Received +${usdtReceived} USDT.`);
    return true;
  }, []);

  // ACTION: Deposit USDT
  const depositUsdt = useCallback((amount: number): void => {
    TelegramService.hapticNotification('success');
    const newTx: Transaction = {
      id: 'tx_' + Date.now(),
      type: 'DEPOSIT',
      amount,
      currency: 'USDT',
      status: 'COMPLETED',
      timestamp: Date.now(),
      note: 'Cryptocurrency Deposit Confirmed',
    };
    setState((prev) => ({
      ...prev,
      usdtBalance: Number((prev.usdtBalance + amount).toFixed(4)),
      transactions: [newTx, ...prev.transactions],
    }));
    toast.success(`Deposit confirmed! +${amount} USDT credited.`);
  }, []);

  // ACTION: Request Crypto Cashout / Withdrawal
  const requestWithdrawal = useCallback((amountUsdt: number, address: string): boolean => {
    const currentState = stateRef.current;
    if (!address || address.trim().length < 15) {
      toast.error('Please enter a valid wallet address!');
      return false;
    }
    if (amountUsdt < MIN_WITHDRAW_USDT) {
      toast.error(`Minimum withdrawal is ${MIN_WITHDRAW_USDT} USDT`);
      return false;
    }
    if (currentState.usdtBalance < amountUsdt) {
      toast.error('Insufficient USDT balance!');
      return false;
    }

    TelegramService.hapticNotification('success');
    const newTx: Transaction = {
      id: 'tx_wd_' + Date.now(),
      type: 'WITHDRAW',
      amount: amountUsdt,
      currency: 'USDT',
      status: 'PROCESSING',
      timestamp: Date.now(),
      address,
      note: 'Withdrawal to external wallet',
    };

    setState((prev) => ({
      ...prev,
      usdtBalance: Number((prev.usdtBalance - amountUsdt).toFixed(4)),
      walletAddress: address,
      transactions: [newTx, ...prev.transactions],
    }));

    toast.success(`Withdrawal request submitted! Status: PROCESSING.`);
    return true;
  }, []);

  // ACTION: Claim Daily Streak
  const claimDailyStreak = useCallback((): boolean => {
    const currentState = stateRef.current;
    const todayStr = new Date().toISOString().split('T')[0];
    if (currentState.lastCheckinDate === todayStr) {
      toast.error('Already checked in today! Come back tomorrow.');
      return false;
    }

    const nextDay = (currentState.streakDays % 7) + 1;
    const reward = STREAK_REWARDS[nextDay - 1];

    TelegramService.hapticNotification('success');
    confetti({ particleCount: 30, spread: 50 });

    setState((prev) => {
      let updatedTokens = prev.tokenBalance;
      let updatedUsdt = prev.usdtBalance;
      let updatedBaseHashrate = prev.baseHashrateGh;

      if (reward.type === 'TOKENS') {
        updatedTokens += reward.amount;
      } else if (reward.type === 'USDT') {
        updatedUsdt += reward.amount;
      } else if (reward.type === 'HASH_RATE') {
        updatedBaseHashrate += reward.amount;
      }

      return {
        ...prev,
        tokenBalance: updatedTokens,
        usdtBalance: updatedUsdt,
        baseHashrateGh: updatedBaseHashrate,
        streakDays: nextDay,
        lastCheckinDate: todayStr,
      };
    });

    toast.success(`Check-in Day ${nextDay} claimed: ${reward.label}!`);
    return true;
  }, []);

  // ACTION: Complete Task
  const completeTask = useCallback((taskId: string): boolean => {
    const currentState = stateRef.current;
    const task = currentState.tasks.find((t) => t.id === taskId);
    if (!task) return false;
    if (task.isClaimed) {
      toast.error('Task already claimed!');
      return false;
    }

    TelegramService.hapticNotification('success');
    confetti({ particleCount: 25, spread: 45 });

    setState((prev) => {
      let newTokens = prev.tokenBalance;
      let newBaseHashrate = prev.baseHashrateGh;

      if (task.rewardType === 'TOKENS') {
        newTokens += task.rewardAmount;
      } else if (task.rewardType === 'HASH_RATE') {
        newBaseHashrate += task.rewardAmount;
      }

      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isCompleted: true, isClaimed: true } : t
      );

      return {
        ...prev,
        tokenBalance: newTokens,
        baseHashrateGh: newBaseHashrate,
        tasks: updatedTasks,
      };
    });

    toast.success(`Task rewarded! +${task.rewardAmount} ${task.rewardType === 'TOKENS' ? '$NEURON' : 'GH/s'}!`);
    return true;
  }, []);

  // ACTION: Claim Referral Commission
  const claimReferralEarnings = useCallback((): boolean => {
    const currentState = stateRef.current;
    const tokens = currentState.unclaimedReferralTokens;
    const usdt = currentState.unclaimedReferralUsdt;

    if (tokens <= 0 && usdt <= 0) {
      toast.error('No referral earnings to claim right now!');
      return false;
    }

    TelegramService.hapticNotification('success');
    confetti({ particleCount: 35, spread: 60 });

    setState((prev) => ({
      ...prev,
      tokenBalance: prev.tokenBalance + tokens,
      usdtBalance: Number((prev.usdtBalance + usdt).toFixed(4)),
      totalReferralUsdt: Number((prev.totalReferralUsdt + usdt).toFixed(4)),
      unclaimedReferralTokens: 0,
      unclaimedReferralUsdt: 0,
    }));

    toast.success(`Referral earnings claimed: +${tokens} $NEURON & +${usdt} USDT!`);
    return true;
  }, []);

  return (
    <GameContext.Provider
      value={{
        state,
        totalHashrateGh: computedHashrate,
        tokensPerSecond,
        tokensPerHour,
        usdtPerHour,
        dailyEstimatedTokens,
        dailyEstimatedUsdt,
        miningCycleRemainingSeconds,
        isCycleFinished,
        isOverclockActive,

        startMining,
        claimTokens,
        buyNode,
        activateOverclock,
        activateAutoReboot,
        swapTokensToUsdt,
        depositUsdt,
        requestWithdrawal,
        claimDailyStreak,
        completeTask,
        claimReferralEarnings,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = (): GameContextType => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
