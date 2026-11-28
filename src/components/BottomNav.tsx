import React from 'react';
import { Zap, TrendingUp, Cpu, CheckSquare, Wallet } from 'lucide-react';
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
  const lastTouchRef = React.useRef(0);

  const handleTabTrigger = (tabId: TabType) => {
    onChangeTab(tabId);
  };

  const tabs = [
    {
      id: 'upgrade' as const,
      label: t.navUpgrade || 'UPGRADE',
      icon: (active: boolean) => (
        <Zap className={`w-5 h-5 transition-transform duration-150 ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
      ),
    },
    {
      id: 'earn' as const,
      label: t.navEarn || 'EARN',
      icon: (active: boolean) => (
        <div className="relative">
          <TrendingUp className={`w-5 h-5 transition-transform duration-150 ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
          <span className="absolute -top-1.5 -right-2 px-1 py-0.2 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 text-[7px] font-cyber font-black text-white shadow-sm">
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
          <Cpu className={`w-6 h-6 transition-transform duration-150 ${active ? 'scale-110 text-red-400' : 'text-slate-400'}`} />
          {active && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-400 border border-[#0c040e]" />
          )}
        </div>
      ),
    },
    {
      id: 'tasks' as const,
      label: t.navTasks || 'TASKS',
      icon: (active: boolean) => (
        <CheckSquare className={`w-5 h-5 transition-transform duration-150 ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
      ),
    },
    {
      id: 'payout' as const,
      label: t.navPayout || 'PAYOUT',
      icon: (active: boolean) => (
        <Wallet className={`w-5 h-5 transition-transform duration-150 ${active ? 'scale-110 text-cyan-300' : 'text-slate-400'}`} />
      ),
    },
  ];

  return (
    <nav
      className="shrink-0 z-50 relative bg-[#0c040e]/98 border-t border-red-500/20 px-1 xs:px-2 py-0.5 xs:py-1 select-none"
      style={{ paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom, 0.4rem))' }}
    >
      <div className="w-full flex items-center justify-around gap-0.5">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (Date.now() - lastTouchRef.current < 400) return;
                handleTabTrigger(tab.id);
              }}
              onTouchEnd={() => {
                lastTouchRef.current = Date.now();
                handleTabTrigger(tab.id);
              }}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 xs:py-2 px-0.5 xs:px-1 min-h-[50px] xs:min-h-[54px] rounded-xl transition-all duration-150 cursor-pointer active:scale-95 ${
                isActive
                  ? 'bg-[#250815] border border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'border border-transparent hover:bg-white/[0.03]'
              }`}
              style={{
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
                userSelect: 'none',
              }}
            >
              <div className="relative z-10 flex flex-col items-center gap-0.5 max-w-full pointer-events-none">
                {tab.icon(isActive)}
                <span
                  className={`text-[9px] xs:text-[10px] truncate max-w-full font-cyber tracking-normal xs:tracking-wider uppercase transition-colors pointer-events-none ${
                    isActive
                      ? 'text-white font-extrabold'
                      : 'text-slate-400 font-bold'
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
