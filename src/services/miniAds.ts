/**
 * MiniAds (Mini Empire) Monetization Helper
 * Block ID: mb-f4a3833d2e
 */

export const MINIADS_BLOCK_ID = 'mb-f4a3833d2e';
const MINIADS_SDK_URL = 'https://app.miniempire.app/mads/sdk.js';

export interface MiniAdsShowResult {
  shown: boolean;
  completed: boolean;
  closed: boolean;
  reason?: string;
  description?: string;
}

/**
 * Ensure MiniAds SDK is loaded and initialized once as a singleton.
 */
export async function getOrInitMiniAds(): Promise<any> {
  if (typeof window === 'undefined') return null;
  const win = window as any;

  if (win.__miniAdsAd && typeof win.__miniAdsAd.show === 'function') {
    return win.__miniAdsAd;
  }

  if (!win.MiniAds || typeof win.MiniAds.init !== 'function') {
    await new Promise<void>((resolve) => {
      const existing = document.querySelector(
        'script[src*="app.miniempire.app/mads/sdk.js"]'
      ) as HTMLScriptElement | null;

      if (existing && win.MiniAds) {
        resolve();
        return;
      }

      const timer = setTimeout(resolve, 5000);
      const script = existing || document.createElement('script');
      if (!existing) {
        script.src = MINIADS_SDK_URL;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
      script.addEventListener('error', () => { clearTimeout(timer); resolve(); }, { once: true });
    });
  }

  if (win.MiniAds && typeof win.MiniAds.init === 'function') {
    if (!win.__miniAdsAd) {
      win.__miniAdsAd = win.MiniAds.init({ blockId: MINIADS_BLOCK_ID });
    }
    return win.__miniAdsAd;
  }

  return null;
}

/**
 * Show a MiniAds ad with a safety timeout.
 * Distinguishes between completed, closed by user, and failed/no-fill (eligible for Adexium fallback).
 */
export async function showMiniAdsAd(timeoutMs = 45000): Promise<MiniAdsShowResult> {
  const miniAd = await getOrInitMiniAds();
  if (!miniAd || typeof miniAd.show !== 'function') {
    return { shown: false, completed: false, closed: false, reason: 'sdk_unavailable' };
  }

  try {
    const res: any = await Promise.race([
      miniAd.show(),
      new Promise((_, reject) =>
        setTimeout(() => reject({ state: 'error', reason: 'timeout' }), timeoutMs)
      ),
    ]);

    if (res?.done === true) {
      return { shown: true, completed: true, closed: false };
    }
    if (res?.state === 'closed') {
      return { shown: true, completed: false, closed: true, reason: 'closed' };
    }
    return {
      shown: false,
      completed: false,
      closed: false,
      reason: res?.state || 'not_completed',
      description: res?.description,
    };
  } catch (err: any) {
    if (err?.state === 'closed') {
      return { shown: true, completed: false, closed: true, reason: 'closed', description: err?.description };
    }
    return {
      shown: false,
      completed: false,
      closed: false,
      reason: err?.state || err?.message || 'error',
      description: err?.description,
    };
  }
}
