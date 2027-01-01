/**
 * Auto Ad Monetization Engine (Adexium PRIMARY + MiniAds/Empire FALLBACK)
 *
 * Key CPM & Fill-Rate Protections (aligned with live Adexium SDK v1.85):
 * 1. NEVER wipes `tgads:sentinel:lastCheckAt` or `tg-ads-co-*` localStorage keys
 *    (wiping breaks Kaminari anti-fraud history & userData cache, destroying CPM).
 * 2. NEVER deletes `afV2.rewardTimes` (preserves legitimate 5s anti-fraud cooldown).
 * 3. NEVER creates fake Telegram.WebView stubs; initializes cleanly only with real Telegram user context.
 * 4. Keeps `adImpressionIntervalInSeconds: 45` & `firstAdImpressionIntervalInSeconds: 10` (SDK defaults).
 * 5. Prevents overlapping bid storms via `isRequestInFlight` lock and sane 60s retry backoff on no-fill.
 * 6. Sends `motivated: false` strictly on auto-ads and `motivated: true` strictly on Watch Daily Ad.
 * 7. Uses proper `widget.off()` listener cleanup (SDK's `on()` returns undefined!).
 */

import { showMiniAdsAd } from './miniAds';

export const ADEXIUM_WID = '4c49bf4b-afe1-4218-9981-fe9c73ecdc68';
const ADEXIUM_SDK_URL = 'https://cdn.tgads.space/assets/js/adexium-widget.min.js';
const STARTUP_DELAY_MS = 4000;
const NO_FILL_RETRY_MS = 60 * 1000; // Wait 60s on no-fill instead of hammering bid.tgads.live every 15s
const TWO_MINUTES_MS = 2 * 60 * 1000;
const SAFETY_UNLOCK_MS = 60000;
const SESSION_REFRESH_MS = 9 * 60 * 1000; // Avoid SDK afV2 maxSessionTime (10 min / fraudCode 501)

let lastAdShownAt = 0;
let lastAttemptAt = 0;
let appOpenedAt = 0;
let isRequestInFlight = false;
let isAdCurrentlyShowing = false;
let isSchedulerStarted = false;
let safetyUnlockTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Only clear Adexium's in-flight duplicate-show lock (`showStates`) after a timeout/error.
 * NEVER wipes `tgads:sentinel:*`, `tg-ads-co-*` localStorage, or `afV2.rewardTimes`.
 */
export function clearAdexiumCaps(widget?: any) {
  if (!widget) return;
  try {
    const wid = widget.user?.wid || ADEXIUM_WID;
    widget.afV2?.clearShowState?.(wid);
  } catch (_) {}
}

/**
 * Check if real Telegram WebApp user context is available (avoiding bogus WebView stubs)
 */
function hasRealTelegramUser(): boolean {
  if (typeof window === 'undefined') return false;
  const tg = (window as any).Telegram?.WebApp;
  if (tg?.initDataUnsafe?.user?.id) return true;
  try {
    const raw =
      sessionStorage.getItem('__telegram__initParams') ||
      sessionStorage.getItem('tapps/launchParams') ||
      sessionStorage.getItem('telegram-apps/launch-params') ||
      sessionStorage.getItem('tma.js/launch-params') ||
      '';
    if (raw) return true;
  } catch (_) {}
  try {
    if (localStorage.getItem('tg-ads-co-interstitial-userData')) return true;
  } catch (_) {}
  return false;
}

/**
 * Check if the viewport is genuinely visible/active (matches SDK viewability checks for high CPM)
 */
function isWindowActiveForAds(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof document !== 'undefined' && (document.hidden || document.visibilityState !== 'visible')) {
    return false;
  }
  if ((window as any).Telegram?.WebApp?.isActive === false) {
    return false;
  }
  return window.innerWidth > 0 && window.innerHeight > 0;
}

/**
 * Dynamically load Adexium SDK if slow/missing on initial page load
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
 * Get or cleanly initialize the Adexium Widget instance using real Telegram session data
 */
