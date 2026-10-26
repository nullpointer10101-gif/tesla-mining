import React from 'react';
import { Zap, TrendingUp, Cpu, CheckSquare, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../i18n/LanguageContext';

export type TabType = 'upgrade' | 'earn' | 'ai' | 'tasks' | 'payout';

interface BottomNavProps {
  currentTab: TabType;
  onChangeTab: (tab: TabType) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onChangeTab,
}) => {
  const { t } = useLanguage();

  const tabs = [
    {
      id: 'upgrade' as const,
      label: t.navUpgrade || 'UPGRADE',
      icon: (active: boolean) => (
        <Zap className={`w-5 h-5 transition-transform ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
      ),
    },
    {
      id: 'earn' as const,
      label: t.navEarn || 'EARN',
      icon: (active: boolean) => (
        <div className="relative">
          <TrendingUp className={`w-5 h-5 transition-transform ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
          <span className="absolute -top-1.5 -right-2 px-1 py-0.2 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 text-[7px] font-cyber font-black text-white shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-pulse">
            BOX
          </span>
        </div>
      ),
    },
    {
      id: 'ai' as const,
      label: 'TESLA',
      icon: (active: boolean) => (
        <div className="relative">
          <Cpu className={`w-6 h-6 transition-transform ${active ? 'scale-115 text-red-400 drop-shadow-[0_0_8px_#ef4444]' : 'text-slate-400'}`} />
          {active && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-400 animate-ping" />
          )}
        </div>
      ),
    },
    {
      id: 'tasks' as const,
      label: t.navTasks || 'TASKS',
      icon: (active: boolean) => (
        <CheckSquare className={`w-5 h-5 transition-transform ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
      ),
    },
    {
      id: 'payout' as const,
      label: t.navPayout || 'PAYOUT',
      icon: (active: boolean) => (
        <Wallet className={`w-5 h-5 transition-transform ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
      ),
    },
  ];

  return (
    <nav
      className="shrink-0 z-50 relative bg-[#0c040e]/95 backdrop-blur-md border-t border-red-500/20 px-1 xs:px-2 py-0.5 xs:py-1 select-none"
      style={{ paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom, 0.4rem))' }}
    >
      <div className="w-full flex items-center justify-around">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className="relative flex-1 flex flex-col items-center justify-center py-1 xs:py-1.5 px-0.5 xs:px-1 min-h-[46px] xs:min-h-[50px] rounded-xl transition-all cursor-pointer group active:scale-90"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              {/* Framer Motion Active Tab Pill Highlight */}
              {isActive && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-[#250815]/85 border border-red-500/40 rounded-xl shadow-[0_0_12px_rgba(239,68,68,0.35)] pointer-events-none"
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                />
              )}

              <div className="relative z-10 flex flex-col items-center gap-0.5 max-w-full">
                {tab.icon(isActive)}
                <span
                  className={`text-[9px] xs:text-[10px] truncate max-w-full font-cyber tracking-normal xs:tracking-wider uppercase transition-colors ${
                    isActive
                      ? 'text-white drop-shadow-[0_0_8px_rgba(239,68,68,0.6)] font-extrabold'
                      : 'text-slate-400 group-hover:text-slate-300 font-bold'
                  }`}
                >
                  {tab.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
