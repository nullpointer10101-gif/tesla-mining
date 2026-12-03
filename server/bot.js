import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AILAB_MATH } from './constants.js';
import { getUser, ensureUser, calculateLiveTokens, harvestUserTokens, db, saveDb, initSupabaseSync } from './db.js';
import { supabase, isSupabaseConfigured } from './supabase.js';
import { registerCampaignReferral } from './referralCampaign.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const TELEGRAM_MESSAGE_EFFECTS = {
  fire: '5104841245755180586',
  party: '5046509860389126442',
  heart: '5044134455711629726',
  thumbsUp: '5107584321108051014',
};

export const BOT_CONFIG = {
  token: process.env.TELEGRAM_BOT_TOKEN || '8725805191:AAGndyVEP3BJ5eBmGDwJI7SUT0Nth7g1uAE',
  webAppUrl: (process.env.WEBAPP_URL && !process.env.WEBAPP_URL.includes('vercel.app'))
    ? process.env.WEBAPP_URL.trim()
    : 'https://tesla-mining.pages.dev',
  photoUrl: process.env.BOT_PHOTO_URL || 'AgACAgUAAxkDAAEECnNq6HtI1PIJXdG8E8398D7oRkEnzwACXRRrG_bDQVfp5JuG6mkP7AEAAwIAA3kAAz0E',
  payoutChannelUrl: process.env.PAYOUT_CHANNEL_URL || 'https://t.me/TeslaMiningPayouts',
  infoChannelUrl: process.env.INFO_CHANNEL_URL || 'https://t.me/tesla_news',
  adminId: process.env.ADMIN_TELEGRAM_ID || process.env.ADMIN_CHAT_ID || '6446145632',
};

export function setAdminTelegramId(id) {
  if (id && String(id).trim()) {
    BOT_CONFIG.adminId = String(id).trim();
    if (!db.settings) db.settings = {};
    db.settings.adminTelegramId = BOT_CONFIG.adminId;
    saveDb();
    console.log(`[Telegram Bot] Admin Telegram ID updated to: ${BOT_CONFIG.adminId}`);
  }
}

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

