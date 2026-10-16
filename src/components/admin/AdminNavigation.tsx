import React from 'react';
import {
  Activity,
  Users,
  Server,
  Wallet,
  ArrowDownToLine,
  Sliders,
  Award,
  Radio,
  ShieldAlert,
  HardDrive,
  Cpu,
  Layers,
} from 'lucide-react';
import { AdminTab, OverviewData } from './AdminTypes';

interface AdminNavigationProps {
  currentTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  overview: OverviewData | null;
  taskCount?: number;
}

interface NavGroup {
  label: string;
  items: {
    id: AdminTab;
    label: string;
    sublabel: string;
    icon: React.FC<{ className?: string }>;
    badge?: string | number | null;
    badgeVariant?: 'default' | 'alert' | 'success';
  }[];
}

export const AdminNavigation: React.FC<AdminNavigationProps> = ({
  currentTab,
  onTabChange,
  overview,
  taskCount = 6,
}) => {
  const metrics = overview?.metrics;
  const pendingPayouts = metrics?.pendingPayoutsCount || 0;
  const totalMiners = metrics?.totalUsers || 0;
  const activeMiners = metrics?.activeMiners || 0;

  const groups: NavGroup[] = [
    {
      label: 'FLEET OPERATIONS',
      items: [
        {
          id: 'overview',
          label: 'Executive Overview',
          sublabel: 'Telemetry & Solvency',
          icon: Activity,
        },
        {
          id: 'users',
          label: 'Miners & Nodes',
          sublabel: 'CRM & Anti-Sybil Dossier',
          icon: Users,
          badge: totalMiners > 0 ? totalMiners : null,
          badgeVariant: 'default',
        },
        {
          id: 'system',
          label: 'System Diagnostics',
          sublabel: 'Node Metrics & Memory',
          icon: Server,
          badge: 'v24',
          badgeVariant: 'default',
        },
      ],
    },
    {
      label: 'SETTLEMENT & TREASURY',
      items: [
        {
          id: 'deposits',
          label: 'Deposits Ledger',
          sublabel: 'Multi-chain Inflows',
          icon: ArrowDownToLine,
        },
        {
          id: 'payouts',
          label: 'Payouts Queue',
          sublabel: 'Settlement Verification',
          icon: Wallet,
          badge: pendingPayouts > 0 ? pendingPayouts : null,
          badgeVariant: pendingPayouts > 0 ? 'alert' : 'default',
        },
      ],
    },
    {
      label: 'NETWORK ENGINE',
      items: [
        {
          id: 'settings',
          label: 'Economics & Math',
          sublabel: 'Yield Curves & Vaults',
          icon: Sliders,
        },
        {
          id: 'tasks',
          label: 'Quests & Bounties',
          sublabel: 'Hashrate Incentives',
          icon: Award,
          badge: taskCount > 0 ? taskCount : null,
          badgeVariant: 'default',
        },
      ],
    },
    {
      label: 'COMMUNICATIONS & DEFENSE',
      items: [
        {
          id: 'broadcast',
          label: 'Broadcast Studio',
          sublabel: 'Dispatcher & Timers',
          icon: Radio,
        },
        {
          id: 'security',
          label: 'Security & Audit',
          sublabel: 'Immutable Audit Trail',
          icon: ShieldAlert,
        },
      ],
    },
  ];

  return (
    <nav className="w-64 bg-[#090A0F] border-r border-[#1E2330] flex flex-col justify-between p-3 select-none shrink-0 overflow-y-auto">
      <div className="space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = currentTab === item.id;
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-left transition-colors cursor-pointer group ${
                      isActive
                        ? 'bg-[#161B26] text-white border border-[#2B354C]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#0F121A] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`p-1.5 rounded transition-colors ${
                          isActive
                            ? 'bg-red-600/10 text-red-400'
                            : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      >
                        <IconComponent className="w-4 h-4 shrink-0" />
                      </div>
                      <div className="truncate">
                        <div
                          className={`text-xs font-mono font-medium truncate leading-tight ${
                            isActive ? 'text-white font-semibold' : ''
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 truncate leading-tight">
                          {item.sublabel}
                        </div>
                      </div>
                    </div>

                    {item.badge !== undefined && item.badge !== null && (
                      <span
                        className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0 ${
                          item.badgeVariant === 'alert'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                            : isActive
                            ? 'bg-slate-700 text-slate-200'
                            : 'bg-[#141722] text-slate-400 border border-[#1E2330]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Cluster Footer Telemetry */}
      <div className="pt-4 mt-4 border-t border-[#1E2330]/80">
        <div className="p-2.5 rounded bg-[#0D0F17] border border-[#1E2330] font-mono text-[11px] text-slate-400 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 text-[10px]">
            <span>NODE INSTANCE</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> ONLINE
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Cluster Pool</span>
            <span className="text-white font-semibold">{activeMiners} Active</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Yield Rate</span>
            <span className="text-cyan-400 font-semibold">1.43% / day</span>
          </div>
          <div className="w-full bg-[#181C28] h-1.5 rounded-full overflow-hidden mt-1">
            <div
              className="bg-red-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(5, (activeMiners / Math.max(1, totalMiners)) * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </nav>
  );
};
