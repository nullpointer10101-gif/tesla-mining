import React from 'react';
import { TrendingUp, Zap, CheckSquare, Wallet } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type AiLabTabType = 'upgrade' | 'earn' | 'ai' | 'tasks' | 'payout';

interface AiLabBottomNavProps {
  currentTab: AiLabTabType;
  onChangeTab: (tab: AiLabTabType) => void;
}

export const AiLabBottomNav: React.FC<AiLabBottomNavProps> = ({
  currentTab,
  onChangeTab,
}) => {
  const { t } = useLanguage();

  const tabs = [
    {
      id: 'upgrade' as const,
      label: t.navUpgrade || 'Upgrade',
      icon: (active: boolean) => (
        <div className="relative">
          <Zap className={`w-6 h-6 transition-transform ${active ? 'text-purple-400 scale-110' : 'text-gray-400'}`} />
          {active && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-purple-400 blur-[2px]" />
          )}
        </div>
      ),
      activeColor: 'text-purple-400',
    },
    {
      id: 'earn' as const,
      label: t.navEarn || 'Earn',
      icon: (active: boolean) => (
        <div className="relative">
          <TrendingUp className={`w-6 h-6 transition-transform ${active ? 'text-blue-400 scale-110' : 'text-gray-400'}`} />
          {active && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-blue-400 blur-[2px]" />
          )}
        </div>
      ),
      activeColor: 'text-blue-400',
    },
    {
      id: 'ai' as const,
      label: t.navAi || 'AI',
      icon: (active: boolean) => (
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            className={`w-6 h-6 transition-transform ${
              active ? 'text-cyan-300 scale-110 drop-shadow-[0_0_8px_#38bdf8]' : 'text-gray-400'
            }`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04z" />
            <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04z" />
          </svg>
          {active && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 blur-[2px]" />
          )}
        </div>
      ),
      activeColor: 'text-cyan-300',
    },
    {
      id: 'tasks' as const,
      label: t.navTasks || 'Tasks',
      icon: (active: boolean) => (
        <div className="relative">
          <CheckSquare className={`w-6 h-6 transition-transform ${active ? 'text-yellow-400 scale-110' : 'text-gray-400'}`} />
          {active && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-yellow-400 blur-[2px]" />
          )}
        </div>
      ),
      activeColor: 'text-yellow-400',
    },
    {
      id: 'payout' as const,
      label: t.navPayout || 'Payout',
      icon: (active: boolean) => (
        <div className="relative">
          <Wallet className={`w-6 h-6 transition-transform ${active ? 'text-emerald-400 scale-110' : 'text-gray-400'}`} />
          {active && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 blur-[2px]" />
          )}
        </div>
      ),
      activeColor: 'text-emerald-400',
    },
  ];

  return (
    <div className="w-full flex items-center justify-around py-1.5 px-1 min-h-[58px] bg-[#070c1a]/95 backdrop-blur-md border-t border-[#16213c]">
      {tabs.map((tab) => {
        const isActive = currentTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-1.5 px-1 min-h-[48px] rounded-xl transition-all duration-150 cursor-pointer select-none group active:scale-90 bg-transparent border-none outline-none ${
              isActive ? 'bg-[#121c38]/80 shadow-[0_0_12px_rgba(56,189,248,0.2)]' : 'hover:bg-white/[0.03]'
            }`}
            style={{
              WebkitTapHighlightColor: 'transparent',
              background: isActive ? 'rgba(18, 28, 56, 0.75)' : 'transparent',
              border: 'none',
              outline: 'none',
            }}
          >
            {tab.icon(isActive)}
            <span
              className={`text-[10px] sm:text-[11px] font-extrabold tracking-tight sm:tracking-wide transition-colors ${
                isActive ? `${tab.activeColor} drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]` : 'text-slate-400 group-hover:text-slate-200'
              }`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
