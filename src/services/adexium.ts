/**
 * Auto Ad Monetization Engine (Adexium FORCED Primary + MiniAds/Empire Backup)
 * Handles:
 * 1. Dynamic Adexium SDK loading & fresh Telegram initData hydration before every bid
 * 2. Clearing Adexium afV2 showStates + rewardTimes + localStorage throttle caps
 * 3. Proper widget.off() listener cleanup (SDK's on() returns undefined!)
 * 4. Deadlock-safe active-ad locking with safety timeout
 * 5. Startup ad (2.5s after boot, Adexium ONLY) + periodic ad every 2 minutes (Adexium first, Empire fallback)
 */

import { showMiniAdsAd } from './miniAds';

export const ADEXIUM_WID = '4c49bf4b-afe1-4218-9981-fe9c73ecdc68';
const ADEXIUM_SDK_URL = 'https://cdn.tgads.space/assets/js/adexium-widget.min.js';
const STARTUP_DELAY_MS = 2500;
const TWO_MINUTES_MS = 2 * 60 * 1000;
const SAFETY_UNLOCK_MS = 60000;

let lastAdShownAt = 0;
let appOpenedAt = 0;
let isAdCurrentlyShowing = false;
let isSchedulerStarted = false;
let safetyUnlockTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Clear Adexium client throttle caps (localStorage + afV2 showStates & rewardTimes)
 */
export function clearAdexiumCaps(widget?: any) {
  if (typeof window === 'undefined') return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('tg-ads-co') || k.startsWith('tgads'))) {
        localStorage.removeItem(k);
      }
    }
  } catch (_) {}

  if (widget) {
    try {
      const wid = widget.user?.wid || ADEXIUM_WID;
      widget.afV2?.clearShowState?.(wid);
      widget.afV2?.rewardTimes?.delete?.(wid);
    } catch (_) {}
  }
}

/**
 * Ensure Telegram WebView platform context & signed initData are available for Adexium SDK
 */
export function syncTelegramContextForAdexium() {
  if (typeof window === 'undefined') return;
  const tg = (window as any).Telegram;
  if (!tg?.WebApp) return;

  const platform = tg.WebApp.platform || 'android';
  if (!tg.WebView) {
    tg.WebView = { initParams: { tgWebAppPlatform: platform } };
  } else if (!tg.WebView.initParams) {
    tg.WebView.initParams = { tgWebAppPlatform: platform };
  }

  if (tg.WebApp.initData) {
    try {
      sessionStorage.setItem(
        '__telegram__initParams',
        JSON.stringify({
          tgWebAppData: tg.WebApp.initData,
          tgWebAppPlatform: platform,
          tgWebAppVersion: tg.WebApp.version || '8.0',
        })
      );
    } catch (_) {}
  }
}

/**
 * Ensure Adexium SDK script is loaded (retries dynamically if blocked/slow on initial page load)
 */
async function ensureAdexiumSdkLoaded(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (typeof (window as any).AdexiumWidget !== 'undefined') return true;

  await new Promise<void>((resolve) => {
    const existing = document.querySelector(
      'script[src*="adexium-widget"]'
    ) as HTMLScriptElement | null;

    if (existing && typeof (window as any).AdexiumWidget !== 'undefined') {
      resolve();
      return;
    }

    const timer = setTimeout(resolve, 6000);
    const script = existing || document.createElement('script');
    if (!existing) {
      script.src = ADEXIUM_SDK_URL;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
    script.addEventListener('error', () => { clearTimeout(timer); resolve(); }, { once: true });
  });

  return typeof (window as any).AdexiumWidget !== 'undefined';
}

/**
 * Get or initialize the Adexium Widget instance and refresh its Telegram session context
 */
export function getAdexiumWidget(): any {
  if (typeof window === 'undefined') return null;

  syncTelegramContextForAdexium();
  let widget = (window as any).adexiumWidget;
  if (!widget && typeof (window as any).AdexiumWidget !== 'undefined') {
    clearAdexiumCaps();
    widget = new (window as any).AdexiumWidget({
      wid: ADEXIUM_WID,
      adFormat: 'interstitial',
      adImpressionIntervalInSeconds: 0,
      firstAdImpressionIntervalInSeconds: 0,
      debug: false,
    });
    (window as any).adexiumWidget = widget;
  }

  // Always refresh Telegram user/initData so early DOMContentLoaded init never stays stale
  if (widget) {
    try {
      if (typeof widget.initTelegram === 'function') {
        const tgInitData = (window as any).Telegram?.WebApp?.initData;
        if (!widget.user?.telegramId || (!widget.user?.initData && tgInitData)) {
          widget.initTelegram();
        }
      }
    } catch (_) {}
    clearAdexiumCaps(widget);
  }

  return widget;
}

/**
 * Async version that also dynamically loads Adexium SDK if missing
 */
export async function ensureAdexiumWidget(): Promise<any> {
  let widget = getAdexiumWidget();
  if (widget) return widget;
  const loaded = await ensureAdexiumSdkLoaded();
  if (!loaded) return null;
  return getAdexiumWidget();
}

/**
 * Force Adexium bid request across multiple formats with full DSP timeouts (SDK timeout is 15s)
 */
export async function requestAdexiumBid(
  widget: any,
  attempts: Array<{ format: 'interstitial' | 'video'; motivated: boolean; timeoutMs: number }>
): Promise<{ ads: any[]; format: 'interstitial' | 'video' } | null> {
  if (!widget || typeof widget.requestAd !== 'function') return null;

  for (const attempt of attempts) {
    try {
      clearAdexiumCaps(widget);
      const reqPromise = widget.requestAd(attempt.format, attempt.motivated);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('ADEXIUM_TIMEOUT')), attempt.timeoutMs)
      );
      const res: any = await Promise.race([reqPromise, timeoutPromise]);
      if (Array.isArray(res) && res.length > 0) {
        return { ads: res, format: attempt.format };
      }
    } catch (e) {
      console.warn(`[Adexium] ${attempt.format} (motivated=${attempt.motivated}) no-fill/timeout:`, e);
    }
  }
  return null;
}

