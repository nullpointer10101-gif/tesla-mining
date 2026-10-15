import React, { useState } from 'react';
import { Settings, Globe } from 'lucide-react';
import { FlagIcon } from './FlagIcon';
import { useLanguage } from '../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { triggerHaptic } from '../utils/telegram';

interface AiLabHeaderProps {
  usdBalance: number;
  onOpenDeposit: () => void;
  onRefresh?: () => void;
}

export const AiLabHeader: React.FC<AiLabHeaderProps> = ({
  usdBalance,
  onOpenDeposit,
  onRefresh,
}) => {
  const { language, setIsLanguageModalOpen, t } = useLanguage();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);

  const currentLanguageName =
    SUPPORTED_LANGUAGES.find((l) => l.code === language)?.name || 'English';

  const handleOpenDeposit = () => {
    triggerHaptic('selection');
    onOpenDeposit();
  };

  const handleOpenLanguage = () => {
    triggerHaptic('selection');
    setIsLanguageModalOpen(true);
  };

  const handleOpenSettings = () => {
    triggerHaptic('selection');
    setIsSettingsOpen(true);
  };

  return (
    <>
      <header className="w-full px-3.5 pt-2 pb-1 flex items-center justify-between z-30 relative select-none">
        {/* Left: USD Balance Pill (1:1 with Screenshot) */}
        <button
          onClick={handleOpenDeposit}
          className="flex items-center gap-2 bg-[#0c1324]/90 hover:bg-[#121d36] active:scale-95 transition-all duration-150 pl-1.5 pr-3 py-1 rounded-full border border-[#1e2c4c] shadow-[0_4px_16px_rgba(0,0,0,0.5)] cursor-pointer group"
        >
          {/* Green Dollar Circle */}
          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_0_8px_rgba(16,185,129,0.6)]">
            <span className="text-[#022c22] font-black text-xs leading-none">$</span>
          </div>

          {/* Amount Display */}
          <div className="flex items-baseline gap-1.5">
            <span className="text-white font-extrabold text-[14px] sm:text-[15px] tracking-tight font-cyber">
              {usdBalance.toFixed(4)}
            </span>
            <span className="text-gray-400 font-bold text-[10px] uppercase tracking-wider">
              {t.usd || 'USD'}
            </span>
          </div>
        </button>

        {/* Right: Flag & Settings */}
        <div className="flex items-center gap-2">
          {/* Flag Badge: Clickable Button to Open Language Modal */}
          <button
            type="button"
            onClick={handleOpenLanguage}
            className="w-8 h-8 rounded-full overflow-hidden border border-white/20 shadow-[0_2px_8px_rgba(0,0,0,0.5)] flex items-center justify-center bg-[#012169] select-none cursor-pointer hover:scale-105 active:scale-95 transition-all"
            title="Change Interface Language"
          >
            <FlagIcon code={language} size={30} />
          </button>

          {/* Settings Gear */}
          <button
            type="button"
            onClick={handleOpenSettings}
            className="w-8 h-8 rounded-full bg-[#111827]/90 hover:bg-[#1f293d] border border-gray-700/60 flex items-center justify-center text-gray-300 hover:text-white transition-all active:scale-95 shadow-[0_2px_8px_rgba(0,0,0,0.4)] cursor-pointer"
            title="Settings"
          >
            <Settings className="w-4 h-4 text-gray-300" />
          </button>
        </div>
      </header>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-[340px] max-h-[85vh] overflow-y-auto bg-[#0e1424] border border-[#233252] rounded-2xl p-5 text-white shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-base">{t.gameSettings || 'Game Settings'}</h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="text-gray-400 hover:text-white w-7 h-7 flex items-center justify-center rounded-lg bg-gray-800/60"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 py-4 text-sm">
              {/* Language Option */}
              <div
                onClick={() => {
                  setIsSettingsOpen(false);
                  setIsLanguageModalOpen(true);
                }}
                className="flex items-center justify-between cursor-pointer hover:bg-white/5 p-1 rounded-lg transition-all"
              >
                <span className="text-gray-300">
                  {t.interfaceLanguage.replace(':', '') || 'Language'}
                </span>
                <span className="font-bold flex items-center gap-1.5 text-white bg-gray-800/80 px-2.5 py-1 rounded-lg text-xs">
                  <FlagIcon code={language} size={16} />
                  {currentLanguageName}
                </span>
              </div>

              {/* Sound Effects */}
              <div className="flex items-center justify-between">
                <span className="text-gray-300">{t.soundEffects || 'Sound Effects'}</span>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    soundEnabled ? 'bg-cyan-500' : 'bg-gray-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      soundEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Haptic Feedback */}
              <div className="flex items-center justify-between">
                <span className="text-gray-300">{t.hapticFeedback || 'Haptic Feedback'}</span>
                <button
                  onClick={() => setHapticEnabled(!hapticEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    hapticEnabled ? 'bg-cyan-500' : 'bg-gray-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      hapticEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Server Info */}
              <div className="pt-2 border-t border-gray-800 text-xs text-gray-400 space-y-1">
                <div className="flex justify-between">
                  <span>{t.serverStatus || 'Server Status'}</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />{' '}
                    {t.liveSynced || 'Live (Synced)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.backendPort || 'Backend Port'}</span>
                  <span className="font-mono text-gray-300">localhost:3001</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsSettingsOpen(false)}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg transition-all"
            >
              {t.done || 'Done'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