export async function tgRequest(method, payload) {
  const url = `https://api.telegram.org/bot${BOT_CONFIG.token}/${method}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
    return await res.json();
  } catch (err) {
    console.error(`[Telegram Bot] Error calling ${method}:`, err.message);
    return { ok: false, error: err.message };
  }
}

const ANIMATED_CUSTOM_EMOJIS = {
  '👨‍💻': '5190498849440931467',
  '⚡️': '5431449001532594346',
  '⚡': '5431449001532594346',
  '❤️': '5449505950283078474',
  '❤': '5449505950283078474',
  '🔥': '5420315771991497307',
  '💎': '5462902520215002477', // Fast Glowing 3D Crystal Diamond
  '🚀': '5188481279963715781', // High-Speed Zooming Fire Rocket
  '🎁': '5199749070830197566',
  '💸': '5472030678633684592', // Fast Flying Cash
  '💰': '5417924076503062111', // Gold Coin Bag Pop
  '🪙': '5382164415019768638', // Rapid Spinning 3D Gold Coin
  '🎉': '5436040291507247633',
  '📈': '5298614648138919107', // Pulsing Green Bull Chart
  '📊': '5298614648138919107',
  '🤖': '5372981976804366741',
  '📺': '5373330964372004748',
  '💬': '5465300082628763143',
  '👇': '5470177992950946662',
  '✅': '5411309092427834175', // Glowing Neon Verified Badge
  '⛏️': '5204006143629744642', // Active Pickaxe Mining Sparks
  '⛏': '5204006143629744642',
  '📣': '5298609030321691620', // Fast Vibrating Speaker
  '📢': '5298609030321691620',
  '💳': '5472250091332993630', // 3D Crypto Debit Card
  '💯': '5188208446461188962',
  '🏆': '5188344996356448758', // Sparkling Gold Champion Trophy
  '👑': '5467406098367521267',
  '🌟': '5458799228719472718',
  '✨': '5472164874886846699',
  '🔔': '5242628160297641831',
  '👍': '5469770542288478598',
  '👥': '5372926953978341366',
  '🤝': '5357080225463149588',
  '🎯': '5350460637182993292',
  '🔐': '5472308992514464048',
};

const ANIMATED_EMOJI_REGEX = new RegExp(
  Object.keys(ANIMATED_CUSTOM_EMOJIS)
    .sort((a, b) => b.length - a.length)
    .map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|'),
  'g'
);

export function injectAnimatedEmojis(html) {
  if (!html) return '';
  // Split out existing <tg-emoji>...</tg-emoji> and HTML tags so we only replace in plain text nodes
  const parts = String(html).split(/(<tg-emoji[\s\S]*?<\/tg-emoji>|<[^>]+>)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // inside tag or <tg-emoji>
      return part.replace(ANIMATED_EMOJI_REGEX, (match) => {
        const id = ANIMATED_CUSTOM_EMOJIS[match];
        return id ? `<tg-emoji emoji-id="${id}">${match}</tg-emoji>` : match;
      });
    })
    .join('');
}

export function formatTelegramHtml(text) {
  if (!text) return '';
  let res = String(text);
  // Auto-convert markdown bold *text* to <b>text</b>
  res = res.replace(/(^|[^\\])\*([^*\n\r]+)\*/g, '$1<b>$2</b>');
  // Auto-convert markdown code `text` to <code>text</code>
  res = res.replace(/(^|[^\\])`([^`\n\r]+)`/g, '$1<code>$2</code>');

  // Preserve leading emoji hook as native Unicode so Telegram mobile chat list snippet renders ALL emojis in full color
  const leadingMatch = res.match(/^([\p{Extended_Pictographic}\u200d\ufe0f\s]+)/u);
  let leadingHook = '';
  let bodyToInject = res;
  if (leadingMatch && leadingMatch[1].trim()) {
    leadingHook = leadingMatch[1];
    bodyToInject = res.slice(leadingHook.length);
  }

  // Upgrade remaining emojis in body to animated Telegram custom emojis (<tg-emoji>)
  const injectedBody = injectAnimatedEmojis(bodyToInject);
  return leadingHook + injectedBody;
}

export const BUTTON_EMOJI_MAP = {
  '⚡️': '5431449001532594346',
  '⚡': '5431449001532594346',
  '🎁': '5199749070830197566',
  '💸': '5472030678633684592', // Fast Flying Cash
  '💰': '5417924076503062111', // Gold Coin Bag Pop
  '🪙': '5382164415019768638', // Rapid Spinning 3D Gold Coin
  '💎': '5462902520215002477', // Fast Glowing 3D Crystal Diamond
  '🚀': '5188481279963715781', // High-Speed Zooming Fire Rocket
  '🔥': '5420315771991497307',
  '💬': '5465300082628763143',
  '👥': '5372926953978341366',
  '🤝': '5357080225463149588',
  '🔔': '5242628160297641831',
  'ℹ️': '5242628160297641831',
  'ℹ': '5242628160297641831',
  '🛡️': '5411309092427834175',
  '🛡': '5411309092427834175',
  '✅': '5411309092427834175', // Glowing Neon Verified Badge
  '⛏️': '5204006143629744642', // Active Pickaxe Mining Sparks
  '⛏': '5204006143629744642',
  '🏆': '5188344996356448758', // Sparkling Gold Champion Trophy
  '👑': '5467406098367521267',
  '🌟': '5458799228719472718',
  '✨': '5472164874886846699',
  '🤖': '5372981976804366741',
  '🎯': '5350460637182993292',
  '📈': '5298614648138919107', // Pulsing Green Bull Chart
  '📊': '5298614648138919107',
  '🔐': '5472308992514464048',
  '💡': '5472146462362048818',
  '📣': '5298609030321691620',
  '📢': '5298609030321691620',
  '💳': '5472250091332993630',
  '🎉': '5436040291507247633',
  '💯': '5188208446461188962',
};

export function formatButtonWithCustomEmoji(button) {
  if (!button || !button.text) return button;
  const res = { ...button };
  let text = String(res.text).trim();
  let emojiId = res.icon_custom_emoji_id;

  // 1. Check if text starts with known emoji and strip it
  for (const [emoji, id] of Object.entries(BUTTON_EMOJI_MAP)) {
    if (text.startsWith(emoji)) {
      if (!emojiId) emojiId = id;
      text = text.slice(emoji.length).trim();
      break;
    }
  }

  // 2. Strip matching trailing emoji
  for (const emoji of Object.keys(BUTTON_EMOJI_MAP)) {
    if (text.endsWith(emoji)) {
      text = text.slice(0, -emoji.length).trim();
      break;
    }
  }

  // 3. Fallback keyword detection if no icon_custom_emoji_id was found
  if (!emojiId) {
    const lower = text.toLowerCase();
    if (lower.includes('deposit') || lower.includes('bonus') || lower.includes('claim')) {
      emojiId = BUTTON_EMOJI_MAP['🎁'];
    } else if (lower.includes('payout') || lower.includes('withdraw') || lower.includes('earn')) {
      emojiId = BUTTON_EMOJI_MAP['💸'];
    } else if (lower.includes('mining') || lower.includes('launch') || lower.includes('open app') || lower.includes('start')) {
      emojiId = BUTTON_EMOJI_MAP['⚡'];
    } else if (lower.includes('support') || lower.includes('contact') || lower.includes('help')) {
      emojiId = BUTTON_EMOJI_MAP['💬'];
    } else if (lower.includes('invite') || lower.includes('refer') || lower.includes('friend')) {
      emojiId = BUTTON_EMOJI_MAP['👥'];
    } else if (lower.includes('proof')) {
      emojiId = BUTTON_EMOJI_MAP['✅'];
    } else if (lower.includes('channel') || lower.includes('info') || lower.includes('news')) {
      emojiId = BUTTON_EMOJI_MAP['🔔'];
    } else if (lower.includes('boost') || lower.includes('upgrade') || lower.includes('speed')) {
      emojiId = BUTTON_EMOJI_MAP['🚀'];
    } else if (lower.includes('hashrate') || lower.includes('stat')) {
      emojiId = BUTTON_EMOJI_MAP['📈'];
    }
  }

  res.text = text || 'Open';
  if (emojiId) {
    res.icon_custom_emoji_id = emojiId;
  }
  return res;
}

export async function sendChannelPost(targetChannel, text, buttons = [], mediaUrl = null) {
  try {
    const formattedText = formatTelegramHtml(text);
    const reply_markup = (buttons && buttons.length > 0)
      ? {
          inline_keyboard: buttons.map(row =>
            Array.isArray(row)
              ? row.map(b => formatButtonWithCustomEmoji(b))
              : [formatButtonWithCustomEmoji(row)]
          ),
        }
      : undefined;

    if (mediaUrl) {
      const isAnimation = mediaUrl.endsWith('.mp4') || mediaUrl.endsWith('.gif');
      const method = isAnimation ? 'sendAnimation' : 'sendPhoto';
      const key = isAnimation ? 'animation' : 'photo';
      const mediaPayload = {
        chat_id: targetChannel,
        [key]: mediaUrl,
        caption: formattedText,
        parse_mode: 'HTML',
        reply_markup,
      };
      const mediaRes = await tgRequest(method, mediaPayload);
      if (mediaRes && mediaRes.ok) return mediaRes;
    }

    const payload = {
      chat_id: targetChannel,
      text: formattedText,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      reply_markup,
    };
    return await tgRequest('sendMessage', payload);
  } catch (err) {
    console.error('[Telegram Bot] sendChannelPost error:', err.message);
    return { ok: false, error: err.message };
  }
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendReferralJoinNotification(referrerTelegramId, joinerName) {
  if (!referrerTelegramId || !/^\d{6,12}$/.test(String(referrerTelegramId))) return;
  const rawName = joinerName || 'A new friend';
  const safeName = escapeHtml(rawName);
  const inviteUrl = `https://t.me/teslaFarmbot?start=${referrerTelegramId}`;
  const shareText = encodeURIComponent('⚡ Join Tesla Mining! Start mining free tokens and turn them into withdrawable cash! +5,000 Power free:');
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${shareText}`;

  const refAlertText =
`🚀⚡🎉 <b>${safeName}</b> joined your mining team!

⚡ <b>+${AILAB_MATH.REFERRAL_JOIN_POWER} TH/s</b> Mining Power added! 🔥
💰 You earn <b>15% instant commission</b> on all their deposits! 💎`;

  return await tgRequest('sendMessage', {
    chat_id: String(referrerTelegramId),
    text: formatTelegramHtml(refAlertText),
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    message_effect_id: TELEGRAM_MESSAGE_EFFECTS.party,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: 'Open Tesla Mining',
            web_app: { url: `${BOT_CONFIG.webAppUrl}?v=2.2&tgId=${referrerTelegramId}` },
            icon_custom_emoji_id: ANIMATED_CUSTOM_EMOJIS['⚡']
          }
        ],
        [
          {
            text: `Invite More (+${AILAB_MATH.REFERRAL_JOIN_POWER} TH/s)`,
            url: shareUrl,
            icon_custom_emoji_id: ANIMATED_CUSTOM_EMOJIS['👥']
          }
        ]
      ]
    }
  }).catch(e => console.warn('[Referral Alert Error]', e.message));
}

// Send welcome photo with inline button matching reference screenshot
async function sendWelcome(chatId, fromUser, refCode, existedBeforeStartOverride = null) {
  const fromId = String(fromUser?.id || chatId);
  const existedBeforeStart = existedBeforeStartOverride !== null
    ? existedBeforeStartOverride
    : Boolean(db.users[fromId] && !db.users[fromId]._isPlaceholder);
  const username = fromUser?.username || fromUser?.first_name || 'Miner';
  const user = await ensureUser(fromId);

  if (fromUser?.first_name) {
    user.fullName = `${fromUser.first_name} ${fromUser.last_name || ''}`.trim();
    user.username = username;
  }
  user.hasStartedBot = true;
  user.lastSeenAt = Date.now();
  saveDb(user);

  // Handle campaign tracking if link is a custom campaign
  if (refCode && String(refCode).trim()) {
    const rawRef = String(refCode).trim();
    const isCamp = rawRef.startsWith('c_') || rawRef.startsWith('camp_');
    const campSlug = rawRef.replace(/^(c_|camp_)/i, '').trim().toLowerCase();
    const matchedCamp = (db.campaigns || []).find(c => 
      c.slug.toLowerCase() === campSlug || c.slug.toLowerCase() === rawRef.toLowerCase()
    );
    if (isCamp || matchedCamp) {
      const finalSlug = matchedCamp ? matchedCamp.slug : campSlug;
      user.campaignId = finalSlug;
      user.campaign = finalSlug;
      if (matchedCamp) {
        matchedCamp.clicks = (matchedCamp.clicks || 0) + 1;
      }
      saveDb(user);
      console.log(`[Campaign Tracked] User ${fromId} joined via campaign ${finalSlug}`);
    }
  }

  // Handle Referral Rush Campaign (rr_<referrerId>) — strictly independent of legacy referral system
  const isReferralRush = refCode && /^(rr_|rush_)/i.test(String(refCode).trim());
  if (isReferralRush) {
    try {
      registerCampaignReferral({
        referrerId: String(refCode).trim(),
        referredId: String(fromId),
        source: 'telegram_bot_start',
        referredUser: user,
        existedBeforeLink: existedBeforeStart,
      });
    } catch (e) {
      console.error('[ReferralRush] Bot start registration error:', e?.message);
    }
  }

  // Handle referral linking (reward and count deferred until channel verification is completed)
  if (refCode && String(refCode).trim() && !user.campaignId && !isReferralRush) {
    const rawRef = String(refCode).trim();
    const cleanRef = rawRef.replace(/^ref_/, '');
    if (cleanRef && cleanRef !== String(fromId) && !user.referredBy) {
      // Locate referrer either by exact telegramId, by referralCode, or by username
      let referrer = db.users[rawRef] || db.users[cleanRef];
      if (!referrer) {
        referrer = Object.values(db.users || {}).find(
          u => u.referralCode === rawRef || u.referralCode === cleanRef || String(u.telegramId) === rawRef || String(u.telegramId) === cleanRef
        );
      }

      const actualReferrerId = referrer ? String(referrer.telegramId) : cleanRef;
      if (actualReferrerId !== String(fromId)) {
        user.referredBy = actualReferrerId;
        saveDb(user);

        if (!db.referrals) db.referrals = [];
        const existingRef = db.referrals.find(r => String(r.referrerId) === actualReferrerId && String(r.referredId) === String(fromId));
        if (!existingRef) {
          db.referrals.push({
            id: `ref_${fromId}`,
            referrerId: actualReferrerId,
            referredId: String(fromId),
            name: user.fullName || user.username || `Miner #${String(fromId).slice(-4)}`,
            level: 1,
            commissionEarnedTokens: 0,
            commissionEarnedUsd: 0.0,
            verified: Boolean(user.claimedChannelBonus || user.hasStartedBot),
            joinedAt: Date.now(),
          });
        }
        console.log(`[Referral Linked] User ${fromId} linked to referrer ${actualReferrerId}`);
      }
    }
  }

  const caption = 
