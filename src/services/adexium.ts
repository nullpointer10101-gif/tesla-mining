/**
 * Auto Ad Monetization Engine (Adexium Primary + MiniAds Backup)
 * Handles:
 * 1. Startup ad (fires 2.5s after app loads, retries if no-fill until 1st ad shows)
 * 2. Periodic ad every 2 minutes (120 seconds)
 * 3. Anti-spam guardrails (cooldown checks, active lock, visibility check, MiniAds fallback on Adexium no-fill)
 */

import { getOrInitMiniAds, showMiniAdsAd } from './miniAds';

const ADEXIUM_WID = '4c49bf4b-afe1-4218-9981-fe9c73ecdc68';
const STARTUP_DELAY_MS = 2500; // 2.5s delay so app boots smoothly then shows 1st Adexium ad
const TWO_MINUTES_MS = 2 * 60 * 1000;

let lastAdShownAt = 0;
let appOpenedAt = 0;
let isAdCurrentlyShowing = false;
let isSchedulerStarted = false;

/**
 * Clear Adexium client throttle caps to maximize fill rate
 */
function clearAdexiumCaps() {
  if (typeof window === 'undefined') return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('tg-ads-co') || k.startsWith('tgads'))) {
        localStorage.removeItem(k);
      }
    }
  } catch (_) { }
}

/**
 * Get or initialize the Adexium Widget instance
 */
export function getAdexiumWidget() {
  if (typeof window === 'undefined') return null;

  let widget = (window as any).adexiumWidget;
  if (!widget && typeof (window as any).AdexiumWidget !== 'undefined') {
    if ((window as any).Telegram?.WebApp) {
      const platform = (window as any).Telegram.WebApp.platform || 'android';
      if (!(window as any).Telegram?.WebView) {
        (window as any).Telegram.WebView = {
          initParams: { tgWebAppPlatform: platform },
        };
      } else if (!(window as any).Telegram.WebView.initParams) {
        (window as any).Telegram.WebView.initParams = { tgWebAppPlatform: platform };
      }
      if ((window as any).Telegram.WebApp.initData) {
        try {
          sessionStorage.setItem('__telegram__initParams', JSON.stringify({
            tgWebAppData: (window as any).Telegram.WebApp.initData,
            tgWebAppPlatform: platform,
            tgWebAppVersion: (window as any).Telegram.WebApp.version || '8.0'
          }));
        } catch (_) { }
      }
    }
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
  return widget;
}

/**
 * Attempt to show an Adexium interstitial or video ad with anti-spam protections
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
      console.log('[Adexium] Ad permanently suppressed on Tesla Admin Panel.');
      return false;
    }
  } catch (e) { }

  // Anti-Spam Check 1: Do not show if document is hidden / backgrounded
  if (typeof document !== 'undefined' && document.hidden) {
    return false;
  }

  // Anti-Spam Check 2: Do not trigger if an ad is already actively showing
  if (isAdCurrentlyShowing || (window as any).__adexiumActiveAd) {
    return false;
  }

  // Anti-Spam Check 3: Check 2-minute cooldown between ads (unless it's the startup ad)
  const now = Date.now();
  if (!isStartup && lastAdShownAt > 0 && (now - lastAdShownAt) < TWO_MINUTES_MS) {
    return false;
  }

  // 1. Try Adexium FIRST
  const widget = getAdexiumWidget();
  if (widget && typeof widget.requestAd === 'function') {
    try {
      if (widget.afV2?.clearShowState) {
        widget.afV2.clearShowState(widget.user?.wid);
      }
    } catch (_) { }

    try {
      let ads: any = null;
      let chosenFormat = 'interstitial';

      // Attempt 1: Standard Interstitial (give DSPs 8s to respond)
      try {
        const p1 = widget.requestAd('interstitial', false);
        const t1 = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 8000));
        const res1 = await Promise.race([p1, t1]);
        if (Array.isArray(res1) && res1.length > 0) {
          ads = res1;
          chosenFormat = 'interstitial';
        }
      } catch (_) { }

      // Attempt 2: If no interstitial, clear showState and try Video
      if (!ads || ads.length === 0) {
        try {
          if (widget.afV2?.clearShowState) {
            widget.afV2.clearShowState(widget.user?.wid);
          }
          const p2 = widget.requestAd('video', false);
          const t2 = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 8000));
          const res2 = await Promise.race([p2, t2]);
          if (Array.isArray(res2) && res2.length > 0) {
            ads = res2;
            chosenFormat = 'video';
          }
        } catch (_) {}
      }

      if (ads && Array.isArray(ads) && ads.length > 0) {
        isAdCurrentlyShowing = true;
        (window as any).__adexiumActiveAd = true;
        lastAdShownAt = Date.now();

        const cleanup = () => {
          isAdCurrentlyShowing = false;
          (window as any).__adexiumActiveAd = false;
          lastAdShownAt = Date.now();
          try { widget.afV2?.clearShowState(widget.user?.wid); } catch (_) {}
          if (typeof unsubClosed === 'function') unsubClosed();
          if (typeof unsubComplete === 'function') unsubComplete();
        };

        const unsubClosed = widget.on('adClosed', cleanup);
        const unsubComplete = widget.on('adPlaybackCompleted', cleanup);

        widget.displayAd(ads, chosenFormat || ads[0].adFormat || 'interstitial');
        return true;
      }
    } catch (err) {
      isAdCurrentlyShowing = false;
      (window as any).__adexiumActiveAd = false;
      try { widget.afV2?.clearShowState(widget.user?.wid); } catch (_) {}
    }
  }

  // 2. Fallback to MiniAds (Mini Empire) if Adexium has no-fill / unavailable (never during login/startup)
  if (!isStartup && (!appOpenedAt || Date.now() - appOpenedAt >= TWO_MINUTES_MS)) {
    try {
      console.warn('[AutoAd] Adexium unavailable/no-fill, falling back to MiniAds');
      isAdCurrentlyShowing = true;
      (window as any).__adexiumActiveAd = true;
      const miniResult = await showMiniAdsAd(45000);
      isAdCurrentlyShowing = false;
      (window as any).__adexiumActiveAd = false;
      if (miniResult.shown) {
        lastAdShownAt = Date.now();
        return true;
      }
    } catch (_) {
      isAdCurrentlyShowing = false;
      (window as any).__adexiumActiveAd = false;
    }
  }

  return false;
}

/**
 * Start the automated Ad scheduler:
 * - 1x Adexium startup ad after 2.5s (Empire/MiniAds stays blocked for the first 2 minutes)
 * - 1x Recurring ad every 2 minutes thereafter
 */
export function initAdexiumAutoScheduler() {
  if (isSchedulerStarted || typeof window === 'undefined') return;
  isSchedulerStarted = true;
  appOpenedAt = Date.now();

  // 1. Startup Adexium ad after 2.5 seconds (Empire fallback is blocked during login/startup)
  setTimeout(() => {
    showAutoAdexiumAd(true).catch(() => { });
  }, STARTUP_DELAY_MS);

  // 2. Periodic ad timer: retries Adexium startup if 1st ad hasn't shown, then triggers every 2 minutes
  setInterval(() => {
    const now = Date.now();
    if (!lastAdShownAt) {
      showAutoAdexiumAd(true).catch(() => { });
    } else if ((now - lastAdShownAt) >= TWO_MINUTES_MS) {
      showAutoAdexiumAd(false).catch(() => { });
    }
  }, 15000);
}

