import React from 'react';
import { FlagIcon, LanguageCode } from './FlagIcon';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/telegram';
import { playFeedback } from '../services/sound';

export const LanguageModal: React.FC = () => {
  const { language, setLanguage, isLanguageModalOpen, setIsLanguageModalOpen, t } = useLanguage();

  if (!isLanguageModalOpen) return null;

  // Split into two columns exactly matching user screenshot:
  // Col 1: English, Deutsch, Nederlands, Français, Indonesian, Português (Brasil)
  // Col 2: Русский, Italiano, Polski, Español, Türkçe
  const col1 = SUPPORTED_LANGUAGES.slice(0, 6);
  const col2 = SUPPORTED_LANGUAGES.slice(6);

  const handleSelectLanguage = (code: LanguageCode) => {
    playFeedback('select');
    setLanguage(code);
    setIsLanguageModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in select-none"
      onClick={() => setIsLanguageModalOpen(false)}
    >
      <div
        className="w-full max-w-[340px] max-h-[90dvh] overflow-y-auto scrollbar-none bg-[#1a1a1e] border border-[#2b2b35] rounded-3xl p-4 xs:p-5 text-white shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title matching screenshot: "Interface language:" */}
        <h3 className="font-extrabold text-[15px] text-white text-center mb-4 tracking-wide">
          {t.interfaceLanguage || 'Interface language:'}
        </h3>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-3">
          {/* Column 1 */}
          <div className="space-y-3">
            {col1.map((item) => {
              const isSelected = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelectLanguage(item.code)}
                  className={`w-full flex items-center gap-2 py-1 px-1.5 rounded-xl transition-all duration-150 cursor-pointer text-left ${
                    isSelected
                      ? 'bg-white/10 ring-1 ring-cyan-400/60 shadow-sm'
                      : 'hover:bg-white/5 active:scale-95'
                  }`}
                >
                  <FlagIcon code={item.code} size={28} />
                  <span
                    className={`font-bold text-[13px] leading-tight truncate ${
                      isSelected ? 'text-cyan-300 font-extrabold' : 'text-gray-100'
                    }`}
                  >
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Column 2 */}
          <div className="space-y-3">
            {col2.map((item) => {
              const isSelected = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelectLanguage(item.code)}
                  className={`w-full flex items-center gap-2 py-1 px-1.5 rounded-xl transition-all duration-150 cursor-pointer text-left ${
                    isSelected
                      ? 'bg-white/10 ring-1 ring-cyan-400/60 shadow-sm'
                      : 'hover:bg-white/5 active:scale-95'
                  }`}
                >
                  <FlagIcon code={item.code} size={28} />
                  <span
                    className={`font-bold text-[13px] leading-tight truncate ${
                      isSelected ? 'text-cyan-300 font-extrabold' : 'text-gray-100'
                    }`}
                  >
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
