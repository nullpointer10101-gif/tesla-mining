import React, { useState, useEffect } from 'react';
import {
  Search,
  Activity,
  Users,
  Server,
  Wallet,
  ArrowDownToLine,
  Sliders,
  Award,
  Radio,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { AdminTab } from '../AdminTypes';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: AdminTab) => void;
  onHarvestAll: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  onHarvestAll,
}) => {
  if (!isOpen) return null;

  const [query, setQuery] = useState('');

  const commands = [
    { id: 'tab_overview', title: 'Go to Executive Overview', section: 'Navigation', icon: Activity, action: () => onNavigateTab('overview') },
    { id: 'tab_users', title: 'Go to Miners & Nodes CRM', section: 'Navigation', icon: Users, action: () => onNavigateTab('users') },
    { id: 'tab_deposits', title: 'Go to Deposits Ledger', section: 'Navigation', icon: ArrowDownToLine, action: () => onNavigateTab('deposits') },
    { id: 'tab_payouts', title: 'Go to Payouts Queue', section: 'Navigation', icon: Wallet, action: () => onNavigateTab('payouts') },
    { id: 'tab_broadcast', title: 'Go to Broadcast Studio', section: 'Navigation', icon: Radio, action: () => onNavigateTab('broadcast') },
    { id: 'tab_tasks', title: 'Go to Quests & Bounties', section: 'Navigation', icon: Award, action: () => onNavigateTab('tasks') },
    { id: 'tab_settings', title: 'Go to Economics & Math Model', section: 'Navigation', icon: Sliders, action: () => onNavigateTab('settings') },
    { id: 'tab_system', title: 'Go to System Diagnostics', section: 'Navigation', icon: Server, action: () => onNavigateTab('system') },
    { id: 'tab_security', title: 'Go to Security & Audit Ledger', section: 'Navigation', icon: ShieldAlert, action: () => onNavigateTab('security') },
    { id: 'act_harvest', title: 'Force Global Cluster Harvest', section: 'Quick Action', icon: Zap, action: onHarvestAll },
  ];

  const filtered = commands.filter((c) =>
    c.title.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0F1117] border border-[#1E2330] rounded-lg overflow-hidden font-mono text-xs shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-3.5 border-b border-[#1E2330] bg-[#141722]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or navigate to section..."
            className="w-full bg-transparent text-white placeholder-slate-500 focus:outline-none text-xs"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-[#090A0F] border border-[#2B354C] text-[10px] text-slate-500">ESC</kbd>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[#1E2330]/60 p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-slate-500">No matching command found.</div>
          ) : (
            filtered.map((cmd) => {
              const IconComp = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  onClick={() => {
                    cmd.action();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded hover:bg-[#181D2A] text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 text-slate-300 group-hover:text-white">
                    <IconComp className="w-4 h-4 text-slate-400 group-hover:text-red-400" />
                    <span>{cmd.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 uppercase">{cmd.section}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
