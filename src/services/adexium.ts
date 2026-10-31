/**
 * Adexium Ad Monetization Engine
 * Handles:
 * 1. Startup ad (fires 4s after app loads)
 * 2. Periodic ad every 2 minutes (120 seconds)
 * 3. Anti-spam guardrails (cooldown checks, active lock, visibility check, silent fallback on no-fill)
 */

const ADEXIUM_WID = '4c49bf4b-afe1-4218-9981-fe9c73ecdc68';
const TWO_MINUTES_MS = 2 * 60 * 1000;
const STARTUP_DELAY_MS = 4000; // 4s delay so app boots smoothly

let lastAdShownAt = 0;
let isAdCurrentlyShowing = false;
let isSchedulerStarted = false;

/**
 * Clear Adexium client throttle caps to maximize fill rate
 */
function clearAdexiumCaps() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('tg-ads-co-interstitial-lastAdViewed');
    localStorage.removeItem('tg-ads-co-video-lastAdViewed');
    localStorage.removeItem('tg-ads-co-push-like-lastAdViewed');
    localStorage.removeItem('tgads:sentinel:lastCheckAt');
  } catch (_) {}
}

/**
 * Get or initialize the Adexium Widget instance
 */
export function getAdexiumWidget() {
  if (typeof window === 'undefined') return null;

  let widget = (window as any).adexiumWidget;
  if (!widget && typeof (window as any).AdexiumWidget !== 'undefined') {
    const isTg = !!((window as any).Telegram?.WebApp?.initDataUnsafe?.user?.id);
    if ((window as any).Telegram?.WebApp && !(window as any).Telegram?.WebView) {
      (window as any).Telegram.WebView = {
        initParams: {
          tgWebAppPlatform: (window as any).Telegram.WebApp.platform || 'android',
        },
      };
    }
    clearAdexiumCaps();
    widget = new (window as any).AdexiumWidget({
      wid: ADEXIUM_WID,
      adFormat: 'interstitial',
      adImpressionIntervalInSeconds: 0,
      firstAdImpressionIntervalInSeconds: 0,
      debug: !isTg,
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
  } catch (e) {}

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

  const widget = getAdexiumWidget();
  if (!widget || typeof widget.requestAd !== 'function') {
    return false;
  }

  clearAdexiumCaps();
  try {
    if (widget.afV2?.clearShowState) {
      widget.afV2.clearShowState(widget.user?.wid);
    }
  } catch (_) {}

  try {
    let ads: any = null;
    let chosenFormat = 'interstitial';

    // Attempt 1: Standard Interstitial
    try {
      const p1 = widget.requestAd('interstitial', false);
      const t1 = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 3000));
      const res1 = await Promise.race([p1, t1]);
      if (Array.isArray(res1) && res1.length > 0) {
        ads = res1;
        chosenFormat = 'interstitial';
      }
    } catch (_) {}

    // Attempt 2: Rewarded Interstitial
    if (!ads || ads.length === 0) {
      try {
        const p2 = widget.requestAd('interstitial', true);
        const t2 = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 3000));
        const res2 = await Promise.race([p2, t2]);
        if (Array.isArray(res2) && res2.length > 0) {
          ads = res2;
          chosenFormat = 'interstitial';
        }
      } catch (_) {}
    }

    // Attempt 3: Video
    if (!ads || ads.length === 0) {
      try {
        const p3 = widget.requestAd('video', false);
        const t3 = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 3000));
        const res3 = await Promise.race([p3, t3]);
        if (Array.isArray(res3) && res3.length > 0) {
          ads = res3;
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
  }

  return false;
}

/**
 * Start the automated Adexium scheduler:
 * - 1x Startup ad after 4 seconds
 * - 1x Recurring ad check every 2 minutes (strictly non-spamming)
 */
export function initAdexiumAutoScheduler() {
  if (isSchedulerStarted || typeof window === 'undefined') return;
  isSchedulerStarted = true;

  // 1. Startup ad: Run after 4 seconds to allow the game interface to render smoothly first
  setTimeout(() => {
    showAutoAdexiumAd(true).catch(() => {});
  }, STARTUP_DELAY_MS);

  // 2. Periodic ad timer: Checks every 20 seconds; only displays when 2 minutes have elapsed since the last ad
  setInterval(() => {
    const now = Date.now();
    if (!lastAdShownAt || (now - lastAdShownAt) >= TWO_MINUTES_MS) {
      showAutoAdexiumAd(false).catch(() => {});
    }
  }, 20000);
}