`🚀⚡💎 <b>WELCOME TO TESLA MINING!</b> 💰

⚡ <b>Start mining, sell your Tesla tokens, and turn your production into real money you can withdraw!</b>

Your first tokens are waiting! 👇`;

  const userAppUrl = `${BOT_CONFIG.webAppUrl}?v=3.0&tgId=${fromId}${refCode ? `&startapp=${encodeURIComponent(refCode)}` : ''}`;

  // Configure user-specific chat menu button matching HashBee
  tgRequest('setChatMenuButton', {
    chat_id: chatId,
    menu_button: {
      type: 'web_app',
      text: '⚡ Launch Tesla Mining',
      web_app: { url: userAppUrl }
    }
  }).catch(() => {});

  const formattedCaption = formatTelegramHtml(caption);

  // 1. Send the scene photo with the inline "OPEN APP" button + Party effect
  const photoRes = await tgRequest('sendPhoto', {
    chat_id: chatId,
    photo: BOT_CONFIG.photoUrl,
    caption: formattedCaption,
    parse_mode: 'HTML',
    message_effect_id: TELEGRAM_MESSAGE_EFFECTS.party,
    reply_markup: {
      inline_keyboard: [
        [
          formatButtonWithCustomEmoji({
            text: 'Open Tesla Mining App',
            web_app: { url: userAppUrl },
            icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
          })
        ]
      ]
    }
  });

  if (!photoRes || !photoRes.ok) {
    // Fallback to text message if photo fails
    await tgRequest('sendMessage', {
      chat_id: chatId,
      text: formattedCaption,
      parse_mode: 'HTML',
      message_effect_id: TELEGRAM_MESSAGE_EFFECTS.party,
      reply_markup: {
        inline_keyboard: [
          [
            formatButtonWithCustomEmoji({
              text: 'Open Tesla Mining App',
              web_app: { url: userAppUrl },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            })
          ]
        ]
      }
    });
  }

  // 2. Set the persistent bottom reply keyboard
  await tgRequest('sendMessage', {
    chat_id: chatId,
    text: '⚡ <b>Tesla Mining Console Ready!</b>\nUse the quick menu below:',
    parse_mode: 'HTML',
    reply_markup: {
      keyboard: [
        [
          formatButtonWithCustomEmoji({
            text: 'Launch Tesla Mining',
            web_app: { url: userAppUrl },
            icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
          })
        ],
        [
          formatButtonWithCustomEmoji({
            text: 'Users payouts',
            icon_custom_emoji_id: BUTTON_EMOJI_MAP['💸']
          }),
          formatButtonWithCustomEmoji({
            text: 'Info channel',
            icon_custom_emoji_id: BUTTON_EMOJI_MAP['🔔']
          })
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

  // Only handle private 1-on-1 direct messages to the bot (ignore channel / group events)
  if (msg.chat?.type && msg.chat.type !== 'private') return;

  const text = (msg.text || '').trim();
  const fromUser = msg.from;

  // Always register sender in database and set hasStartedBot so they count for broadcasts
  const fromId = String(fromUser?.id || chatId);
  const existedBeforeMessage = Boolean(db.users[fromId] && !db.users[fromId]._isPlaceholder);
  const activeUser = await ensureUser(fromId);
  if (fromUser?.first_name) {
    activeUser.fullName = `${fromUser.first_name} ${fromUser.last_name || ''}`.trim();
    activeUser.username = fromUser?.username || activeUser.username;
  }
  activeUser.hasStartedBot = true;
  activeUser.botBlocked = false;
  activeUser.lastSeenAt = Date.now();
  saveDb(activeUser);

  if (text.startsWith('/start')) {
    let refCode = null;
    const cleanText = text.replace(/^\/start(@\w+)?/i, '').trim();
    if (cleanText) {
      refCode = cleanText.replace(/^(start=|ref_|[=_])+/i, '').trim();
    }
    await sendWelcome(chatId, fromUser, refCode, existedBeforeMessage);
    return;
  }

  if (text.includes('Users payouts') || text.startsWith('/payout')) {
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
            formatButtonWithCustomEmoji({
              text: 'View Payouts Channel ➔',
              url: channelLink,
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['💸']
            })
          ],
          [
            formatButtonWithCustomEmoji({
              text: 'Launch Tesla Mining',
              web_app: { url: `${BOT_CONFIG.webAppUrl}?v=2.2&tgId=${fromUser?.id || chatId}` },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            })
          ]
        ]
      }
    });
    return;
  }

  if (text.includes('Info channel') || text.startsWith('/help') || text.startsWith('/info')) {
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
            formatButtonWithCustomEmoji({
              text: 'Join Info Channel ➔',
              url: BOT_CONFIG.infoChannelUrl,
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['🔔']
            })
          ],
          [
            formatButtonWithCustomEmoji({
              text: 'Launch Tesla Mining',
              web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${fromUser?.id || chatId}` },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            })
          ]
        ]
      }
    });
    return;
  }

  if (text.startsWith('/balance')) {
    const user = await ensureUser(String(fromUser?.id || chatId));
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
            formatButtonWithCustomEmoji({
              text: 'Open Tesla Mining App',
              web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${fromUser?.id || chatId}` },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            })
          ]
        ]
      }
    });
    return;
  }

  // Fallback handler
  await sendWelcome(chatId, fromUser, null);
}

export async function handleTelegramUpdate(update) {
  if (!update) return;
  try {
    if (update.message) {
      await handleMessage(update.message);
    }
  } catch (err) {
    console.error('[Telegram Bot] Error handling update:', err.message);
  }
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

💸 Start mining, sell your Tesla tokens, and turn your production into real withdrawable cash!

🎁 Free +5,000 Power welcome bonus waiting for you!

👇 Tap the START button below to activate your miner!`
    });

    await tgRequest('setMyShortDescription', {
      short_description: '⚡ Mine Tesla tokens and earn real withdrawable USD! Tap Start to begin!'
    });

    await tgRequest('setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '⚡ Launch Tesla Mining',
        web_app: { url: `${BOT_CONFIG.webAppUrl}?v=2.2` }
      }
    });

    console.log('[Telegram Bot] Bot profile, bio, and menu button synced successfully!');
  } catch (e) {
    console.error('[Telegram Bot] Setup sync warning:', e.message);
  }

  const pollLoop = async () => {
    while (isPolling) {
      try {
        const res = await fetch(`https://api.telegram.org/bot${BOT_CONFIG.token}/getUpdates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            offset: lastUpdateId + 1,
            timeout: 20,
            allowed_updates: ['message'],
          }),
        });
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
          const backoff = data.error_code === 409 ? 15000 : 4000;
          await new Promise(r => setTimeout(r, backoff));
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

let activeBroadcastAbortController = null;
const broadcastPhotoFileIdCache = new Map();

export function stopAllActiveBroadcasts() {
  if (activeBroadcastAbortController) {
    activeBroadcastAbortController.abort();
    activeBroadcastAbortController = null;
    console.log('[Broadcast] Emergency kill signal triggered! All outgoing broadcasts halted.');
    return true;
  }
  return false;
}

