import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AILAB_MATH } from './constants.js';
import { getUser, calculateLiveTokens, harvestUserTokens, db, saveDb } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BOT_CONFIG = {
  token: process.env.TELEGRAM_BOT_TOKEN || '8725805191:AAGndyVEP3BJ5eBmGDwJI7SUT0Nth7g1uAE',
  webAppUrl: process.env.WEBAPP_URL || 'https://tesla-mini-app.vercel.app',
  photoUrl: process.env.BOT_PHOTO_URL || 'https://tesla-mini-app.vercel.app/tesla_core_scene.jpg',
  payoutChannelUrl: process.env.PAYOUT_CHANNEL_URL || 'https://t.me/TeslaMiningPayouts',
  infoChannelUrl: process.env.INFO_CHANNEL_URL || 'https://t.me/tesla_news',
};

export function setPayoutChannel(url) {
  if (url && url.trim()) {
    BOT_CONFIG.payoutChannelUrl = url.trim();
    console.log(`[Telegram Bot] Payout Channel updated to: ${BOT_CONFIG.payoutChannelUrl}`);
  }
}

export function setInfoChannel(url) {
  if (url && url.trim()) {
    BOT_CONFIG.infoChannelUrl = url.trim();
    console.log(`[Telegram Bot] Info Channel updated to: ${BOT_CONFIG.infoChannelUrl}`);
  }
}

async function tgRequest(method, payload) {
  const url = `https://api.telegram.org/bot${BOT_CONFIG.token}/${method}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error(`[Telegram Bot] Error calling ${method}:`, err.message);
    return { ok: false, error: err.message };
  }
}

// Send welcome photo with inline button matching reference screenshot
async function sendWelcome(chatId, fromUser, refCode) {
  const fromId = String(fromUser?.id || chatId);
  const username = fromUser?.username || fromUser?.first_name || 'Miner';
  const user = getUser(fromId);

  if (fromUser?.first_name) {
    user.fullName = `${fromUser.first_name} ${fromUser.last_name || ''}`.trim();
    user.username = username;
  }

  // Handle referral
  if (refCode && refCode !== fromId && !user.referredBy) {
    user.referredBy = refCode;
    const existingRef = db.referrals.find(r => r.referrerId === refCode && r.referredId === fromId);
    if (!existingRef) {
      db.referrals.push({
        id: `ref_${Date.now()}`,
        referrerId: refCode,
        referredId: fromId,
        name: user.fullName || username,
        level: 1,
        commissionEarnedTokens: 0,
        commissionEarnedUsd: 0.0,
        joinedAt: Date.now(),
      });
      // Give initial referral welcome power to referrer
      const referrer = db.users[refCode];
      if (referrer) {
        referrer.power += AILAB_MATH.REFERRAL_JOIN_POWER;
      }
      saveDb();
    }
  }

  const caption = 
`💸 <b>There's money underground!</b>

⚡ <b>Start mining, sell your Tesla tokens, and turn your production into real money you can withdraw!</b>

Your first tokens are waiting! 👇`;

  const userAppUrl = `${BOT_CONFIG.webAppUrl}?tgId=${fromId}`;

  // 1. Send the scene photo with the inline "OPEN APP" button matching reference screenshot
  await tgRequest('sendPhoto', {
    chat_id: chatId,
    photo: BOT_CONFIG.photoUrl,
    caption: caption,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '⚡ OPEN APP ⚡', web_app: { url: userAppUrl } }
        ]
      ]
    }
  });

  // 2. Set the persistent bottom reply keyboard
  await tgRequest('sendMessage', {
    chat_id: chatId,
    text: '⚡ <b>Tesla Mining Console Ready!</b>\nUse the quick menu below:',
    parse_mode: 'HTML',
    reply_markup: {
      keyboard: [
        [
          { text: '⚡ Launch Tesla Mining', web_app: { url: userAppUrl } }
        ],
        [
          { text: '💸 Users payouts' },
          { text: 'ℹ️ Info channel' }
        ]
      ],
      resize_keyboard: true,
      is_persistent: true
    }
  });
}

// Handle incoming messages
async function handleMessage(msg) {
  const chatId = msg.chat?.id;
  if (!chatId) return;

  const text = (msg.text || '').trim();
  const fromUser = msg.from;

  if (text.startsWith('/start')) {
    const parts = text.split(' ');
    const refCode = parts[1] ? parts[1].trim() : null;
    await sendWelcome(chatId, fromUser, refCode);
    return;
  }

  if (text === '💸 Users payouts' || text.startsWith('/payout')) {
    const isPlaceholder = BOT_CONFIG.payoutChannelUrl.includes('tesla_payouts');
    const channelLink = BOT_CONFIG.payoutChannelUrl;
    
    await tgRequest('sendMessage', {
      chat_id: chatId,
      text: 
`💸 <b>Official Users Payouts Channel</b>

All automated withdrawals and live proof of payouts are broadcast in real-time in our official channel!

Tap below to check verified transaction receipts:`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '💸 View Payouts Channel ➔', url: channelLink }
          ],
          [
            { text: '⚡ Launch Tesla Mining', web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${fromUser?.id || chatId}` } }
          ]
        ]
      }
    });
    return;
  }

  if (text === 'ℹ️ Info channel' || text.startsWith('/help') || text.startsWith('/info')) {
    await tgRequest('sendMessage', {
      chat_id: chatId,
      text: 
`ℹ️ <b>Tesla Mining News & Community</b>

Stay tuned for promotions, mining events, hashrate bonuses, and official announcements.

Join our community below:`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: 'ℹ️ Join Info Channel ➔', url: BOT_CONFIG.infoChannelUrl }
          ],
          [
            { text: '⚡ Launch Tesla Mining', web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${fromUser?.id || chatId}` } }
          ]
        ]
      }
    });
    return;
  }

  if (text.startsWith('/balance')) {
    const user = getUser(String(fromUser?.id || chatId));
    const pending = calculateLiveTokens(user);
    const totalTokens = (user.tokens + pending).toFixed(4);
    const dailyTokens = (user.power * AILAB_MATH.DAILY_TOKENS_PER_POWER).toFixed(0);

    await tgRequest('sendMessage', {
      chat_id: chatId,
      text: 
`⚡ <b>Your Tesla Mining Dashboard</b>

• <b>Hashrate:</b> <code>${user.power.toLocaleString()} TH/s</code>
• <b>Live Mined:</b> <code>${totalTokens} TESLA</code>
• <b>USD Balance:</b> <code>$${user.usdBalance.toFixed(4)} USD</code>
• <b>Daily Yield:</b> <code>${dailyTokens} TESLA / day</code> (1.43%)

Tap below to open the mining app:`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '⚡ OPEN APP ⚡', web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${fromUser?.id || chatId}` } }
          ]
        ]
      }
    });
    return;
  }

  // Fallback handler
  await sendWelcome(chatId, fromUser, null);
}

