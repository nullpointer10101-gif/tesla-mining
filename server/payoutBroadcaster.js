// Live Multi-Chain On-Chain Payout Broadcaster (BSC BEP-20, TON Jetton, TRON TRC-20)
// Fetches real, verifiable $10.00 - $500.00 USDT transfers directly from public RPCs/APIs.

const BSC_USDT_CONTRACT = '0x55d398326f99059ff775485246999027b3197955';
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const BSC_RPCS = [
  'https://bsc-rpc.publicnode.com',
  'https://bsc-dataseed.binance.org',
  'https://bsc-dataseed1.defibit.io',
];

const TON_USDT_MASTER = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';
const TON_ENDPOINT = `https://toncenter.com/api/v3/jetton/transfers?jetton_master=${TON_USDT_MASTER}&limit=30`;

const TRON_USDT_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const TRON_ENDPOINT = `https://api.trongrid.io/v1/contracts/${TRON_USDT_CONTRACT}/events?event_name=Transfer&only_confirmed=true&limit=40`;

export const CHAINS = ['BEP-20', 'TON', 'TRC-20'];

const MIN_CENTS = 1000n;  // $10.00
const MAX_CENTS = 50000n; // $500.00

/**
 * Format integer cents (BigInt) into exact 2-decimal string without floating-point rounding.
 */
export function formatCentsExact(cents) {
  const whole = cents / 100n;
  const frac = cents % 100n;
  return `${whole.toString()}.${frac.toString().padStart(2, '0')}`;
}

/**
 * Format transaction hash as first6 + " ... " + last6.
 */
export function formatShortHash(txHash) {
  const s = String(txHash || '').trim();
  if (s.length <= 15) return s;
  return `${s.slice(0, 6)} ... ${s.slice(-6)}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch latest exact 2-decimal $10.00-$500.00 BEP-20 USDT transfer from BSC RPCs.
 * Enforces single-log-per-txHash to avoid multi-hop DEX swap/router ambiguity.
 */
export async function fetchBscTransfer(lastTxHash = '') {
  let lastErr = null;
  for (const rpc of BSC_RPCS) {
    try {
      const bnRes = await fetchWithTimeout(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }),
      }, 8000);
      if (!bnRes.ok) throw new Error(`HTTP ${bnRes.status}`);
      const bnData = await bnRes.json();
      if (!bnData?.result) throw new Error('Missing eth_blockNumber result');

      const latestBlock = parseInt(bnData.result, 16);
      const fromBlock = Math.max(0, latestBlock - 15);
      const fromHex = '0x' + fromBlock.toString(16);
      const toHex = '0x' + latestBlock.toString(16);

      const logsRes = await fetchWithTimeout(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'eth_getLogs',
          params: [{
            address: BSC_USDT_CONTRACT,
            topics: [TRANSFER_TOPIC],
            fromBlock: fromHex,
            toBlock: toHex,
          }],
        }),
      }, 10000);
      if (!logsRes.ok) throw new Error(`HTTP ${logsRes.status}`);
      const logsData = await logsRes.json();
      const logs = Array.isArray(logsData?.result) ? logsData.result : [];

      // Count Transfer logs per transactionHash in the fetched block window
      const txCounts = Object.create(null);
      for (const log of logs) {
        if (log?.transactionHash) {
          txCounts[log.transactionHash] = (txCounts[log.transactionHash] || 0) + 1;
        }
      }

      // Scan newest-to-oldest for a single-log, exact 2-decimal transfer ($10.00 - $500.00)
      for (let i = logs.length - 1; i >= 0; i--) {
        const log = logs[i];
        const txHash = log?.transactionHash;
        if (!txHash || txCounts[txHash] !== 1) continue;
        if (lastTxHash && txHash.toLowerCase() === lastTxHash.toLowerCase()) continue;
        if (!log.data || log.data === '0x') continue;

        let raw;
        try {
          raw = BigInt(log.data);
        } catch {
          continue;
        }

        // BSC BEP-20 USDT has 18 decimals (10^18); exact 2 decimals requires raw % 10^16 == 0
        if (raw % (10n ** 16n) !== 0n) continue;
        const cents = raw / (10n ** 16n);
        if (cents < MIN_CENTS || cents > MAX_CENTS) continue;

        const amountStr = formatCentsExact(cents);
        return {
          chain: 'BEP-20',
          chainKey: 'bep-20',
          explorerName: 'BscScan',
          txHash,
          shortHash: formatShortHash(txHash),
          txUrl: `https://bscscan.com/tx/${txHash}`,
          amountStr,
          timestamp: Date.now(),
        };
      }
      return null;
    } catch (err) {
      lastErr = err;
    }
  }
  if (lastErr) throw lastErr;
  return null;
}

/**
 * Fetch latest exact 2-decimal $10.00-$500.00 TON USDT Jetton transfer.
 */