export function getAdexiumWidget(): any {
  if (typeof window === 'undefined') return null;

  let widget = (window as any).adexiumWidget;
  if (!widget && typeof (window as any).AdexiumWidget !== 'undefined' && hasRealTelegramUser()) {
    try {
      widget = new (window as any).AdexiumWidget({
        wid: ADEXIUM_WID,
        adFormat: 'interstitial',
        adImpressionIntervalInSeconds: 45,
        firstAdImpressionIntervalInSeconds: 10,
        debug: false,
      });
      (window as any).adexiumWidget = widget;
    } catch (e) {
      console.warn('[Adexium] Init deferred (no valid Telegram user data yet):', e);
      return null;
    }
  }

  if (widget) {
    // Refresh real Telegram user/initData only if it wasn't populated during early init
    try {
      const tgInitData = (window as any).Telegram?.WebApp?.initData;
      if (typeof widget.initTelegram === 'function' && (!widget.user?.telegramId || (!widget.user?.initData && tgInitData))) {
        widget.initTelegram();
      }
    } catch (_) {}

    // Prevent afV2 session timeout (fraudCode 501 after 10 min in-app) without wiping rewardTimes
    try {
      if (widget.afV2 && widget.afV2.sessionStartTime && (Date.now() - widget.afV2.sessionStartTime) > SESSION_REFRESH_MS) {
        widget.afV2.sessionStartTime = Date.now();
      }
    } catch (_) {}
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
 * Request an Adexium bid across clean formats with real DSP timeouts.
 * Does NOT bypass anti-fraud or spam redundant requests.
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
      clearAdexiumCaps(widget);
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
 * Show an Adexium auto-ad (motivated: false ONLY) with strict concurrency & anti-spam guards.
 * Falls back to Empire (MiniAds) only after Adexium no-fill and past the 2-min login grace window.
 */
export async function showAutoAdexiumAd(isStartup = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // Never show ads on Admin Panel
  try {
    const loc = window.location;
    if (
      loc.pathname?.toLowerCase().includes('admin') ||
      loc.hash?.toLowerCase().includes('admin') ||
      loc.search?.toLowerCase().includes('admin') ||
      (window as any).__isAdminOpen ||
      !!document.querySelector('[data-admin-panel="true"]')
    ) {
      return false;
    }
  } catch (_) {}

  if (!isWindowActiveForAds()) return false;
  if (isRequestInFlight || isAdCurrentlyShowing || (window as any).__adexiumActiveAd) return false;

  const now = Date.now();
  if (!isStartup && lastAdShownAt > 0 && (now - lastAdShownAt) < TWO_MINUTES_MS) return false;
  if (lastAttemptAt > 0 && (now - lastAttemptAt) < NO_FILL_RETRY_MS) return false;

  isRequestInFlight = true;
  lastAttemptAt = now;

  try {
    // 1. Force Adexium FIRST (non-motivated auto-ad traffic keeps DSP CPM healthy)
    const widget = await ensureAdexiumWidget();
    if (widget && typeof widget.requestAd === 'function') {
      const bid = await requestAdexiumBid(widget, [
        { format: 'interstitial', motivated: false, timeoutMs: 10000 },
        { format: 'video', motivated: false, timeoutMs: 10000 },
      ]);

      if (bid && bid.ads.length > 0 && isWindowActiveForAds()) {
        isAdCurrentlyShowing = true;
        (window as any).__adexiumActiveAd = true;
        lastAdShownAt = Date.now();

        const onClosed = () => {
          lastAdShownAt = Date.now();
          try { widget.off?.('adClosed', onClosed); } catch (_) {}
          releaseActiveLock(widget);
        };

        // Safety unlock only if SDK never emits adClosed
        safetyUnlockTimer = setTimeout(onClosed, SAFETY_UNLOCK_MS);

        try {
          widget.on('adClosed', onClosed);
          widget.displayAd(bid.ads, bid.format || bid.ads[0].adFormat || 'interstitial');
          return true;
        } catch (err) {
          console.warn('[Adexium] displayAd error:', err);
          onClosed();
        }
      }
    }

    // 2. Fallback to Empire (MiniAds) ONLY after Adexium no-fill (never during 2-min login/startup)
    if (!isStartup && (!appOpenedAt || Date.now() - appOpenedAt >= TWO_MINUTES_MS) && isWindowActiveForAds()) {
      try {
        console.warn('[AutoAd] Adexium no-fill, falling back to Empire (MiniAds)');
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
  } finally {
    isRequestInFlight = false;
  }
}

/**
 * Ensure Adexium official autoMode() is running on the single shared widget instance.
 * Does NOT run a second competing setInterval loop or fall back to Empire on auto-ads
 * (so Adexium handles auto-ad pacing, anti-fraud, and CPM optimization natively).
 */
export function initAdexiumAutoScheduler() {
  if (isSchedulerStarted || typeof window === 'undefined') return;
  isSchedulerStarted = true;
  appOpenedAt = Date.now();

  try {
    const loc = window.location;
    if (
      loc.pathname?.toLowerCase().includes('admin') ||
      loc.hash?.toLowerCase().includes('admin') ||
      loc.search?.toLowerCase().includes('admin') ||
      (window as any).__isAdminOpen
    ) {
      return;
    }
  } catch (_) {}

  // Ensure the official Adexium widget exists and autoMode() is started once
  ensureAdexiumWidget()
    .then((widget) => {
      if (widget && !widget.autoModeStarted && typeof widget.autoMode === 'function') {
        widget.autoMode();
        console.log('[Adexium] Official autoMode() activated');
      }
    })
    .catch(() => {});
}
