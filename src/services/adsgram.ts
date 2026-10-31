/**
 * Adsgram Monetization Service
 * Platform: Tesla Mining Farm (PlatformID: 53868)
 * Official Script: https://sad.adsgram.ai/js/sad.min.js
 */

declare global {
  interface Window {
    Adsgram?: {
      init: (params: { blockId: string; debug?: boolean }) => {
        show: () => Promise<{ done: boolean; description: string; state: string }>;
      };
    };
  }
}

// Default or configured Adsgram Block ID (updated by admin or env)
let currentBlockId: string = localStorage.getItem('adsgram_block_id') || '';

export function setAdsgramBlockId(blockId: string) {
  currentBlockId = blockId.trim();
  try {
    localStorage.setItem('adsgram_block_id', currentBlockId);
  } catch (e) {}
}

export function getAdsgramBlockId(): string {
  return currentBlockId;
}

/**
 * Show an Adsgram ad (Rewarded or Interstitial)
 * @param blockId Optional blockId override
 */
export async function showAdsgramAd(blockId?: string): Promise<{ success: boolean; error?: string }> {
  const targetBlockId = blockId || currentBlockId;
  if (!targetBlockId) {
    console.warn('[Adsgram] No Block ID configured yet. Create a block in partner.adsgram.ai/platforms/53868');
    return { success: false, error: 'NO_BLOCK_ID' };
  }

  if (typeof window === 'undefined' || !window.Adsgram) {
    console.warn('[Adsgram] SDK not loaded or window undefined');
    return { success: false, error: 'SDK_NOT_LOADED' };
  }

  try {
    const isTg = !!(window.Telegram?.WebApp?.initDataUnsafe?.user?.id);
    const AdController = window.Adsgram.init({
      blockId: targetBlockId,
      debug: !isTg,
    });

    const result = await AdController.show();
    console.log('[Adsgram] Ad completed successfully:', result);
    return { success: true };
  } catch (err: any) {
    console.warn('[Adsgram] Ad display failed or skipped:', err);
    return { success: false, error: err?.description || err?.message || 'AD_FAILED' };
  }
}