/**
 * Helper to resolve broadcast target Telegram IDs
 * Target audience options:
 * - 'ALL': All registered miners with valid numeric Telegram IDs (6-12 digits)
 * - 'ACTIVE_MINERS': Active mining rig users
 * - 'PAID_DEPOSITORS' / 'DEPOSITORS': Deposited > $0
 * - 'NON_DEPOSITORS': Deposited == $0
 * - 'INACTIVE_MINERS': Inactive miners or no activity > 24h
 * - 'TEST_SINGLE': Single admin/test Telegram ID
 */
export async function getBroadcastTargetIds(targetAudience = 'ALL', testChatId = null) {
  if (targetAudience === 'TEST_SINGLE' && testChatId) {
    return [String(testChatId)];
  }
  if (targetAudience === 'ADMIN_ONLY') {
    const adminId = BOT_CONFIG.adminId || db.settings?.adminTelegramId || process.env.ADMIN_TELEGRAM_ID || process.env.ADMIN_CHAT_ID || '6446145632';
    return [String(adminId)];
  }

  // 1. Fetch directly from Supabase PostgreSQL to reach 100% of all registered miners (~40k+)
  if (isSupabaseConfigured()) {
    try {
      let countQuery = supabase.from('users').select('*', { count: 'exact', head: true });
      if (targetAudience === 'ACTIVE_MINERS') countQuery = countQuery.eq('is_agent_active', true);
      else if (targetAudience === 'PAID_DEPOSITORS' || targetAudience === 'DEPOSITORS' || targetAudience === 'DEPOSITORS_ONLY') countQuery = countQuery.gt('total_deposited_usd', 0);
      else if (targetAudience === 'NON_DEPOSITORS') countQuery = countQuery.or('total_deposited_usd.eq.0,total_deposited_usd.is.null');
      else if (targetAudience === 'INACTIVE_MINERS') countQuery = countQuery.or('is_agent_active.eq.false,is_agent_active.is.null');

      const { count, error: countErr } = await countQuery;
      if (!countErr && typeof count === 'number' && count > 0) {
        console.log(`[Broadcast Audience Engine] targetAudience="${targetAudience}": querying ${count} miners from Supabase...`);

        const step = 1000;
        const totalPages = Math.ceil(count / step);
        const pages = [];
        for (let i = 0; i < totalPages; i++) {
          pages.push({ from: i * step, to: (i + 1) * step - 1 });
        }

        const allIds = [];
        const concurrency = 10;
        for (let i = 0; i < pages.length; i += concurrency) {
          const batch = pages.slice(i, i + concurrency);
          const results = await Promise.all(
            batch.map(p => {
              let q = supabase.from('users').select('telegram_id').order('telegram_id', { ascending: true });
              if (targetAudience === 'ACTIVE_MINERS') q = q.eq('is_agent_active', true);
              else if (targetAudience === 'PAID_DEPOSITORS' || targetAudience === 'DEPOSITORS' || targetAudience === 'DEPOSITORS_ONLY') q = q.gt('total_deposited_usd', 0);
              else if (targetAudience === 'NON_DEPOSITORS') q = q.or('total_deposited_usd.eq.0,total_deposited_usd.is.null');
              else if (targetAudience === 'INACTIVE_MINERS') q = q.or('is_agent_active.eq.false,is_agent_active.is.null');
              return q.range(p.from, p.to);
            })
          );

          for (const res of results) {
            if (res.data) {
              for (const row of res.data) {
                const tid = String(row.telegram_id || '');
                if (/^\d{5,15}$/.test(tid)) {
                  allIds.push(tid);
                }
              }
            }
          }
        }

        // Also include any recently joined in-memory users not yet paginated from Supabase
        if (targetAudience === 'ALL' || targetAudience === 'UNBLOCKED') {
          for (const u of Object.values(db.users || {})) {
            const tid = String(u.telegramId || '');
            if (/^\d{5,15}$/.test(tid)) {
              if (targetAudience === 'UNBLOCKED' && u.botBlocked) continue;
              allIds.push(tid);
            }
          }
        }

        console.log(`[Broadcast Audience Engine] Successfully fetched ${allIds.length} target IDs (Supabase + Live DB).`);
        if (allIds.length > 0) {
          return Array.from(new Set(allIds));
        }
      }
    } catch (err) {
      console.warn('[Broadcast Audience Engine] Supabase fetch fallback:', err.message);
    }
  }

  // 2. Fallback to in-memory cache if Supabase is offline
  const allUsers = Object.values(db.users || {});
  const filtered = allUsers.filter(u => {
    const chatId = String(u.telegramId);
    if (!/^\d{6,12}$/.test(chatId)) return false;

    if (targetAudience === 'ACTIVE_MINERS') {
      return Boolean(u.isAgentActive);
    }
    if (targetAudience === 'PAID_DEPOSITORS' || targetAudience === 'DEPOSITORS' || targetAudience === 'DEPOSITORS_ONLY') {
      return (Number(u.totalDepositedUsd) || 0) > 0;
    }
    if (targetAudience === 'NON_DEPOSITORS') {
      return (Number(u.totalDepositedUsd) || 0) === 0;
    }
    if (targetAudience === 'INACTIVE_MINERS') {
      const lastActive = u.lastHarvestAt || u.agentStartedAt || u.createdAt || 0;
      return !u.isAgentActive || (Date.now() - lastActive > 24 * 3600 * 1000);
    }
    if (targetAudience === 'UNBLOCKED') {
      return !u.botBlocked;
    }
    return true;
  }).map(u => String(u.telegramId));

  return Array.from(new Set(filtered));
}

class BroadcastRateLimiter {
  constructor(maxPerSecond = 28) {
    this.intervalMs = 1000 / maxPerSecond;
    this.nextAvailableTime = Date.now();
  }

  async acquire() {
    const now = Date.now();
    const scheduledTime = Math.max(now, this.nextAvailableTime);
    this.nextAvailableTime = scheduledTime + this.intervalMs;
    const wait = scheduledTime - now;
    if (wait > 0) {
      await new Promise(r => setTimeout(r, wait));
    }
  }

  pause(seconds) {
    const pauseUntil = Date.now() + (seconds * 1000);
    if (pauseUntil > this.nextAvailableTime) {
      this.nextAvailableTime = pauseUntil;
    }
  }
}

/**
 * Send single broadcast message or photo with auto-retry on 429 rate limit
 */
