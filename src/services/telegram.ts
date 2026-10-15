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
        if (tg.setHeaderColor) tg.setHeaderColor('#060814');
        if (tg.setBackgroundColor) tg.setBackgroundColor('#060814');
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
    return {
      id: 84789,
      first_name: 'VAHEED',
      last_name: 'VAHEED',
      username: 'VaheedVaheed',
      language_code: 'en',
    };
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

  static openLink(url: string) {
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

export const getActiveTelegramId = (): string => {
  return String(TelegramService.getUser()?.id || '84789');
};
