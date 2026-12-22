declare global {
  interface Window {
    Telegram?: {
      WebApp: any;
    };
  }
}

export class TelegramService {
  private static getTg() {
    return typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
  }

  static init() {
    const tg = this.getTg();
    if (tg) {
      try {
        tg.ready();
        tg.expand();
        if (tg.setHeaderColor) tg.setHeaderColor('#060207');
        if (tg.setBackgroundColor) tg.setBackgroundColor('#060207');
        if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
        if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
      } catch (e) {
        console.warn('Telegram WebApp init warning:', e);
      }
    }
  }

  static getUser() {
    const tg = this.getTg();
    if (tg?.initDataUnsafe?.user) {
      return tg.initDataUnsafe.user;
    }
    // Try parsing initData string
    if (tg?.initData) {
      try {
        const parsed = new URLSearchParams(tg.initData);
        const userStr = parsed.get('user');
        if (userStr) {
          return JSON.parse(userStr);
        }
      } catch (e) {}
    }
    // Try parsing Telegram WebApp data from window.location.hash
    if (typeof window !== 'undefined' && window.location.hash) {
      try {
        const hashStr = window.location.hash.replace(/^#/, '');
        const hashParams = new URLSearchParams(hashStr);
        const tgData = hashParams.get('tgWebAppData') || hashStr;
        const innerParams = new URLSearchParams(tgData);
        const userStr = innerParams.get('user');
        if (userStr) {
          return JSON.parse(decodeURIComponent(userStr));
        }
      } catch (e) {}
    }
    return null;
  }

  static hapticImpact(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'medium') {
    try {
      this.getTg()?.HapticFeedback?.impactOccurred(style);
    } catch {}
  }

  static hapticNotification(type: 'error' | 'success' | 'warning') {
    try {
      this.getTg()?.HapticFeedback?.notificationOccurred(type);
    } catch {}
  }

  static hapticSelection() {
    try {
      this.getTg()?.HapticFeedback?.selectionChanged();
    } catch {}
  }

  static normalizeTaskUrl(rawUrl: string): string {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('@')) return `https://t.me/${trimmed.slice(1)}`;
    if (/^(t\.me|telegram\.me)\//i.test(trimmed)) return `https://${trimmed}`;
    if (!/^(https?:\/\/|tg:)/i.test(trimmed)) return `https://${trimmed}`;
    return trimmed;
  }

  static openTelegramLink(url: string) {
    const targetUrl = this.normalizeTaskUrl(url);
    if (!targetUrl) return;
    const tg = this.getTg();
    if (tg?.openTelegramLink && (targetUrl.includes('t.me/') || targetUrl.includes('telegram.me/') || targetUrl.startsWith('tg:'))) {
      try {
        tg.openTelegramLink(targetUrl);
        return;
      } catch {}
    }
    if (tg?.openLink) {
      try {
        tg.openLink(targetUrl);
        return;
      } catch {}
    }
    if (typeof window !== 'undefined') {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  }

  static openLink(url: string) {
    const targetUrl = this.normalizeTaskUrl(url);
    if (!targetUrl) return;
    if (targetUrl.includes('t.me/') || targetUrl.includes('telegram.me/') || targetUrl.startsWith('tg:')) {
      this.openTelegramLink(targetUrl);
      return;
    }
    const tg = this.getTg();
    if (tg?.openLink) {
      try {
        tg.openLink(targetUrl);
        return;
      } catch {}
    }
    if (typeof window !== 'undefined') {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  }

  static shareToStory(mediaUrl: string, params?: { text?: string; widget_link?: { url: string; name?: string } }) {
    const tg = this.getTg();
    if (tg?.shareToStory) {
      try {
        tg.shareToStory(mediaUrl, params);
        return true;
      } catch (e) {
        console.warn('Telegram.WebApp.shareToStory error:', e);
      }
    }
    return false;
  }
}

export const initTelegramWebApp = () => TelegramService.init();

export const triggerHaptic = (
  type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection' = 'medium'
) => {
  if (type === 'selection') {
    TelegramService.hapticSelection();
  } else if (type === 'success' || type === 'warning' || type === 'error') {
    TelegramService.hapticNotification(type);
  } else {
    TelegramService.hapticImpact(type);
  }
};

/**
 * Returns unique Telegram user ID for the current user.
 * 1. Checks URL query param: ?tgId=... (passed by Bot button)
 * 2. Checks Telegram WebApp user object
 * 3. Checks parsed initData
 * 4. Fallback to unique local ID (never a shared mock user)
 */
export const getActiveTelegramId = (): string => {
  if (typeof window !== 'undefined') {
    // 1. Check URL query params (?tgId=..., ?id=..., ?telegramId=...)
    const urlParams = new URLSearchParams(window.location.search);
    const qId = urlParams.get('tgId') || urlParams.get('id') || urlParams.get('telegramId');
    if (qId && qId.trim().length > 0 && /^\d{6,12}$/.test(qId.trim())) {
      const cleanId = qId.trim();
      localStorage.setItem('tesla_mining_uid', cleanId);
      localStorage.setItem('tesla_real_telegram_id', cleanId);
      return cleanId;
    }

    // 2. Check window.Telegram user object (or location.hash)
    const tgUser = TelegramService.getUser();
    if (tgUser?.id && /^\d{6,12}$/.test(String(tgUser.id))) {
      const realId = String(tgUser.id);
      localStorage.setItem('tesla_mining_uid', realId);
      localStorage.setItem('tesla_real_telegram_id', realId);
      return realId;
    }

    // 3. Check persistent verified Telegram ID in localStorage
    const savedRealId = localStorage.getItem('tesla_real_telegram_id');
    if (savedRealId && /^\d{6,12}$/.test(savedRealId)) {
      localStorage.setItem('tesla_mining_uid', savedRealId);
      return savedRealId;
    }

    // 4. Fallback to existing stored ID
    let storedId = localStorage.getItem('tesla_mining_uid');
    if (!storedId) {
      storedId = 'user_' + Math.floor(100000 + Math.random() * 900000);
      localStorage.setItem('tesla_mining_uid', storedId);
    }
    return storedId;
  }
  return 'guest';
};
