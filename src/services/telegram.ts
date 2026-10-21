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

  static openTelegramLink(url: string) {
    const tg = this.getTg();
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(url);
    } else if (tg?.openLink) {
      tg.openLink(url);
    } else {
      window.open(url, '_blank');
    }
  }

  static openLink(url: string) {
    if (url.includes('t.me/') || url.startsWith('tg:')) {
      this.openTelegramLink(url);
      return;
    }
    const tg = this.getTg();
    if (tg?.openLink) {
      tg.openLink(url);
    } else {
      window.open(url, '_blank');
    }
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
    // 1. Check URL query params
    const urlParams = new URLSearchParams(window.location.search);
    const qId = urlParams.get('tgId') || urlParams.get('id') || urlParams.get('telegramId');
    if (qId && qId.trim().length > 0) {
      localStorage.setItem('tesla_mining_uid', qId.trim());
      return qId.trim();
    }

    // 2. Check window.Telegram user
    const tgUser = TelegramService.getUser();
    if (tgUser?.id) {
      const realId = String(tgUser.id);
      localStorage.setItem('tesla_mining_uid', realId);
      return realId;
    }

    // 3. Check persistent localStorage
    let storedId = localStorage.getItem('tesla_mining_uid');
    if (!storedId) {
      storedId = 'user_' + Math.floor(100000 + Math.random() * 900000);
      localStorage.setItem('tesla_mining_uid', storedId);
    }
    return storedId;
  }
  return 'guest';
};