async function sendSingleBroadcast(chatId, formattedMessage, photoUrl, replyMarkup, messageEffectId) {
  try {
    let res;
    const rawPhoto = (photoUrl || '').trim();
    const cleanPhoto = rawPhoto.startsWith('/')
      ? `${BOT_CONFIG.webAppUrl.replace(/\/$/, '')}${rawPhoto}`
      : rawPhoto;
    const effectPayload = messageEffectId && messageEffectId !== 'none'
      ? { message_effect_id: messageEffectId }
      : {};
    if (cleanPhoto) {
      const photoPayload = broadcastPhotoFileIdCache.get(cleanPhoto) || cleanPhoto;
      res = await tgRequest('sendPhoto', {
        chat_id: chatId,
        photo: photoPayload,
        caption: formattedMessage,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
        ...effectPayload,
      });

      if (!broadcastPhotoFileIdCache.has(cleanPhoto) && res?.ok && Array.isArray(res?.result?.photo) && res.result.photo.length > 0) {
        const fid = res.result.photo[res.result.photo.length - 1].file_id;
        broadcastPhotoFileIdCache.set(cleanPhoto, fid);
        console.log('[Broadcast Speed Engine] Cached Telegram photo file_id for instant delivery:', fid);
      }
    } else {
      res = await tgRequest('sendMessage', {
        chat_id: chatId,
        text: formattedMessage,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
        ...effectPayload,
      });
    }

    return res;
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function broadcastTelegramMessage(payload) {
  // STRICT SAFETY FILTER 1: Disallow raw string calls completely
  if (typeof payload === 'string') {
    console.error('[CRITICAL SECURITY BLOCKED] broadcastTelegramMessage was called with a raw string! String broadcasts are permanently disabled for safety.');
    return { success: false, error: 'Raw string broadcasts are permanently disabled for security', sent: 0, total: 0, failed: 0 };
  }

  const {
    messageText,
    photoUrl,
    buttons = [],
    targetAudience = 'ALL',
    testChatId,
    messageEffectId = TELEGRAM_MESSAGE_EFFECTS.fire,
  } = payload || {};

  if (!messageText || !messageText.trim()) {
    return { success: false, error: 'Empty message text', sent: 0, total: 0, failed: 0 };
  }

  // STRICT SAFETY FILTER 2: Never allow private payout/withdrawal/refund text to be broadcasted
  const lowerMsg = messageText.toLowerCase();
  if (
    lowerMsg.includes('withdrawal settlement') ||
    lowerMsg.includes('payout request') ||
    lowerMsg.includes('request declined') ||
    lowerMsg.includes('sent to your wallet') ||
    lowerMsg.includes('settlement confirmed')
  ) {
    console.error('[CRITICAL SECURITY BLOCKED] Attempted to broadcast personal financial/payout text to audience! Aborted immediately.');
    return { success: false, error: 'Personal financial alerts cannot be broadcasted', sent: 0, total: 0, failed: 0 };
  }

  // Build inline keyboard if buttons provided
  let replyMarkup = undefined;
  if (Array.isArray(buttons) && buttons.length > 0) {
    const validButtons = buttons
      .filter(b => b && b.text && b.text.trim())
      .map(b => {
        let text = b.text.trim();
        let url = b.url?.trim() || BOT_CONFIG.webAppUrl;
        if (url.includes('tesla-mini-app.vercel.app')) {
          url = url.replace('tesla-mini-app.vercel.app', 'tesla-mining.pages.dev');
        }
        let btnObj;
        
        // Telegram rules:
        // 1. web_app (mini app) opens inside Telegram bot directly. It CANNOT use t.me links.
        // If a t.me/teslaFarmbot link was supplied, convert to direct web_app url so it opens inside Telegram directly (no browser!)
        if (url.includes('t.me/teslaFarmbot') || url.includes('telegram.me/teslaFarmbot')) {
          const queryMatch = url.match(/\?(.*)/);
          const query = queryMatch ? `?${queryMatch[1]}` : '';
          url = `${BOT_CONFIG.webAppUrl}${query}`;
          btnObj = { text, web_app: { url } };
        } else {
          // Channels and invite links (e.g. @TeslaMiningPayouts or t.me/TeslaMiningPayouts)
          const isTelegramUrl = url.includes('t.me/') || url.includes('telegram.me/');
          const shouldBeWebApp = !isTelegramUrl && (b.isWebApp || url.startsWith('https://') || url.includes('?tgId='));

          if (shouldBeWebApp) {
            btnObj = { text, web_app: { url } };
          } else {
            btnObj = { text, url };
          }
        }

        if (b.icon_custom_emoji_id) {
          btnObj.icon_custom_emoji_id = b.icon_custom_emoji_id;
        }
        return formatButtonWithCustomEmoji(btnObj);
      });

    if (validButtons.length > 0) {
      // Chunk into rows of max 2 buttons
      const rows = [];
      for (let i = 0; i < validButtons.length; i += 2) {
        rows.push(validButtons.slice(i, i + 2));
      }
      replyMarkup = { inline_keyboard: rows };
    }
  }

  // Filter recipient chat IDs (use passed array or re-fetch with latest Supabase sync)
  const targetIds = Array.isArray(payload?.targetIds) && payload.targetIds.length > 0
    ? payload.targetIds
    : await getBroadcastTargetIds(targetAudience, testChatId);

  let sent = 0;
  let failed = 0;
  let blockedCount = 0;
  let deactivatedCount = 0;
  const errors = [];

  let cleanMessageText = messageText.trim().replaceAll('tesla-mini-app.vercel.app', 'tesla-mining.pages.dev');
  // Ensure every broadcast message starts with a high-CTR multi-emoji cluster (at least 2-3 vibrant emojis)
  // so Telegram mobile chat list snippet displays vibrant full-color emojis before truncation
  const leadingMatch = cleanMessageText.match(/^([\p{Extended_Pictographic}\u200d\ufe0f\s]+)/u);
  const leadingEmojis = leadingMatch ? (leadingMatch[1].match(/\p{Extended_Pictographic}/gu) || []) : [];

  if (leadingEmojis.length < 2) {
    const lower = cleanMessageText.toLowerCase();
    let hook = '🎁🔥🚀';
    if (lower.includes('payout') || lower.includes('withdraw') || lower.includes('cashout') || lower.includes('proof')) {
      hook = '🎉💸💎';
    } else if (lower.includes('surge') || lower.includes('hashrate') || lower.includes('power') || lower.includes('double') || lower.includes('2x')) {
      hook = '⚡💰👑';
    } else if (lower.includes('alert') || lower.includes('urgent') || lower.includes('ending') || lower.includes('stop')) {
      hook = '🚨💎🚀';
    } else if (lower.includes('support') || lower.includes('help')) {
      hook = '💬👨‍💻⚡';
    }

    if (leadingEmojis.length === 1) {
      // Replace the lone emoji so it displays a full high-converting 3-emoji cluster in mobile chat lists
      cleanMessageText = cleanMessageText.replace(/^[\p{Extended_Pictographic}\u200d\ufe0f\s]+/u, `${hook} `);
    } else {
      cleanMessageText = `${hook} ${cleanMessageText}`;
    }
  }

  const formattedMessage = formatTelegramHtml(cleanMessageText);

  const isTest = targetAudience === 'TEST_SINGLE';
  let signal = null;
  if (!isTest) {
    if (activeBroadcastAbortController) {
      activeBroadcastAbortController.abort();
    }
    activeBroadcastAbortController = new AbortController();
    signal = activeBroadcastAbortController.signal;
  }

  // High-Speed Pipelined Engine (28 msgs/sec steady rate with 12 continuous workers)
  const rawPhoto = (photoUrl || '').trim();
  const cleanPhoto = rawPhoto.startsWith('/')
    ? `${BOT_CONFIG.webAppUrl.replace(/\/$/, '')}${rawPhoto}`
    : rawPhoto;
  if (cleanPhoto && targetIds.length > 1 && !broadcastPhotoFileIdCache.has(cleanPhoto)) {
    try {
      const adminTarget = BOT_CONFIG.adminId || '6446145632';
      const warmup = await tgRequest('sendPhoto', {
        chat_id: adminTarget,
        photo: cleanPhoto,
        caption: '⚡ <i>Warming up broadcast cache...</i>',
        parse_mode: 'HTML',
      });
      if (warmup?.ok && Array.isArray(warmup?.result?.photo) && warmup.result.photo.length > 0) {
        const fid = warmup.result.photo[warmup.result.photo.length - 1].file_id;
        broadcastPhotoFileIdCache.set(cleanPhoto, fid);
        console.log('[Broadcast Speed Engine] Pre-cached Telegram photo file_id:', fid);
      }
    } catch (_) {}
  }

  const limiter = new BroadcastRateLimiter(30); // Maximum safe Telegram API throughput (30 msgs/sec)
  let currentIndex = 0;
  const CONCURRENT_WORKERS = 24;
  let lastProgressUpdate = Date.now();

  async function worker() {
    while (currentIndex < targetIds.length) {
      if (signal?.aborted) break;

      const idx = currentIndex++;
      if (idx >= targetIds.length) break;

      const chatId = targetIds[idx];

      let res = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        await limiter.acquire();
        if (signal?.aborted) break;

        res = await sendSingleBroadcast(chatId, formattedMessage, photoUrl, replyMarkup, messageEffectId);
        if (res && res.ok) break;

        if (res?.error_code === 429) {
          const wait = Number(res?.parameters?.retry_after) || 2;
          console.warn(`[Broadcast] 429 rate limit for ${chatId}, pausing ${wait}s (retry ${attempt + 1}/2)...`);
          limiter.pause(wait);
          await new Promise(r => setTimeout(r, wait * 1000));
          continue;
        }
        break;
      }
      if (signal?.aborted) break;

      if (res && res.ok) {
        sent++;
        const u = db.users[chatId];
        if (u) {
          u.hasStartedBot = true;
          u.botBlocked = false;
        }
      } else {
        failed++;
        if (res?.error_code === 429) {
          const wait = Number(res?.parameters?.retry_after) || 2;
          console.warn(`[Broadcast] 429 rate limit for ${chatId}, pausing queue ${wait}s...`);
          limiter.pause(wait);
        }

        const desc = res?.description || res?.error || 'Failed';
        if (errors.length < 5) errors.push(`Chat ${chatId}: ${desc}`);
        const u = db.users[chatId];
        const lowerDesc = desc.toLowerCase();
        if (res?.error_code === 403 || lowerDesc.includes('forbidden') || lowerDesc.includes('blocked')) {
          blockedCount++;
          if (u) {
            u.hasStartedBot = false;
            u.botBlocked = true;
          }
        } else if (lowerDesc.includes('deactivated') || lowerDesc.includes('chat not found') || res?.error_code === 400) {
          deactivatedCount++;
          if (u) {
            u.hasStartedBot = false;
          }
        }
      }

      const now = Date.now();
      if (now - lastProgressUpdate > 500 || sent % 25 === 0) {
        lastProgressUpdate = now;
        if (typeof payload?.onProgress === 'function') {
          try {
            payload.onProgress(sent, failed, targetIds.length);
          } catch {}
        }
      }
    }
  }

  const workers = [];
  for (let w = 0; w < CONCURRENT_WORKERS; w++) {
    workers.push(worker());
  }
  await Promise.all(workers);

  if (typeof payload?.onProgress === 'function') {
    try {
      payload.onProgress(sent, failed, targetIds.length);
    } catch {}
  }

  if (!isTest && activeBroadcastAbortController?.signal === signal) {
    activeBroadcastAbortController = null;
  }

  return {
    success: sent > 0 || targetIds.length === 0,
    total: targetIds.length,
    sent,
    failed,
    blockedCount,
    deactivatedCount,
    errors,
  };
}

/**
 * Dispatch an instant Telegram alert to the user when their deposit is credited
 */
export async function sendDepositNotification(chatId, amountUsd, powerGained, txHash, networkId) {
  try {
    const text = 
`🚀⚡💎 <b>DEPOSIT CONFIRMED!</b> 💰

⚡ <b>$${Number(amountUsd).toFixed(2)} USD</b> has been credited to your account!

• <b>Mining Power Added:</b> <code>+${Number(powerGained).toLocaleString()} GH/s</code>
• <b>Network:</b> <code>${networkId || 'CRYPTO'}</code>
• <b>Transaction ID:</b> <code>${txHash ? (txHash.length > 24 ? txHash.slice(0, 10) + '...' + txHash.slice(-8) : txHash) : 'On-Chain Verified'}</code>

🚀 <i>Your AI mining rigs have been accelerated! Keep mining daily.</i>`;

    const res = await tgRequest('sendMessage', {
      chat_id: chatId,
      text: formatTelegramHtml(text),
      parse_mode: 'HTML',
      message_effect_id: TELEGRAM_MESSAGE_EFFECTS.fire,
      reply_markup: {
        inline_keyboard: [
          [
            formatButtonWithCustomEmoji({
              text: 'Launch Tesla Mining App',
              web_app: { url: `${BOT_CONFIG.webAppUrl}?tgId=${chatId}` },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            })
          ],
          [
            formatButtonWithCustomEmoji({
              text: 'Official Payouts Proofs',
              url: BOT_CONFIG.payoutChannelUrl,
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['💸']
            })
          ]
        ]
      }
    });
    return res;
  } catch (err) {
    console.error('[Telegram Bot] Deposit notification error:', err.message);
    return null;
  }
}

/**
 * Dispatch an instant Telegram alert to the Admin Telegram ID whenever ANY deposit is credited
 */
export async function sendAdminDepositNotification({
  telegramId,
  fullName,
  username,
  amountUsd,
  cryptoAmount,
  cryptoSymbol,
  powerGained,
  instantBonus,
  newPower,
  newUsdBalance,
  totalDepositedUsd,
  withdrawalUnlocked,
  txHash,
  networkId,
  creditedItem,
  clientIp,
  userAgent,
  note,
}) {
  const adminId = BOT_CONFIG.adminId || db.settings?.adminTelegramId || process.env.ADMIN_TELEGRAM_ID || process.env.ADMIN_CHAT_ID || '6446145632';
  if (!adminId) return;

  const rawName = fullName || username || `Miner #${String(telegramId).slice(-4)}`;
  const userDisplayName = escapeHtml(rawName);
  const safeUsername = username ? escapeHtml(username) : '';
  const safeCreditedItem = escapeHtml(creditedItem || `+${Number(powerGained || 0).toLocaleString()} GH/s Power`);
  const safeNetwork = escapeHtml(networkId || 'CRYPTO');
  const safeTx = escapeHtml(txHash || 'Verified');
  const safeIp = escapeHtml(clientIp || 'On-Chain Watcher');
  const safeNote = note ? escapeHtml(note) : '';
  const now = new Date();
  const timeUtc = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const timeIst = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
  const cryptoLine = cryptoAmount ? ` (${Number(cryptoAmount)} ${escapeHtml(cryptoSymbol || '')})` : '';
  const safeUa = userAgent ? escapeHtml(userAgent.length > 70 ? userAgent.slice(0, 70) + '...' : userAgent) : null;

  const withdrawalStatusText = withdrawalUnlocked ? 'UNLOCKED ✅' : 'Locked (Under $3.00)';

  const text = 
`🚀⚡💰 <b>DEPOSIT CONFIRMED & CREDITED!</b> 💎

👤 <b>User:</b> ${userDisplayName} (<code>${telegramId}</code>)
${safeUsername ? `🔗 <b>Username:</b> @${safeUsername}\n` : ''}💵 <b>Amount Credited:</b> <b>$${Number(amountUsd || 0).toFixed(2)} USD</b>${cryptoLine}
⚡ <b>What Was Added:</b> ${safeCreditedItem}${instantBonus > 0 ? ` + <b>$${Number(instantBonus).toFixed(2)} Cashback</b>` : ''}
📊 <b>Account Totals:</b> Power: <code>${Number(newPower || 0).toLocaleString()} GH/s</code> | Bal: <code>$${Number(newUsdBalance || 0).toFixed(4)}</code> | Dep: <code>$${Number(totalDepositedUsd || 0).toFixed(2)}</code>
🔓 <b>Withdrawals:</b> ${withdrawalStatusText}
🌐 <b>Chain / Network:</b> <code>${safeNetwork}</code>
📜 <b>Full TX Hash:</b> <code>${safeTx}</code>
🕒 <b>Time:</b> <code>${timeIst} IST</code> (<code>${timeUtc}</code>)
🌍 <b>IP / Source:</b> <code>${safeIp}</code>${safeUa ? `\n📱 <b>Device / UA:</b> <code>${safeUa}</code>` : ''}
${safeNote ? `📝 <b>Note:</b> ${safeNote}\n` : ''}✅ <i>Supabase & live cache synced in real-time.</i>`;

  const formattedHtml = formatTelegramHtml(text);

  try {
    const res = await tgRequest('sendMessage', {
      chat_id: String(adminId),
      text: formattedHtml,
      parse_mode: 'HTML',
      message_effect_id: TELEGRAM_MESSAGE_EFFECTS.fire,
      reply_markup: {
        inline_keyboard: [
          [
            formatButtonWithCustomEmoji({
              text: 'Open Admin Panel',
              web_app: { url: `${BOT_CONFIG.webAppUrl}?admin=1` },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            }),
            formatButtonWithCustomEmoji({
              text: 'Live Proofs Channel',
              url: BOT_CONFIG.payoutChannelUrl,
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['💎']
            })
          ]
        ]
      }
    });

    if (!res || !res.ok) {
      console.warn(`[Telegram Bot] Admin deposit alert HTML failed (${res?.description}), falling back to plain text...`);
      const plainText = 
`🔔 DEPOSIT CONFIRMED & CREDITED! 💰

👤 User: ${rawName} (${telegramId})
${username ? `🔗 Username: @${username}\n` : ''}💵 Amount: $${Number(amountUsd || 0).toFixed(2)} USD${cryptoLine}
⚡ Added: ${creditedItem || `+${Number(powerGained || 0).toLocaleString()} GH/s Power`}
📊 Account Totals: Power: ${Number(newPower || 0).toLocaleString()} GH/s | Bal: $${Number(newUsdBalance || 0).toFixed(4)} | Dep: $${Number(totalDepositedUsd || 0).toFixed(2)}
🔓 Withdrawals: ${withdrawalUnlocked ? 'UNLOCKED ✅' : 'Locked (Under $3.00)'}
🌐 Network: ${networkId || 'CRYPTO'}
📜 TX: ${txHash || 'Verified'}
🕒 Time: ${timeIst} IST (${timeUtc})
🌍 Source: ${clientIp || 'On-Chain Watcher'}
${note ? `📝 Note: ${note}\n` : ''}Live ledger updated.`;

      const plainRes = await tgRequest('sendMessage', {
        chat_id: String(adminId),
        text: plainText,
      });
      console.log(`[Telegram Bot] Plain-text admin alert sent to ${adminId}: ${plainRes?.ok ? 'OK' : plainRes?.description}`);
      return plainRes;
    }

    console.log(`[Telegram Bot] Admin deposit alert sent to ${adminId}: ${res?.ok ? 'OK' : res?.description}`);
    return res;
  } catch (err) {
    console.error('[Telegram Bot] Admin deposit alert error:', err.message);
    try {
      const fallbackRes = await tgRequest('sendMessage', {
        chat_id: String(adminId),
        text: `🔔 DEPOSIT ALERT: User ${telegramId} deposited $${Number(amountUsd || 0).toFixed(2)} USD (${networkId || 'CRYPTO'}). Check Admin Panel.`,
      });
      return fallbackRes;
    } catch (_) {}
    return null;
  }
}

/**
 * Dispatch an instant Telegram alert to the Admin Telegram ID whenever a user submits a Referral Rush claim request
 */
export async function sendAdminCampaignClaimNotification({
  payoutId,
  userId,
  username,
  milestoneTarget,
  validReferralsCount,
  rewardGram,
  payoutMethod,
  walletAddress,
  submittedAt,
}) {
  const adminId = BOT_CONFIG.adminId || db.settings?.adminTelegramId || process.env.ADMIN_TELEGRAM_ID || process.env.ADMIN_CHAT_ID || '6446145632';
  if (!adminId) return;

  const safeUser = escapeHtml(username || `Miner #${String(userId).slice(-4)}`);
  const safeMethod = escapeHtml(payoutMethod === 'USDT_BEP20' ? 'USDT (BEP20 / BSC)' : 'GRAM Wallet');
  const safeWallet = escapeHtml(walletAddress || '');
  const now = new Date(submittedAt || Date.now());
  const timeIst = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });

  const text =
