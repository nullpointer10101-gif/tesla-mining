import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Settings, Check } from 'lucide-react';

interface TopHeaderProps {
  onOpenSettings?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenSettings }) => {
  const { state } = useGame();
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [currentLang, setCurrentLang] = useState('English');

  return (
    <header className="w-full max-w-md mx-auto px-4 pt-3 pb-2 flex items-center justify-between bg-black text-white select-none">
      {/* Left: USD Balance Pill */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16181f] border border-[#262a36] shadow-inner">
        {/* Green Dollar Circle */}
        <div className="w-5 h-5 rounded-full bg-[#10b981] flex items-center justify-center text-black font-extrabold text-xs shadow-sm">
          $
        </div>
        <span className="text-sm font-bold tracking-tight text-white font-mono">
          {state.usdtBalance.toFixed(4)}
        </span>
        <span className="text-xs font-bold text-slate-300 ml-0.5">USD</span>
      </div>

      {/* Right: Language Flag & Settings Gear */}
      <div className="flex items-center gap-2.5">
        {/* UK Flag Button */}
        <button
          onClick={() => setShowLanguageModal(!showLanguageModal)}
          className="w-7 h-5 rounded overflow-hidden shadow-sm hover:opacity-90 active:scale-95 transition-transform flex items-center justify-center border border-slate-700"
          title="Change Language"
        >
          {/* British Flag SVG */}
          <svg viewBox="0 0 60 30" className="w-full h-full object-cover">
            <clipPath id="s">
              <path d="M0,0 v30 h60 v-30 z"/>
            </clipPath>
            <clipPath id="t">
              <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/>
            </clipPath>
            <g clipPath="url(#s)">
              <path d="M0,0 v30 h60 v-30 z" fill="#012169"/>
              <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
              <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#t)" stroke="#C8102E" strokeWidth="4"/>
              <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10"/>
              <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6"/>
            </g>
          </svg>
        </button>

        {/* Settings Gear */}
        <button
          onClick={onOpenSettings}
          className="p-1 rounded-lg text-slate-300 hover:text-white active:rotate-45 transition-all"
        >
          <Settings className="w-5 h-5 fill-slate-300 text-slate-300" />
        </button>
      </div>

      {/* Language Popup */}
      {showLanguageModal && (
        <div className="absolute top-12 right-4 z-50 bg-[#161821] border border-slate-700 rounded-xl p-2 shadow-2xl text-xs space-y-1 w-32">
          {['English', 'Русский', 'Español'].map((lang) => (
            <button
              key={lang}
              onClick={() => {
                setCurrentLang(lang);
                setShowLanguageModal(false);
              }}
              className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between ${
                currentLang === lang ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>{lang}</span>
              {currentLang === lang && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
