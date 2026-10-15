import React from 'react';
import { Home, Map, ClipboardCheck, Users, User } from 'lucide-react';

export type DiggoTabType = 'mine' | 'map' | 'tasks' | 'friends' | 'profile';

interface DiggoBottomNavProps {
  currentTab: DiggoTabType;
  onChangeTab: (tab: DiggoTabType) => void;
}

export const DiggoBottomNav: React.FC<DiggoBottomNavProps> = ({ currentTab, onChangeTab }) => {
  const tabs = [
    { id: 'mine' as DiggoTabType, label: 'Mine', icon: Home },
    { id: 'map' as DiggoTabType, label: 'Map', icon: Map },
    { id: 'tasks' as DiggoTabType, label: 'Tasks', icon: ClipboardCheck },
    { id: 'friends' as DiggoTabType, label: 'Friends', icon: Users },
    { id: 'profile' as DiggoTabType, label: 'Profile', icon: User },
  ];

  return (
    <div className="w-full max-w-md mx-auto px-3 pb-2 pt-1 select-none">
      <div className="w-full rounded-[28px] bg-[#121624]/90 border border-[#27304a] backdrop-blur-xl shadow-2xl flex items-center justify-around py-2 px-1">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all relative ${
                isActive
                  ? 'bg-[#1e253c] text-[#facc15] shadow-inner font-extrabold scale-105'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? 'text-[#facc15] stroke-[2.5px]' : 'text-slate-400 stroke-2'
                  }`}
                />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