`🔥🏆💎 <b>NEW REFERRAL RUSH CLAIM REQUEST!</b> ⚡

👤 <b>User:</b> ${safeUser} (<code>${userId}</code>)
🎯 <b>Milestone:</b> <b>${milestoneTarget} Valid Referrals</b> (${validReferralsCount} verified)
💰 <b>Reward Requested:</b> <b>${Number(rewardGram || 0).toFixed(2)} GRAM</b>
🌐 <b>Payout Method:</b> <code>${safeMethod}</code>
💼 <b>Wallet Address:</b> <code>${safeWallet}</code>
🆔 <b>Request ID:</b> <code>${escapeHtml(payoutId || '')}</code>
🕒 <b>Time:</b> <code>${timeIst} IST</code>

⏳ <i>Status: Pending Review — Open Referral Campaign Payouts in Admin Panel to Approve &amp; Pay.</i>`;

  try {
    const res = await tgRequest('sendMessage', {
      chat_id: String(adminId),
      text: formatTelegramHtml(text),
      parse_mode: 'HTML',
      message_effect_id: TELEGRAM_MESSAGE_EFFECTS.fire,
      reply_markup: {
        inline_keyboard: [
          [
            formatButtonWithCustomEmoji({
              text: 'Review Campaign Payouts',
              web_app: { url: `${BOT_CONFIG.webAppUrl}/admin?tab=referral-campaign` },
              icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
            })
          ]
        ]
      }
    });
    if (!res || !res.ok) {
      await tgRequest('sendMessage', {
        chat_id: String(adminId),
        text: `🔥 NEW REFERRAL RUSH CLAIM: User ${userId} (${username || 'Miner'}) requested ${Number(rewardGram || 0).toFixed(2)} GRAM (${milestoneTarget} refs) via ${payoutMethod} -> ${walletAddress}`,
      });
    }
    return res;
  } catch (err) {
    console.error('[Telegram Bot] Admin campaign claim alert error:', err?.message);
  }
}

