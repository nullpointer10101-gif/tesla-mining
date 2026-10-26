// AI Lab Exact Ratios & Mathematics
export const AILAB_MATH = {
  // Hashrate / Power Ratio:
  // $3 USD = 30,000 Power => 1 USD = 10,000 Power
  POWER_PER_USD: 10000,

  // Token to USD Swap Ratio:
  // 10,000 Tokens = 1.00 USD (1 Token = $0.0001 USD)
  TOKENS_PER_USD: 10000,
  USD_PER_TOKEN: 0.0001,

  // Daily Profit Yield:
  // 30,000 Power generates 428 Tokens/day
  // 428 Tokens = $0.0428 USD daily yield on $3.00 deposit = 1.43% profit/day
  DAILY_PROFIT_PERCENT: 1.43,
  DAILY_TOKENS_PER_POWER: 428 / 30000, // ~0.0142667 tokens/day per power unit
  TOKENS_PER_SECOND_PER_POWER: (428 / 30000) / 86400,

  // Reinvest Perk:
  // 5% bonus extra power, 0% commission
  REINVEST_BONUS_PERCENT: 5,

  // Mining Session Cycle (6 Hours countdown)
  SESSION_HOURS: 6,
  SESSION_DURATION_MS: 6 * 3600 * 1000,

  // Minimums:
  MIN_DEPOSIT_USD: 0.10,     // Min deposit: $0.10 USD (allows 0.1+ TON micro-deposits)
  MIN_PAYOUT_USD: 0.10,     // Min payout: $0.10 USD
  MIN_REINVEST_USD: 1.0,    // Min reinvest: 1 USDT ($1.00 USD)
  MIN_SWAP_TOKENS: 0.0001,  // Allows exchanging any earned tokens instantly
  MIN_SWAP_USD: 0.00001,

  // Multi-tier Referral Commission (15%, 7%, 2% matching @AiLab_robot)
  REFERRAL_TIERS: [
    { level: 1, percent: 15 }, // 15% on deposits/spending
    { level: 2, percent: 7 },  // 7% on deposits/spending
    { level: 3, percent: 2 },  // 2% on deposits/spending
  ],
  REFERRAL_JOIN_POWER: 250,          // +250 Power per registered friend
  REFERRAL_FIRST_DEPOSIT_POWER: 3000, // +3,000 Power on first deposit (deposit only, not reinvest)

  // Master Deposit Wallets (Provide your real Tonkeeper, BSC, Tron, Solana, and Base wallet addresses)
  MASTER_WALLETS: {
    TON: process.env.MASTER_WALLET_TON || 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',     // Trust Wallet (GRAM / TON)
    BSC: process.env.MASTER_WALLET_BSC || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',           // BEP20 (USDT & BNB)
    TRON: process.env.MASTER_WALLET_TRON || 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',                 // TRC20 (USDT & TRX)
    SOLANA: process.env.MASTER_WALLET_SOLANA || '6eHJw7BNCETq3TKJx4TPUGpGhBPVGRVxqDhsod9nnp1Z',   // Solana (SOL & USDT)
    BASE: process.env.MASTER_WALLET_BASE || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',         // Base Network (ETH & USDC)
  },

  // Deposit Networks & Official Addresses (Strict Order: GRAM -> USDT BEP20 -> USDT TRC20 -> BNB -> TRX -> SOL -> BASE)
  DEPOSIT_NETWORKS: [
    {
      id: 'GRAM',
      name: 'GRAM',
      network: 'TON Network',
      symbol: 'GRAM',
      icon: 'ton',
      address: process.env.MASTER_WALLET_TON || 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',
      minDeposit: 0.2,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: true,
    },
    {
      id: 'USDT_BEP20',
      name: 'USDT (BEP20)',
      network: 'BNB Smart Chain',
      symbol: 'USDT',
      icon: 'usdt',
      address: process.env.MASTER_WALLET_BSC || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
      minDeposit: 1.0,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: false,
    },
    {
      id: 'USDT_TRC20',
      name: 'USDT (TRC20)',
      network: 'Tron Network',
      symbol: 'USDT',
      icon: 'usdt',
      address: process.env.MASTER_WALLET_TRON || 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
      minDeposit: 1.0,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: false,
    },
    {
      id: 'BNB',
      name: 'BNB',
      network: 'BNB Smart Chain',
      symbol: 'BNB',
      icon: 'bnb',
      address: process.env.MASTER_WALLET_BSC || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
      minDeposit: 0.002,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: false,
    },
    {
      id: 'TRX',
      name: 'TRX',
      network: 'Tron Network',
      symbol: 'TRX',
      icon: 'trx',
      address: process.env.MASTER_WALLET_TRON || 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
      minDeposit: 5.0,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: false,
    },
    {
      id: 'SOL',
      name: 'SOL (Solana)',
      network: 'Solana Network',
      symbol: 'SOL',
      icon: 'sol',
      address: process.env.MASTER_WALLET_SOLANA || '6eHJw7BNCETq3TKJx4TPUGpGhBPVGRVxqDhsod9nnp1Z',
      minDeposit: 0.005,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: false,
    },
    {
      id: 'BASE',
      name: 'USDC / ETH (Base)',
      network: 'Base Network',
      symbol: 'BASE',
      icon: 'base',
      address: process.env.MASTER_WALLET_BASE || '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
      minDeposit: 1.0,
      minDepositUsd: 1.0,
      fee: 0,
      memoRequired: false,
    },
  ],
};