function releaseActiveLock(widget?: any) {
  isAdCurrentlyShowing = false;
  (window as any).__adexiumActiveAd = false;
  if (safetyUnlockTimer) {
    clearTimeout(safetyUnlockTimer);
    safetyUnlockTimer = null;
  }
  clearAdexiumCaps(widget);
}

/**
 * Attempt to show an Adexium ad FIRST (forced across formats), then fall back to Empire (MiniAds).
 * Never shows Empire during the first 2 minutes of app login/startup.
 */
export async function showAutoAdexiumAd(isStartup = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // STRICT RULE: Never show ads on Admin Panel
  try {
    const loc = window.location;
    const isPathAdmin = loc.pathname?.toLowerCase().includes('admin');
    const isHashAdmin = loc.hash?.toLowerCase().includes('admin');
    const isSearchAdmin = loc.search?.toLowerCase().includes('admin');
    const isAdminActive = (window as any).__isAdminOpen || !!document.querySelector('[data-admin-panel="true"]');
    if (isPathAdmin || isHashAdmin || isSearchAdmin || isAdminActive) {
      return false;
    }
  } catch (_) {}

  if (typeof document !== 'undefined' && document.hidden) return false;
  if (isAdCurrentlyShowing || (window as any).__adexiumActiveAd) return false;

  const now = Date.now();
  if (!isStartup && lastAdShownAt > 0 && (now - lastAdShownAt) < TWO_MINUTES_MS) {
    return false;
  }

  // 1. FORCE ADEXIUM FIRST (dynamic SDK load + fresh initData + multi-format full timeouts)
  const widget = await ensureAdexiumWidget();
  if (widget && typeof widget.requestAd === 'function') {
    const bid = await requestAdexiumBid(widget, [
      { format: 'interstitial', motivated: false, timeoutMs: 12000 },
      { format: 'video', motivated: false, timeoutMs: 12000 },
      { format: 'interstitial', motivated: true, timeoutMs: 10000 },
      { format: 'video', motivated: true, timeoutMs: 10000 },
    ]);

    if (bid && bid.ads.length > 0) {
      isAdCurrentlyShowing = true;
      (window as any).__adexiumActiveAd = true;
      lastAdShownAt = Date.now();

      const cleanup = () => {
        lastAdShownAt = Date.now();
        try {
          widget.off?.('adClosed', cleanup);
          widget.off?.('adPlaybackCompleted', cleanup);
        } catch (_) {}
        releaseActiveLock(widget);
      };

      // Safety unlock in case the SDK never emits adClosed
      safetyUnlockTimer = setTimeout(cleanup, SAFETY_UNLOCK_MS);

      try {
        widget.on('adClosed', cleanup);
        widget.on('adPlaybackCompleted', cleanup);
        widget.displayAd(bid.ads, bid.format || bid.ads[0].adFormat || 'interstitial');
        return true;
      } catch (err) {
        console.warn('[Adexium] displayAd error:', err);
        cleanup();
      }
    }
  }

  // 2. Fallback to Empire (MiniAds) ONLY after all Adexium attempts fail (never during login/startup)
  if (!isStartup && (!appOpenedAt || Date.now() - appOpenedAt >= TWO_MINUTES_MS)) {
    try {
      console.warn('[AutoAd] Adexium unavailable/no-fill across all formats, falling back to Empire (MiniAds)');
      isAdCurrentlyShowing = true;
      (window as any).__adexiumActiveAd = true;
      const miniResult = await showMiniAdsAd(45000);
      releaseActiveLock(widget);
      if (miniResult.shown) {
        lastAdShownAt = Date.now();
        return true;
      }
    } catch (_) {
      releaseActiveLock(widget);
    }
  }

  return false;
}

/**
 * Start the automated Ad scheduler:
 * - 1x Adexium startup ad after 2.5s (Empire/MiniAds stays blocked for the first 2 minutes)
 * - 1x Recurring ad every 2 minutes thereafter (Adexium forced first, then Empire fallback)
 */
export function initAdexiumAutoScheduler() {
  if (isSchedulerStarted || typeof window === 'undefined') return;
  isSchedulerStarted = true;
  appOpenedAt = Date.now();

  setTimeout(() => {
    showAutoAdexiumAd(true).catch(() => {});
  }, STARTUP_DELAY_MS);

  setInterval(() => {
    const now = Date.now();
    if (!lastAdShownAt) {
      showAutoAdexiumAd(true).catch(() => {});
    } else if ((now - lastAdShownAt) >= TWO_MINUTES_MS) {
      showAutoAdexiumAd(false).catch(() => {});
    }
  }, 15000);
}