let sessionAlertCachedFileId = null;
// Tesla AI Mining themed image — uploaded directly to Telegram (permanent file_id, never expires)
const SESSION_ALERT_PHOTO = 'AgACAgUAAxkDAAEECnNq6HtI1PIJXdG8E8398D7oRkEnzwACXRRrG_bDQVfp5JuG6mkP7AEAAwIAA3kAAz0E';
const SESSION_ALERT_CAPTION = 
`⚠️ <b>MINING SESSION EXPIRED</b> 🔋⏸️

Your 6-hour mining cycle has finished!

💰 <b>Mined tokens are waiting to be claimed!</b>
⚡️ Tap <b>CLAIM</b> to harvest your earnings.
🚀 Tap <b>START (6h)</b> to begin your next 6-hour cycle at 100% speed!

👉 <b>Claim tokens & restart miner:</b>`;

export function getSessionAlertKeyboard(telegramId) {
  const base = BOT_CONFIG.webAppUrl || 'https://tesla-mining.pages.dev';
  const claimUrl = `${base}?v=2.2&tgId=${telegramId}&mode=mine`;
  const statsUrl = `${base}?v=2.2&tgId=${telegramId}&mode=stats`;

  // Always use web_app: { url } so Telegram opens the Mini App natively inside the bot, NOT in an external browser!
  return {
    inline_keyboard: [
      [
        formatButtonWithCustomEmoji({
          text: 'Claim & Restart Miner (6h) ➔',
          web_app: { url: claimUrl },
          icon_custom_emoji_id: BUTTON_EMOJI_MAP['⚡']
        })
      ],
      [
        formatButtonWithCustomEmoji({
          text: 'View My Hashrate',
          web_app: { url: statsUrl },
          icon_custom_emoji_id: BUTTON_EMOJI_MAP['📈']
        })
      ]
    ]
  };
}

let isCheckingExpiredSessions = false;
// In-process memory guard to strictly prevent duplicate alerts across ticks
const recentAlertsSent = new Map(); // tgId -> { expiresAt, sentAt }

/**
 * Atomic Supabase lock: Attempt to claim a session alert slot for this user+expiry.
 * Returns true if THIS process won the lock (i.e., no other instance already sent it).
 * Uses the settings table with a unique key to act as a distributed mutex.
 */
async function claimSessionAlertLock(telegramId, expiresAt) {
  if (!isSupabaseConfigured() || !supabase) return true; // fallback: allow (rely on local guards)
  try {
    const lockKey = `session_alert_${telegramId}_${expiresAt}`;
    // Try to insert a lock row; if it already exists, another instance already claimed it
    const { data, error } = await supabase
      .from('tasks')
      .upsert(
        { id: lockKey, title: 'SESSION_ALERT_LOCK', reward: '0', type: JSON.stringify({ sentAt: Date.now(), telegramId, expiresAt }), target: 0 },
        { onConflict: 'id', ignoreDuplicates: true }
      )
      .select();
    
    if (error) {
      // If unique constraint violation, another instance already claimed this
      if (error.code === '23505') return false;
      console.warn('[Session Alert Lock] Supabase lock check error:', error.message);
      return true; // fallback: allow (rely on local guards)
    }
    return true;
  } catch (err) {
    console.warn('[Session Alert Lock] Lock claim error:', err.message);
    return true; // fallback: allow
  }
}