export async function fetchTonTransfer(lastTxHash = '') {
  const res = await fetchWithTimeout(TON_ENDPOINT, {
    headers: { Accept: 'application/json' },
  }, 10000);
  if (!res.ok) throw new Error(`TON API HTTP ${res.status}`);
  const data = await res.json();
  const items = Array.isArray(data?.jetton_transfers) ? data.jetton_transfers : [];

  for (const item of items) {
    if (item?.transaction_aborted === true || !item?.transaction_hash || !item?.amount) continue;

    let hexHash;
    try {
      hexHash = Buffer.from(String(item.transaction_hash), 'base64').toString('hex');
    } catch {
      continue;
    }
    if (!hexHash) continue;
    if (lastTxHash && hexHash.toLowerCase() === lastTxHash.toLowerCase()) continue;

    let raw;
    try {
      raw = BigInt(String(item.amount));
    } catch {
      continue;
    }

    // TON USDT Jetton has 6 decimals (10^6); exact 2 decimals requires raw % 10^4 == 0
    if (raw % (10n ** 4n) !== 0n) continue;
    const cents = raw / (10n ** 4n);
    if (cents < MIN_CENTS || cents > MAX_CENTS) continue;

    const amountStr = formatCentsExact(cents);
    return {
      chain: 'TON',
      chainKey: 'ton',
      explorerName: 'Tonviewer',
      txHash: hexHash,
      shortHash: formatShortHash(hexHash),
      txUrl: `https://tonviewer.com/transaction/${hexHash}`,
      amountStr,
      timestamp: item.transaction_now ? Number(item.transaction_now) * 1000 : Date.now(),
    };
  }
  return null;
}

/**
 * Fetch latest exact 2-decimal $10.00-$500.00 TRON TRC-20 USDT transfer.
 */
export async function fetchTronTransfer(lastTxHash = '') {
  const res = await fetchWithTimeout(TRON_ENDPOINT, {
    headers: { Accept: 'application/json' },
  }, 10000);
  if (!res.ok) throw new Error(`TRON API HTTP ${res.status}`);
  const data = await res.json();
  const items = Array.isArray(data?.data) ? data.data : [];

  for (const item of items) {
    const txId = item?.transaction_id;
    const val = item?.result?.value;
    if (!txId || !val) continue;
    if (lastTxHash && txId.toLowerCase() === lastTxHash.toLowerCase()) continue;

    let raw;
    try {
      raw = BigInt(String(val));
    } catch {
      continue;
    }

    // TRON TRC-20 USDT has 6 decimals (10^6); exact 2 decimals requires raw % 10^4 == 0
    if (raw % (10n ** 4n) !== 0n) continue;
    const cents = raw / (10n ** 4n);
    if (cents < MIN_CENTS || cents > MAX_CENTS) continue;

    const amountStr = formatCentsExact(cents);
    return {
      chain: 'TRC-20',
      chainKey: 'trc-20',
      explorerName: 'TronScan',
      txHash: txId,
      shortHash: formatShortHash(txId),
      txUrl: `https://tronscan.org/#/transaction/${txId}`,
      amountStr,
      timestamp: item.block_timestamp ? Number(item.block_timestamp) : Date.now(),
    };
  }
  return null;
}

/**
 * Fetch a verified transfer for a specific chain tag ('BEP-20' | 'TON' | 'TRC-20').
 */
export async function fetchTransferForChain(chainTag, lastTxHash = '') {
  if (chainTag === 'BEP-20') return fetchBscTransfer(lastTxHash);
  if (chainTag === 'TON') return fetchTonTransfer(lastTxHash);
  if (chainTag === 'TRC-20') return fetchTronTransfer(lastTxHash);
  throw new Error(`Unsupported chain: ${chainTag}`);
}

export const PAYOUT_PROOF_BANNER_URL = 'https://tesla-mining.pages.dev/assets/promos/verified_payout_banner.jpg';
export const PAYOUT_MINI_APP_URL = 'https://t.me/teslaFarmbot?startapp=6446145632';

const CHAIN_NETWORK_LABELS = {
  'BEP-20': 'BSC (BEP-20)',
  'TON': 'TON Network',
  'TRC-20': 'TRON (TRC-20)',
};

/**
 * Build the previous Withdrawal Confirmed HTML caption, banner, and 2 standard URL buttons.
 * CRITICAL: Uses standard URL buttons (never web_app) to avoid Telegram BUTTON_TYPE_INVALID in channels.
 */
export function buildOnChainPayoutMessage(transfer, brandName = 'Tesla Mining', botUsername = 'teslaFarmbot') {
  const cleanBot = String(botUsername || 'teslaFarmbot').replace(/^@/, '').trim();
  const networkLabel = CHAIN_NETWORK_LABELS[transfer.chain] || transfer.chain;
  const startMiningUrl = cleanBot === 'teslaFarmbot'
    ? PAYOUT_MINI_APP_URL
    : `https://t.me/${cleanBot}?startapp=6446145632`;

  const message =
`✅ <b>Withdrawal Confirmed</b>

<b>Amount:</b> <code>${transfer.amountStr} USD₮</code> (≈ $${transfer.amountStr})
<b>Network:</b> <code>${networkLabel}</code>
<b>TX Hash:</b> <a href="${transfer.txUrl}">${transfer.shortHash}</a>`;

  const buttons = [
    [
      {
        text: '✅ Check Transaction',
        url: transfer.txUrl,
        style: 'success',
      },
      {
        text: '⚡ Open Mini App',
        url: startMiningUrl,
        style: 'primary',
      },
    ],
  ];

  return {
    message,
    buttons,
    mediaUrl: PAYOUT_PROOF_BANNER_URL,
  };
}