// Long polling engine
let isPolling = false;
let lastUpdateId = 0;

export async function startBot() {
  if (isPolling) return;
  isPolling = true;

  console.log('[Telegram Bot] Starting long-polling service for @teslaFarmbot...');

  // Configure profile bio, descriptions, and persistent menu button
  try {
    await tgRequest('setMyDescription', {
      description: 
`⚡ Welcome to Tesla Mining!

Start mining, sell your Tesla tokens, and turn your production into real money you can withdraw!

Your first tokens are waiting! 👇`
    });

    await tgRequest('setMyShortDescription', {
      short_description: '⚡ Mine Tesla tokens, boost hash power, and earn real withdrawable USD!'
    });

    await tgRequest('setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '⚡ Launch Tesla Mining',
        web_app: { url: BOT_CONFIG.webAppUrl }
      }
    });

    console.log('[Telegram Bot] Bot profile, bio, and menu button synced successfully!');
  } catch (e) {
    console.error('[Telegram Bot] Setup sync warning:', e.message);
  }

  const pollLoop = async () => {
    while (isPolling) {
      try {
        const url = `https://api.telegram.org/bot${BOT_CONFIG.token}/getUpdates?offset=${lastUpdateId + 1}&timeout=20`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.ok && Array.isArray(data.result)) {
          for (const update of data.result) {
            lastUpdateId = update.update_id;
            if (update.message) {
              await handleMessage(update.message);
            }
          }
        } else if (!data.ok) {
          console.warn('[Telegram Bot] getUpdates warning:', data.description);
          await new Promise(r => setTimeout(r, 4000));
        }
      } catch (err) {
        // Sleep on network drop then continue
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  };

  pollLoop().catch(err => {
    console.error('[Telegram Bot] Polling fatal error:', err);
    isPolling = false;
  });
}

export function stopBot() {
  isPolling = false;
}