/**
 * Check if a session alert was already sent via Supabase (cross-instance check).
 * Returns true if already sent (should skip).
 */
async function wasSessionAlertAlreadySent(telegramId, expiresAt) {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const lockKey = `session_alert_${telegramId}_${expiresAt}`;
    const { data, error } = await supabase
      .from('tasks').select('type').eq('id', lockKey)
      .maybeSingle();
    
    if (data && data.type) return true; // Already sent by another instance
    return false;
  } catch (err) {
    return false; // On error, rely on local guards
  }
}

/**
 * Mark a session alert as sent in Supabase (cross-instance persistence).
 */
async function markSessionAlertSent(telegramId, expiresAt) {
  if (!isSupabaseConfigured() || !supabase) return;
  try {
    const lockKey = `session_alert_${telegramId}_${expiresAt}`;
    await supabase
      .from('tasks')
      .upsert(
        { id: lockKey, title: 'SESSION_ALERT_LOCK', reward: '0', type: JSON.stringify({ sentAt: Date.now(), telegramId, expiresAt }), target: 0 },
        { onConflict: 'id' }
      );
  } catch (err) {
    console.warn('[Session Alert Lock] Mark sent error:', err.message);
  }
}

/**
 * Dispatch 6-hour session expiration alert to a single user
 */
export async function sendSessionExpiryAlertToUser(telegramId) {
  try {
    const photoPayload = sessionAlertCachedFileId || SESSION_ALERT_PHOTO;
    const replyMarkup = getSessionAlertKeyboard(telegramId);

    let res = await tgRequest('sendPhoto', {
      chat_id: telegramId,
      photo: photoPayload,
      caption: SESSION_ALERT_CAPTION,
      parse_mode: 'HTML',
      reply_markup: replyMarkup,
    });

    if (res?.ok && !sessionAlertCachedFileId && Array.isArray(res?.result?.photo) && res.result.photo.length > 0) {
      sessionAlertCachedFileId = res.result.photo[res.result.photo.length - 1].file_id;
    }

    if (!res || !res.ok) {
      if (res?.error_code === 403) {
        if (db.users[telegramId]) db.users[telegramId].botBlocked = true;
        return { ok: false, error: 'User blocked bot' };
      }
      res = await tgRequest('sendMessage', {
        chat_id: telegramId,
        text: SESSION_ALERT_CAPTION,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      });
    }

    return res;
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Background Engine: Detects when a user's 6-hour mining session ends,
 * and delivers the session-expired alert individually to THAT user via the bot.
 * 
 * Strict Multi-Layer Anti-Duplicate & Anti-Spam Guards:
 * 1. In-Process Memory Cache: recentAlertsSent prevents duplicate sends within the process.
 * 2. Persistent Registry: db.sessionAlertsSent stores sent records permanently in database.json.
 * 3. User Property Guard: user.sessionExpiryAlertSentFor and user.lastSessionAlertSentAt.
 * 4. Narrow Freshness Window: ONLY fires if session expired within the last 5 minutes.
 * 5. 5.5-Hour Cooldown: No user can receive more than 1 alert per 5.5 hours under any condition.
 * 6. Synchronous Persistence: Writes to disk immediately so no restart can re-trigger.
 */
export async function checkAndNotifyExpiredSessions() {
  if (isCheckingExpiredSessions) return;
  if (db.settings?.sessionExpiryNotifications === false) return;

  isCheckingExpiredSessions = true;

  try {
    if (!db || !db.users) return;
    if (!db.sessionAlertsSent) db.sessionAlertsSent = {};
    const now = Date.now();

    const candidateIds = [];

    for (const [id, user] of Object.entries(db.users)) {
      if (!user || user.botBlocked) continue;
      if (!/^\d{6,12}$/.test(String(id))) continue;

      const expiresAt = Number(user.agentExpiresAt) || 0;
      if (!expiresAt) continue;

      // Guard 1: Must be currently expired
      if (now < expiresAt) continue;

      // Guard 2: Narrow Freshness Window (only expired in the last 5 minutes, never historical)
      const elapsedSinceExpiry = now - expiresAt;
      if (elapsedSinceExpiry < 0 || elapsedSinceExpiry > 5 * 60 * 1000) continue;

      // Guard 3: In-Process Memory Check
      const memAlert = recentAlertsSent.get(String(id));
      if (memAlert) {
        if (Number(memAlert.expiresAt) === expiresAt) continue;
        if ((now - Number(memAlert.sentAt)) < 5.5 * 3600 * 1000) continue;
      }

      // Guard 4: Persistent Registry Check in database.json
      const dbAlert = db.sessionAlertsSent[String(id)];
      if (dbAlert) {
        if (Number(dbAlert.expiresAt) === expiresAt) continue;
        if (Number(dbAlert.sentAt) && (now - Number(dbAlert.sentAt)) < 5.5 * 3600 * 1000) continue;
      }

      // Guard 5: User-level properties
      if (user.sessionExpiryAlertSentFor && Number(user.sessionExpiryAlertSentFor) === expiresAt) continue;
      if (user.lastSessionAlertSentAt && (now - Number(user.lastSessionAlertSentAt)) < 5.5 * 3600 * 1000) continue;

      // Guard 6: Skip if user has already restarted mining
      if (user.isAgentActive && expiresAt > now) continue;

      candidateIds.push(id);
      if (candidateIds.length >= 10) break;
    }

    if (candidateIds.length === 0) return;

    for (const tgId of candidateIds) {
      const user = db.users[tgId];
      if (!user) continue;

      const expiresAt = Number(user.agentExpiresAt) || 0;
      if (!expiresAt || now < expiresAt) continue;

      // Double-check guards immediately before dispatching
      if (recentAlertsSent.has(String(tgId)) && recentAlertsSent.get(String(tgId)).expiresAt === expiresAt) continue;
      if (db.sessionAlertsSent[String(tgId)] && Number(db.sessionAlertsSent[String(tgId)].expiresAt) === expiresAt) continue;
      if (user.sessionExpiryAlertSentFor && Number(user.sessionExpiryAlertSentFor) === expiresAt) continue;

      // CRITICAL: Cross-instance Supabase deduplication check
      // If another Render container already sent this alert, skip immediately
      const alreadySent = await wasSessionAlertAlreadySent(tgId, expiresAt);
      if (alreadySent) {
        // Mark local guards too so we never check Supabase again for this
        recentAlertsSent.set(String(tgId), { expiresAt, sentAt: Date.now() });
        db.sessionAlertsSent[String(tgId)] = { expiresAt, sentAt: Date.now() };
        user.sessionExpiryAlertSentFor = expiresAt;
        user.lastSessionAlertSentAt = Date.now();
        console.log(`[Session Alert Engine] Skipped ${tgId} — already sent by another instance (Supabase lock)`);
        continue;
      }

      // Pre-mark ALL guards BEFORE sending (local + Supabase)
      recentAlertsSent.set(String(tgId), { expiresAt, sentAt: now });
      db.sessionAlertsSent[String(tgId)] = { expiresAt, sentAt: now };
      user.sessionExpiryAlertSentFor = expiresAt;
      user.lastSessionAlertSentAt = now;

      // Mark in Supabase BEFORE sending to prevent any other container from sending
      await markSessionAlertSent(tgId, expiresAt);

      try {
        const res = await sendSessionExpiryAlertToUser(tgId);
        if (res?.ok) {
          console.log(`[Session Alert Engine] Delivered single 6h session expired notification to miner ${tgId}`);
        } else {
          console.warn(`[Session Alert Engine] Delivery status for ${tgId}:`, res?.description || res?.error);
        }
      } catch (err) {
        console.error(`[Session Alert Engine] Failed delivery to ${tgId}:`, err.message);
      }

      // Safe precaution delay between individual user notifications
      await new Promise(r => setTimeout(r, 200));
    }

    // Synchronously persist database.json immediately so no process restart can re-alert
    try {
      const DB_PATH = path.join(__dirname, 'data', 'database.json');
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    } catch (_) {}
    saveDb();
  } catch (err) {
    console.error('[Session Alert Engine] Background check error:', err.message);
  } finally {
    isCheckingExpiredSessions = false;
  }
}


